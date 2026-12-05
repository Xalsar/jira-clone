import { Hono } from "hono"

import { app } from "./app.js"

// Vercel entrypoint. Vercel's Hono preset only detects files that import
// "hono" directly, and serves their default export as a function.
// Local dev uses server.ts instead.
export default new Hono().route("/", app)
