import { HTTPException } from "hono/http-exception";
import { createRemoteJWKSet, jwtVerify } from "jose";
import { factory } from "../factory";
import { findOrCreateUserByAuth0Id } from "../services/user";

/** Auth0 の Action で access token に付与しているメールアドレスのカスタムクレーム */
const EMAIL_CLAIM = "http://claim/email";

/** 許可するトークンの typ ヘッダー（Auth0 の access token は設定により JWT か at+jwt） */
const ALLOWED_TYP = ["JWT", "at+jwt"];

let jwksCache:
  { domain: string; jwks: ReturnType<typeof createRemoteJWKSet> } | undefined;

/** Auth0 の JWKS を isolate 内でキャッシュして返す（jose が鍵をメモリに保持し、未知の kid のときだけ再取得する） */
function getJwks(domain: string) {
  if (jwksCache?.domain !== domain) {
    jwksCache = {
      domain,
      jwks: createRemoteJWKSet(
        new URL(`https://${domain}/.well-known/jwks.json`),
      ),
    };
  }
  return jwksCache.jwks;
}

/** Bearer トークン（Auth0 の access token）を検証する */
export const verifyToken = factory.defineMiddleware(async (c, next) => {
  const token = c.req.header("Authorization")?.match(/^Bearer (.+)$/)?.[1];
  if (!token) throw new HTTPException(401, { message: "Unauthorized" });

  const domain = c.env.AUTH0_DOMAIN;
  try {
    const { payload, protectedHeader } = await jwtVerify(
      token,
      getJwks(domain),
      {
        issuer: `https://${domain}/`, // Auth0 の iss は末尾にスラッシュが付く
        audience: c.env.AUTH0_AUDIENCE,
        algorithms: ["RS256"],
      },
    );
    if (!ALLOWED_TYP.includes(protectedHeader.typ ?? "JWT")) {
      throw new Error(`Unexpected typ: ${protectedHeader.typ}`);
    }
    c.set("jwtPayload", payload);
  } catch (cause) {
    throw new HTTPException(401, { message: "Unauthorized", cause });
  }
  await next();
});

/** トークンの sub からユーザーを解決する。初回アクセス時はユーザーを作成する */
export const currentUser = factory.defineMiddleware(async (c, next) => {
  const { sub, [EMAIL_CLAIM]: email } = c.var.jwtPayload;
  if (typeof sub !== "string" || sub.length === 0) {
    throw new HTTPException(401, { message: "Token is missing sub claim" });
  }
  c.set(
    "user",
    await findOrCreateUserByAuth0Id(
      c.var.db,
      sub,
      typeof email === "string" && email.length > 0 ? email : undefined,
    ),
  );
  await next();
});
