import { renderHook } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("@/components/ui/toast", () => ({
  toast: {
    add: vi.fn(),
  },
}))

vi.mock("@/src/lib/api/generated/client", () => ({
  useGetTickets: vi.fn(),
  updateTicketStatus: vi.fn(),
}))

import { toast } from "@/components/ui/toast"
import {
  updateTicketStatus,
  useGetTickets,
} from "@/src/lib/api/generated/client"
import type { Ticket } from "@/src/lib/api/generated/model"

import { useMoveTicket } from "./use-move-ticket"

const useGetTicketsMock = vi.mocked(useGetTickets)
const updateTicketStatusMock = vi.mocked(updateTicketStatus)
const toastAddMock = vi.mocked(toast.add)

const ticketA: Ticket = {
  id: "t-1",
  title: "First ticket",
  description: "Details",
  status: "TODO",
  createdAt: "2026-11-29T10:00:00.000Z",
  updatedAt: "2026-11-29T10:00:00.000Z",
}

const ticketB: Ticket = {
  id: "t-2",
  title: "Second ticket",
  description: null,
  status: "DONE",
  createdAt: "2026-11-29T11:00:00.000Z",
  updatedAt: "2026-11-29T11:00:00.000Z",
}

describe("useMoveTicket", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("optimistically moves a ticket and populates cache with server response", async () => {
    const serverUpdated: Ticket = {
      ...ticketA,
      status: "IN_PROGRESS",
      updatedAt: "2026-11-30T15:00:00.000Z",
    }
    updateTicketStatusMock.mockResolvedValue(serverUpdated)

    const mutate = vi.fn(
      async (
        updater: (current?: Ticket[]) => Promise<Ticket[]>,
        options: {
          optimisticData: Ticket[]
          rollbackOnError: boolean
          populateCache: boolean
          revalidate: boolean
        }
      ) => {
        expect(options.optimisticData).toEqual([
          { ...ticketA, status: "IN_PROGRESS" },
          ticketB,
        ])
        expect(options.rollbackOnError).toBe(true)
        expect(options.populateCache).toBe(true)
        expect(options.revalidate).toBe(false)

        const nextWithLatest = await updater([ticketA, ticketB])
        expect(nextWithLatest).toEqual([serverUpdated, ticketB])

        const nextWithUndefined = await updater(undefined)
        expect(nextWithUndefined).toEqual([serverUpdated, ticketB])
      }
    )

    useGetTicketsMock.mockReturnValue({
      data: [ticketA, ticketB],
      mutate,
    } as unknown as ReturnType<typeof useGetTickets>)

    const { result } = renderHook(() => useMoveTicket())
    await result.current.moveTicket("t-1", "IN_PROGRESS")

    expect(mutate).toHaveBeenCalledTimes(1)
    expect(updateTicketStatusMock).toHaveBeenCalledWith("t-1", {
      status: "IN_PROGRESS",
    })
    expect(toastAddMock).not.toHaveBeenCalled()
  })

  it("does nothing when ticket is missing, data is empty, or status is unchanged", async () => {
    const mutate = vi.fn()

    useGetTicketsMock.mockReturnValue({
      data: [ticketA],
      mutate,
    } as unknown as ReturnType<typeof useGetTickets>)

    const { result, rerender } = renderHook(() => useMoveTicket())
    await result.current.moveTicket("t-1", "TODO")
    await result.current.moveTicket("unknown", "DONE")

    useGetTicketsMock.mockReturnValue({
      data: undefined,
      mutate,
    } as unknown as ReturnType<typeof useGetTickets>)
    rerender()
    await result.current.moveTicket("t-1", "DONE")

    expect(mutate).not.toHaveBeenCalled()
    expect(updateTicketStatusMock).not.toHaveBeenCalled()
  })

  it("shows an error toast when the mutation fails", async () => {
    const mutate = vi.fn().mockRejectedValue(new Error("Request failed"))

    useGetTicketsMock.mockReturnValue({
      data: [ticketA],
      mutate,
    } as unknown as ReturnType<typeof useGetTickets>)

    const { result } = renderHook(() => useMoveTicket())
    await result.current.moveTicket("t-1", "DONE")

    expect(toastAddMock).toHaveBeenCalledWith({
      type: "error",
      title: "Could not move ticket",
      description: "Your change was reverted. Please try again.",
    })
  })
})
