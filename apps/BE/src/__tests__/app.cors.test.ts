import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("../lib/auth.js", () => ({
  auth: {
    api: {
      getSession: vi.fn().mockResolvedValue({ user: { id: "user-1" } }),
    },
    handler: vi.fn(),
  },
}))

vi.mock("../lib/prisma.js", () => ({
  prisma: {
    ticket: {
      findMany: vi.fn().mockResolvedValue([]),
    },
  },
}))

import { app } from "../app.js"

describe("CORS middleware", () => {
  beforeEach(() => {
    vi.unstubAllEnvs()
  })

  afterEach(() => {
    vi.unstubAllEnvs()
  })

  it("allows the default localhost:3000 origin when CORS_ORIGIN is unset", async () => {
    vi.stubEnv("CORS_ORIGIN", undefined)

    const res = await app.request("/tickets", {
      headers: { Origin: "http://localhost:3000" },
    })

    expect(res.headers.get("access-control-allow-origin")).toBe(
      "http://localhost:3000"
    )
    expect(res.headers.get("access-control-allow-credentials")).toBe("true")
  })

  it("allows any configured origin from comma-separated CORS_ORIGIN", async () => {
    vi.stubEnv(
      "CORS_ORIGIN",
      "https://app.example.com, https://preview.example.com"
    )

    const res = await app.request("/tickets", {
      headers: { Origin: "https://preview.example.com" },
    })

    expect(res.headers.get("access-control-allow-origin")).toBe(
      "https://preview.example.com"
    )
  })

  it("omits allow-origin header for disallowed origins", async () => {
    vi.stubEnv("CORS_ORIGIN", "http://localhost:3000")

    const res = await app.request("/tickets", {
      headers: { Origin: "https://evil.example.com" },
    })

    expect(res.headers.get("access-control-allow-origin")).toBeNull()
  })
})
