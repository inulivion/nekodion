import { bindings, defineConfig, defineWorker } from "cf/config";

export default defineConfig({
  worker: defineWorker({
    name: "whisker",
    entrypoint: "vinext/server/fetch-handler",
    compatibilityDate: "2026-12-25",
    // Auth0 SDK などが Node.js API を使うため必要
    compatibilityFlags: ["nodejs_compat"],
    assets: {
      htmlHandling: "none",
      notFoundHandling: "none",
      runWorkerFirst: ["/*", "!/_next/static/*", "!/*/_next/static/*"],
    },
    env: {
      ASSETS: bindings.assets(),
      APP_BASE_URL: bindings.text("http://localhost:3000"),
      API_URL: bindings.text("http://localhost:8080/api"),
      AUTH0_DOMAIN: bindings.text("chihuahuawashawasha.jp.auth0.com"),
      AUTH0_AUDIENCE: bindings.text("https://api.nekodion.com"),
      AUTH0_CLIENT_ID: bindings.secret(),
      AUTH0_CLIENT_SECRET: bindings.secret(),
      AUTH0_SECRET: bindings.secret(),
    },
  }),
});
