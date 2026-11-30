import { OpenAPIHono } from "@hono/zod-openapi"
import { cors } from "hono/cors"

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
    credentials: true,
  })
)

app.route("/tickets", ticketsRouter)
