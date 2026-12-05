import { OpenAPIHono } from "@hono/zod-openapi"
import { cors } from "hono/cors"

import { auth } from "./lib/auth.js"
import { requireAuth } from "./middleware/requireAuth.js"
import { labelsRouter } from "./routes/labels.js"
import { ticketsRouter } from "./routes/tickets.js"

const DEFAULT_CORS_ORIGIN = "http://localhost:3000"

function getAllowedOrigins(): string[] {
  return (process.env.CORS_ORIGIN ?? DEFAULT_CORS_ORIGIN)
    .split(",")
    .map((origin) => origin.trim())
    .filter(Boolean)
}

export const app = new OpenAPIHono()

app.use(
  "*",
  cors({
    origin: (origin) => (getAllowedOrigins().includes(origin) ? origin : null),
    allowHeaders: ["Content-Type", "Authorization"],
    allowMethods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    exposeHeaders: ["Content-Length"],
    maxAge: 600,
    credentials: true,
  })
)

app.all("/api/auth/*", (c) => {
  return auth.handler(c.req.raw)
})

app.use("/tickets/*", requireAuth)
app.route("/tickets", ticketsRouter)

app.use("/labels/*", requireAuth)
app.route("/labels", labelsRouter)

// Vercel's Hono preset serves the entrypoint's default export as a function.
export default app
