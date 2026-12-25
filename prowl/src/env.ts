import type { DrizzleD1Database } from "drizzle-orm/d1";
import type { JWTPayload } from "jose";
import type * as schema from "./db/schema";

export type Database = DrizzleD1Database<typeof schema> & {
  $client: D1Database;
};

/** cloudflare.config.ts から生成される Env（`cf workers types`）をそのまま使う */
export type Bindings = Env;

export type CurrentUser = {
  id: string;
  email: string;
};

export type AppEnv = {
  Bindings: Bindings;
  Variables: {
    db: Database;
    jwtPayload: JWTPayload;
    user: CurrentUser;
  };
};
