import { act, renderHook } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("@/src/lib/api/generated/client", () => ({
  useGetLabels: vi.fn(),
}))

import { useGetLabels } from "@/src/lib/api/generated/client"

import { useLabelFilter } from "./use-label-filter"

const bug = { id: "l-bug", name: "bug", color: "RED" as const, ticketCount: 1 }

function mockLabels(data: (typeof bug)[] | undefined) {
  vi.mocked(useGetLabels).mockReturnValue({
    data,
  } as unknown as ReturnType<typeof useGetLabels>)
}

describe("useLabelFilter", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("selects and clears labels", () => {
    mockLabels([bug])
    const { result } = renderHook(() => useLabelFilter())

    expect(result.current.labels).toEqual([bug])
    act(() => result.current.setSelectedIds(["l-bug"]))
    expect(result.current.selectedIds).toEqual(["l-bug"])

    act(() => result.current.clear())
    expect(result.current.selectedIds).toEqual([])
  })

  it("drops ids of labels that no longer exist, keeping them while loading", () => {
    mockLabels(undefined)
    const { result, rerender } = renderHook(() => useLabelFilter())

    act(() => result.current.setSelectedIds(["l-bug", "l-gone"]))
    expect(result.current.labels).toEqual([])
    expect(result.current.selectedIds).toEqual(["l-bug", "l-gone"])

    mockLabels([bug])
    rerender()
    expect(result.current.selectedIds).toEqual(["l-bug"])
  })
})
