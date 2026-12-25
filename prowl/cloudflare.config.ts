import { bindings, defineConfig } from "cf/config";
import * as entrypoint from "./src/index.ts" with { type: "cf-worker" };

// 一旦ローカルのみ
export default defineConfig({
  worker: {
    name: "nekodion-prowl-local",
    compatibilityDate: "2026-10-06",
    entrypoint,
    env: {
      DB: bindings.d1({
        id: "00000000-0000-4000-8000-000000000000",
        name: "nekodion-local",
      }),
      AUTH0_DOMAIN: bindings.text("chihuahuawashawasha.jp.auth0.com"),
      AUTH0_AUDIENCE: bindings.text("https://api.nekodion.com"),
    },
  },
});
