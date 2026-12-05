import { act, renderHook } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("@/components/ui/toast", () => ({
  toast: { add: vi.fn() },
}))

vi.mock("@/src/lib/api/generated/client", () => ({
  useGetLabels: vi.fn(),
  useGetTickets: vi.fn(),
  deleteLabel: vi.fn(),
}))

import { toast } from "@/components/ui/toast"
import { ApiError } from "@/src/lib/api/fetcher"
import {
  deleteLabel as deleteLabelRequest,
  useGetLabels,
  useGetTickets,
} from "@/src/lib/api/generated/client"

import { bugLabel, cacheMutate, docsLabel, labelledTicket } from "./test-utils"
import { useDeleteLabel } from "./use-delete-label"

const useGetLabelsMock = vi.mocked(useGetLabels)
const useGetTicketsMock = vi.mocked(useGetTickets)
const deleteLabelRequestMock = vi.mocked(deleteLabelRequest)

describe("useDeleteLabel", () => {
  const labelsCache = cacheMutate([bugLabel, docsLabel])
  const ticketsCache = cacheMutate([labelledTicket])

  beforeEach(() => {
    vi.clearAllMocks()
    labelsCache.results.length = 0
    ticketsCache.results.length = 0
    useGetLabelsMock.mockReturnValue({
      mutate: labelsCache.mutate,
    } as unknown as ReturnType<typeof useGetLabels>)
    useGetTicketsMock.mockReturnValue({
      mutate: ticketsCache.mutate,
    } as unknown as ReturnType<typeof useGetTickets>)
  })

  it("deletes the label, drops it from both caches, and toasts", async () => {
    deleteLabelRequestMock.mockResolvedValue(undefined)
    const { result } = renderHook(() => useDeleteLabel())

    let deleted = false
    await act(async () => {
      deleted = await result.current.deleteLabel("l-bug")
    })

    expect(deleted).toBe(true)
    expect(deleteLabelRequestMock).toHaveBeenCalledWith("l-bug")
    expect(labelsCache.results).toEqual([[docsLabel]])
    expect(ticketsCache.results[0]![0]!.labels).toEqual([])
    expect(toast.add).toHaveBeenCalledWith({
      type: "success",
      title: "Label deleted",
    })
  })

  it("treats an already-deleted label (404) as success", async () => {
    deleteLabelRequestMock.mockRejectedValue(new ApiError(404, "{}"))
    const { result } = renderHook(() => useDeleteLabel())

    let deleted = false
    await act(async () => {
      deleted = await result.current.deleteLabel("l-bug")
    })

    expect(deleted).toBe(true)
    expect(labelsCache.results).toEqual([[docsLabel]])
  })

  it("reports other failures and leaves the caches alone", async () => {
    deleteLabelRequestMock.mockRejectedValue(new ApiError(500, "boom"))
    const { result } = renderHook(() => useDeleteLabel())

    let deleted = true
    await act(async () => {
      deleted = await result.current.deleteLabel("l-bug")
    })

    expect(deleted).toBe(false)
    expect(labelsCache.mutate).not.toHaveBeenCalled()
    expect(result.current.deleteError).toBe(
      "Check your connection and try again."
    )

    act(() => result.current.clearDeleteError())
    expect(result.current.deleteError).toBeNull()
  })
})
