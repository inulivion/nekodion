import { Hono } from "hono";
import type { AppEnv } from "../env";

/**
 * ログイン直後に whisker の onCallback から呼ばれる。
 * ユーザーの作成は currentUser ミドルウェアが行うため、ここでは 201 を返すだけ。
 */
export const auth = new Hono<AppEnv>().post("/signup", (c) =>
  c.body(null, 201),
);
