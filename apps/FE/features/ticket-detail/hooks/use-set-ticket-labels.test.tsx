import { act, renderHook } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("@/components/ui/toast", () => ({
  toast: { add: vi.fn() },
}))

vi.mock("@/src/lib/api/generated/client", () => ({
  useGetTickets: vi.fn(),
  useGetLabels: vi.fn(),
  setTicketLabels: vi.fn(),
}))

import { toast } from "@/components/ui/toast"
import {
  setTicketLabels as setTicketLabelsRequest,
  useGetLabels,
  useGetTickets,
} from "@/src/lib/api/generated/client"
import type { Ticket } from "@/src/lib/api/generated/model"

import { useSetTicketLabels } from "./use-set-ticket-labels"

const bug = { id: "l-bug", name: "bug", color: "RED" as const }
const docs = { id: "l-docs", name: "docs", color: "GRAY" as const }

const ticket: Ticket = {
  id: "t-1",
  title: "Fix login",
  description: null,
  status: "TODO",
  position: "i0",
  labels: [bug],
  createdAt: "2026-11-29T10:00:00.000Z",
  updatedAt: "2026-11-29T10:00:00.000Z",
}
const otherTicket: Ticket = { ...ticket, id: "t-2", labels: [] }

type MutateOptions = {
  optimisticData: Ticket[]
  rollbackOnError: boolean
  populateCache: boolean
  revalidate: boolean
}

describe("useSetTicketLabels", () => {
  const mutateLabels = vi.fn()
  let mutateTickets: ReturnType<typeof vi.fn>

  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(useGetLabels).mockReturnValue({
      data: [
        { ...bug, ticketCount: 1 },
        { ...docs, ticketCount: 0 },
      ],
      mutate: mutateLabels,
    } as unknown as ReturnType<typeof useGetLabels>)
    mutateTickets = vi.fn(
      async (updater: (latest?: Ticket[]) => Promise<Ticket[]>) => {
        await updater(undefined)
        return updater([ticket, otherTicket])
      }
    )
    vi.mocked(useGetTickets).mockReturnValue({
      data: [ticket, otherTicket],
      mutate: mutateTickets,
    } as unknown as ReturnType<typeof useGetTickets>)
  })

  it("shows the new labels optimistically, saves them, and refreshes usage counts", async () => {
    const saved = { ...ticket, labels: [bug, docs] }
    vi.mocked(setTicketLabelsRequest).mockResolvedValue(saved)
    const { result } = renderHook(() => useSetTicketLabels())

    let ok = false
    await act(async () => {
      ok = await result.current.setTicketLabels("t-1", ["l-docs", "l-bug"])
    })

    expect(ok).toBe(true)
    expect(setTicketLabelsRequest).toHaveBeenCalledWith("t-1", {
      labelIds: ["l-docs", "l-bug"],
    })
    const options = mutateTickets.mock.calls[0]![1] as MutateOptions
    expect(options).toMatchObject({
      rollbackOnError: true,
      populateCache: true,
      revalidate: false,
    })
    // Sorted by name, and other tickets untouched.
    expect(options.optimisticData).toEqual([
      { ...ticket, labels: [bug, docs] },
      otherTicket,
    ])
    await expect(mutateTickets.mock.results[0]!.value).resolves.toEqual([
      saved,
      otherTicket,
    ])
    expect(mutateLabels).toHaveBeenCalledTimes(1)
  })

  it("uses extra labels not yet cached and skips unknown ids in the optimistic view", async () => {
    vi.mocked(setTicketLabelsRequest).mockResolvedValue(ticket)
    const fresh = { id: "l-new", name: "aaa", color: "PINK" as const }
    const { result } = renderHook(() => useSetTicketLabels())

    await act(async () => {
      await result.current.setTicketLabels(
        "t-1",
        ["l-new", "l-missing"],
        [fresh]
      )
    })

    const options = mutateTickets.mock.calls[0]![1] as MutateOptions
    expect(options.optimisticData[0]!.labels).toEqual([fresh])
  })

  it("rolls back with a toast when saving fails", async () => {
    mutateTickets.mockRejectedValue(new Error("offline"))
    vi.mocked(useGetTickets).mockReturnValue({
      data: undefined,
      mutate: mutateTickets,
    } as unknown as ReturnType<typeof useGetTickets>)
    vi.mocked(useGetLabels).mockReturnValue({
      data: undefined,
      mutate: mutateLabels,
    } as unknown as ReturnType<typeof useGetLabels>)
    const { result } = renderHook(() => useSetTicketLabels())

    let ok = true
    await act(async () => {
      ok = await result.current.setTicketLabels("t-1", [])
    })

    expect(ok).toBe(false)
    expect(toast.add).toHaveBeenCalledWith(
      expect.objectContaining({
        type: "error",
        title: "Could not update labels",
      })
    )
    expect(mutateLabels).not.toHaveBeenCalled()
  })
})
