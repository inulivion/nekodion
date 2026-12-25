import { env } from "cloudflare:workers";
import { Auth0Client } from "@auth0/nextjs-auth0/server";
import { NextResponse } from "next/server";
import { signupUser } from "@/features/user/api";

export const auth0 = new Auth0Client({
  domain: env.AUTH0_DOMAIN,
  clientId: env.AUTH0_CLIENT_ID,
  clientSecret: env.AUTH0_CLIENT_SECRET,
  secret: env.AUTH0_SECRET,
  appBaseUrl: env.APP_BASE_URL,
  authorizationParameters: {
    audience: env.AUTH0_AUDIENCE,
  },

  async onCallback(error, _, session) {
    if (error) {
      return Promise.resolve(
        NextResponse.redirect(
          new URL("/error/access-denied", env.APP_BASE_URL),
        ),
      );
    }

    if (session && session.tokenSet.accessToken) {
      const accessToken = session.tokenSet.accessToken;
      await signupUser(accessToken);
    }

    return Promise.resolve(
      NextResponse.redirect(new URL("/home", env.APP_BASE_URL)),
    );
  },
});
