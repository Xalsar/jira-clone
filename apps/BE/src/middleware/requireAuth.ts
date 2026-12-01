import { createMiddleware } from "hono/factory"

import { auth } from "../lib/auth.js"

export type AuthVariables = {
  userId: string
}

export const requireAuth = createMiddleware<{ Variables: AuthVariables }>(
  async (c, next) => {
    try {
      const session = await auth.api.getSession({
        headers: c.req.raw.headers,
      })

      if (!session?.user?.id) {
        return c.json({ error: "Unauthorized" }, 401)
      }

      c.set("userId", session.user.id)
      await next()
    } catch {
      return c.json({ error: "Failed to resolve session" }, 500)
    }
  }
)
