import { betterAuth } from "better-auth"
import { prismaAdapter } from "better-auth/adapters/prisma"

import { prisma } from "./prisma.js"

const DEFAULT_TRUSTED_ORIGIN = "http://localhost:3000"

function getTrustedOrigins(): string[] {
  return (process.env.CORS_ORIGIN ?? DEFAULT_TRUSTED_ORIGIN)
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean)
}

export const auth = betterAuth({
  baseURL: process.env.BETTER_AUTH_URL ?? "http://localhost:4000",
  socialProviders: {
    google: {
      clientId: process.env.GOOGLE_CLIENT_ID ?? "",
      clientSecret: process.env.GOOGLE_CLIENT_SECRET ?? "",
    },
  },
  trustedOrigins: getTrustedOrigins(),
  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),
  advanced: {
    // Other apps on the same parent domain may also use Better Auth; a unique
    // prefix keeps their session cookies from colliding with ours.
    cookiePrefix: "jira-clone",
    database: {
      joins: true,
    },
    crossSubDomainCookies: process.env.COOKIE_DOMAIN
      ? { enabled: true, domain: process.env.COOKIE_DOMAIN }
      : { enabled: false },
  },
})
