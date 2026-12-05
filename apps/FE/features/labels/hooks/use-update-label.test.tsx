import { act, renderHook } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("@/components/ui/toast", () => ({
  toast: { add: vi.fn() },
}))

vi.mock("@/src/lib/api/generated/client", () => ({
  useGetLabels: vi.fn(),
  useGetTickets: vi.fn(),
  updateLabel: vi.fn(),
}))

import { toast } from "@/components/ui/toast"
import {
  updateLabel as updateLabelRequest,
  useGetLabels,
  useGetTickets,
} from "@/src/lib/api/generated/client"
import type { LabelWithUsage } from "@/src/lib/api/generated/model"

import { bugLabel, cacheMutate, docsLabel, labelledTicket } from "./test-utils"
import { useUpdateLabel } from "./use-update-label"

const useGetLabelsMock = vi.mocked(useGetLabels)
const useGetTicketsMock = vi.mocked(useGetTickets)
const updateLabelRequestMock = vi.mocked(updateLabelRequest)

describe("useUpdateLabel", () => {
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

  it("updates the label in both caches and toasts", async () => {
    const renamed: LabelWithUsage = {
      ...bugLabel,
      name: "zz-defect",
      color: "ORANGE",
    }
    updateLabelRequestMock.mockResolvedValue(renamed)
    const { result } = renderHook(() => useUpdateLabel())

    let updated: LabelWithUsage | null = null
    await act(async () => {
      updated = await result.current.updateLabel("l-bug", {
        name: "zz-defect",
        color: "ORANGE",
      })
    })

    expect(updated).toEqual(renamed)
    expect(labelsCache.results).toEqual([[docsLabel, renamed]])
    expect(ticketsCache.results[0]![0]!.labels).toEqual([
      { id: "l-bug", name: "zz-defect", color: "ORANGE" },
    ])
    expect(toast.add).toHaveBeenCalledWith({
      type: "success",
      title: "Label updated",
    })
  })

  it("keeps the caches and reports an error when the request fails", async () => {
    updateLabelRequestMock.mockRejectedValue(new Error("offline"))
    const { result } = renderHook(() => useUpdateLabel())

    let updated: LabelWithUsage | null = bugLabel
    await act(async () => {
      updated = await result.current.updateLabel("l-bug", { color: "BLUE" })
    })

    expect(updated).toBeNull()
    expect(labelsCache.mutate).not.toHaveBeenCalled()
    expect(result.current.updateError).toBe(
      "Check your connection and try again."
    )

    act(() => result.current.clearUpdateError())
    expect(result.current.updateError).toBeNull()
  })
})
