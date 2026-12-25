import { drizzle } from "drizzle-orm/d1";
import * as schema from "../db/schema";
import { factory } from "../factory";

/** リクエストごとに D1 バインディングから Drizzle クライアントを生成する */
export const dbMiddleware = factory.defineMiddleware(async (c, next) => {
  c.set("db", drizzle(c.env.DB, { schema }));
  await next();
});
