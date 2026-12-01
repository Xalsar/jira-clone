import { Hono } from "hono"
import { beforeEach, describe, expect, it, vi } from "vitest"

const getSessionMock = vi.hoisted(() => vi.fn())

vi.mock("../lib/auth.js", () => ({
  auth: { api: { getSession: getSessionMock } },
}))

import { type AuthVariables, requireAuth } from "./requireAuth.js"

function createTestApp() {
  const testApp = new Hono<{ Variables: AuthVariables }>()
  testApp.use("/protected/*", requireAuth)
  testApp.get("/protected", (c) => c.json({ userId: c.get("userId") }))
  return testApp
}

beforeEach(() => {
  vi.clearAllMocks()
})

describe("requireAuth", () => {
  it("sets userId and calls next for a valid session", async () => {
    getSessionMock.mockResolvedValue({ user: { id: "user-1" } })
    const testApp = createTestApp()

    const res = await testApp.request("/protected")

    expect(res.status).toBe(200)
    await expect(res.json()).resolves.toEqual({ userId: "user-1" })
  })

  it("forwards the request headers to getSession", async () => {
    getSessionMock.mockResolvedValue({ user: { id: "user-1" } })
    const testApp = createTestApp()

    await testApp.request("/protected", {
      headers: { cookie: "better-auth.session_token=abc" },
    })

    expect(getSessionMock).toHaveBeenCalledTimes(1)
    const callArg = getSessionMock.mock.calls[0]?.[0] as { headers: Headers }
    expect(callArg.headers.get("cookie")).toBe("better-auth.session_token=abc")
  })

  it("responds 401 when there is no session", async () => {
    getSessionMock.mockResolvedValue(null)
    const testApp = createTestApp()

    const res = await testApp.request("/protected")

    expect(res.status).toBe(401)
    await expect(res.json()).resolves.toEqual({ error: "Unauthorized" })
  })

  it("responds 401 when the session has no user", async () => {
    getSessionMock.mockResolvedValue({ user: undefined })
    const testApp = createTestApp()

    const res = await testApp.request("/protected")

    expect(res.status).toBe(401)
    await expect(res.json()).resolves.toEqual({ error: "Unauthorized" })
  })

  it("responds 500 when session resolution throws", async () => {
    getSessionMock.mockRejectedValue(new Error("boom"))
    const testApp = createTestApp()

    const res = await testApp.request("/protected")

    expect(res.status).toBe(500)
    await expect(res.json()).resolves.toEqual({
      error: "Failed to resolve session",
    })
  })
})
