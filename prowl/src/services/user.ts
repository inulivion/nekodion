import { eq } from "drizzle-orm";
import { HTTPException } from "hono/http-exception";
import { accounts, users } from "../db/schema";
import type { CurrentUser, Database } from "../env";

const currentUserColumns = { id: users.id, email: users.email };

const findUserByAuth0Id = (db: Database, auth0Id: string) =>
  db
    .select(currentUserColumns)
    .from(users)
    .where(eq(users.auth0Id, auth0Id))
    .get();

/**
 * Auth0 の sub でユーザーを取得し、存在しなければ未分類口座とあわせて作成する（同時初回アクセスでも重複しない）。
 * D1 は BEGIN/COMMIT のトランザクションを使えないため、ユーザーと口座の作成は batch で原子的に実行する。
 */
export async function findOrCreateUserByAuth0Id(
  db: Database,
  auth0Id: string,
  email: string | undefined,
): Promise<CurrentUser> {
  const existing = await findUserByAuth0Id(db, auth0Id);
  if (existing) return existing;

  if (!email) {
    throw new HTTPException(401, { message: "Token is missing email claim" });
  }

  const id = crypto.randomUUID();
  try {
    await db.batch([
      db.insert(users).values({ id, auth0Id, email }),
      db.insert(accounts).values({
        userId: id,
        accountType: "UNCATEGORIZED",
        accountName: "未分類",
      }),
    ]);
    return { id, email };
  } catch (error) {
    // 並行リクエストが先に作成した場合（batch は全体がロールバックされている）
    const raced = await findUserByAuth0Id(db, auth0Id);
    if (raced) return raced;
    if (isUniqueViolation(error, "users.email")) {
      throw new HTTPException(409, { message: "Email is already registered" });
    }
    throw error;
  }
}

/** D1 の UNIQUE 制約違反か（Drizzle がエラーを cause で包むため連鎖をたどる） */
function isUniqueViolation(error: unknown, column: string): boolean {
  for (let e: unknown = error; e instanceof Error; e = e.cause) {
    if (e.message.includes(`UNIQUE constraint failed: ${column}`)) return true;
  }
  return false;
}
