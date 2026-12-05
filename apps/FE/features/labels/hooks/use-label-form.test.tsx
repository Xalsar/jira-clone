import { act, renderHook } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"

import { labelFormSchema, useLabelForm } from "./use-label-form"

describe("labelFormSchema", () => {
  it("trims names and accepts palette colors", () => {
    expect(labelFormSchema.parse({ name: "  bug ", color: "RED" })).toEqual({
      name: "bug",
      color: "RED",
    })
  })

  it("rejects blank and too-long names and unknown colors", () => {
    expect(
      labelFormSchema.safeParse({ name: "  ", color: "RED" }).error?.issues[0]
        ?.message
    ).toBe("Give the label a name.")
    expect(
      labelFormSchema.safeParse({ name: "a".repeat(33), color: "RED" }).error
        ?.issues[0]?.message
    ).toBe("Name must be 32 characters or fewer.")
    expect(
      labelFormSchema.safeParse({ name: "bug", color: "NEON" }).success
    ).toBe(false)
  })
})

describe("useLabelForm", () => {
  it("starts empty and gray and submits parsed values", async () => {
    const { result } = renderHook(() => useLabelForm())
    expect(result.current.getValues()).toEqual({ name: "", color: "GRAY" })

    const onValid = vi.fn()
    act(() => result.current.setValue("name", " docs "))
    await act(() => result.current.handleSubmit(onValid)())

    expect(onValid.mock.calls[0]![0]).toEqual({ name: "docs", color: "GRAY" })
  })
})
