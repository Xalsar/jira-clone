import { describe, expect, it } from "vitest"

import { ApiError } from "@/src/lib/api/fetcher"

import { getApiErrorMessage } from "./api-error"

describe("getApiErrorMessage", () => {
  it("returns the API's error message for 4xx JSON bodies", () => {
    const error = new ApiError(409, JSON.stringify({ error: "Taken" }))
    expect(getApiErrorMessage(error, "fallback")).toBe("Taken")
  })

  it("falls back for 5xx, non-API errors, non-JSON and unexpected bodies", () => {
    expect(
      getApiErrorMessage(new ApiError(500, '{"error":"boom"}'), "fallback")
    ).toBe("fallback")
    expect(getApiErrorMessage(new Error("offline"), "fallback")).toBe(
      "fallback"
    )
    expect(getApiErrorMessage(new ApiError(400, "nope"), "fallback")).toBe(
      "fallback"
    )
    expect(
      getApiErrorMessage(new ApiError(400, '{"message":"x"}'), "fallback")
    ).toBe("fallback")
    expect(getApiErrorMessage(new ApiError(400, "null"), "fallback")).toBe(
      "fallback"
    )
  })
})
