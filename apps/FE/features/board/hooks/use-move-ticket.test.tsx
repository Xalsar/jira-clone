import { renderHook } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("@/components/ui/toast", () => ({
  toast: {
    add: vi.fn(),
  },
}))

vi.mock("@/src/lib/api/generated/client", () => ({
  useGetTickets: vi.fn(),
  moveTicket: vi.fn(),
}))

import { toast } from "@/components/ui/toast"
import {
  moveTicket as moveTicketRequest,
  useGetTickets,
} from "@/src/lib/api/generated/client"
import type { Ticket } from "@/src/lib/api/generated/model"

import { useMoveTicket } from "./use-move-ticket"

const useGetTicketsMock = vi.mocked(useGetTickets)
const moveTicketRequestMock = vi.mocked(moveTicketRequest)
const toastAddMock = vi.mocked(toast.add)

const ticketA: Ticket = {
  id: "t-1",
  title: "First ticket",
  description: "Details",
  status: "TODO",
  position: "i0",
  labels: [],
  createdAt: "2026-11-29T10:00:00.000Z",
  updatedAt: "2026-11-29T10:00:00.000Z",
}

const ticketB: Ticket = {
  id: "t-2",
  title: "Second ticket",
  description: null,
  status: "TODO",
  position: "i1",
  labels: [],
  createdAt: "2026-11-29T11:00:00.000Z",
  updatedAt: "2026-11-29T11:00:00.000Z",
}

describe("useMoveTicket", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("optimistically moves a ticket, sorts the cache, and populates with server response", async () => {
    const serverUpdated: Ticket = {
      ...ticketB,
      status: "TODO",
      position: "hz",
      updatedAt: "2026-11-30T15:00:00.000Z",
    }
    moveTicketRequestMock.mockResolvedValue(serverUpdated)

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
          { ...ticketB, status: "TODO", position: "hz" },
          ticketA,
        ])
        expect(options.rollbackOnError).toBe(true)
        expect(options.populateCache).toBe(true)
        expect(options.revalidate).toBe(false)

        const nextWithLatest = await updater([ticketA, ticketB])
        expect(nextWithLatest).toEqual([serverUpdated, ticketA])

        const nextWithUndefined = await updater(undefined)
        expect(nextWithUndefined).toEqual([serverUpdated, ticketA])
      }
    )

    useGetTicketsMock.mockReturnValue({
      data: [ticketA, ticketB],
      mutate,
    } as unknown as ReturnType<typeof useGetTickets>)

    const { result } = renderHook(() => useMoveTicket())
    await result.current.moveTicket("t-2", "TODO", "hz")

    expect(mutate).toHaveBeenCalledTimes(1)
    expect(moveTicketRequestMock).toHaveBeenCalledWith("t-2", {
      status: "TODO",
      position: "hz",
    })
    expect(toastAddMock).not.toHaveBeenCalled()
  })

  it("does nothing when ticket is missing, data is empty, or status and position are unchanged", async () => {
    const mutate = vi.fn()

    useGetTicketsMock.mockReturnValue({
      data: [ticketA],
      mutate,
    } as unknown as ReturnType<typeof useGetTickets>)

    const { result, rerender } = renderHook(() => useMoveTicket())
    await result.current.moveTicket("t-1", "TODO", "i0")
    await result.current.moveTicket("unknown", "DONE", "i0")

    useGetTicketsMock.mockReturnValue({
      data: undefined,
      mutate,
    } as unknown as ReturnType<typeof useGetTickets>)
    rerender()
    await result.current.moveTicket("t-1", "DONE", "i0")

    expect(mutate).not.toHaveBeenCalled()
    expect(moveTicketRequestMock).not.toHaveBeenCalled()
  })

  it("shows an error toast when the mutation fails", async () => {
    const mutate = vi.fn().mockRejectedValue(new Error("Request failed"))

    useGetTicketsMock.mockReturnValue({
      data: [ticketA],
      mutate,
    } as unknown as ReturnType<typeof useGetTickets>)

    const { result } = renderHook(() => useMoveTicket())
    await result.current.moveTicket("t-1", "DONE", "i0")

    expect(toastAddMock).toHaveBeenCalledWith({
      type: "error",
      title: "Could not move ticket",
      description: "Your change was reverted. Please try again.",
    })
  })
})
