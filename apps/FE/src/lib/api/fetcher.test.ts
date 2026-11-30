import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

import { ApiError, apiFetch } from "./fetcher"

describe("apiFetch", () => {
  const fetchMock = vi.fn<typeof fetch>()

  beforeEach(() => {
    vi.stubGlobal("fetch", fetchMock)
  })

  afterEach(() => {
    vi.unstubAllGlobals()
    vi.clearAllMocks()
  })

  it("sends credentials, JSON headers, and returns parsed JSON", async () => {
    fetchMock.mockResolvedValue(
      new Response(JSON.stringify([{ id: "1" }]), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      })
    )

    const result = await apiFetch<Array<{ id: string }>>("/tickets", {
      method: "GET",
      headers: { "X-Custom": "1" },
    })

    expect(fetchMock).toHaveBeenCalledWith("http://localhost:4000/tickets", {
      method: "GET",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        "X-Custom": "1",
      },
    })
    expect(result).toEqual([{ id: "1" }])
  })

  it("resolves to undefined on 204 responses", async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 204 }))

    const result = await apiFetch<void>("/tickets/1", { method: "DELETE" })

    expect(result).toBeUndefined()
  })

  it("throws ApiError on non-OK responses", async () => {
    fetchMock.mockResolvedValue(
      new Response("Internal failure", { status: 500 })
    )

    const error = await apiFetch("/tickets").catch((err: unknown) => err)

    expect(error).toBeInstanceOf(ApiError)
    expect(error).toMatchObject({
      name: "ApiError",
      status: 500,
      body: "Internal failure",
      message: "API error 500: Internal failure",
    })
  })
})
