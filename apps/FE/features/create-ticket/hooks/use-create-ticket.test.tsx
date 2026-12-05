import { act, renderHook } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("@/components/ui/toast", () => ({
  toast: {
    add: vi.fn(),
  },
}))

vi.mock("@/src/lib/api/generated/client", () => ({
  useGetTickets: vi.fn(),
  createTicket: vi.fn(),
}))

import { toast } from "@/components/ui/toast"
import {
  createTicket as createTicketRequest,
  useGetTickets,
} from "@/src/lib/api/generated/client"
import type { Ticket } from "@/src/lib/api/generated/model"

import { useCreateTicket } from "./use-create-ticket"

const useGetTicketsMock = vi.mocked(useGetTickets)
const createTicketRequestMock = vi.mocked(createTicketRequest)
const toastAddMock = vi.mocked(toast.add)

const existingTicket: Ticket = {
  id: "t-1",
  title: "Existing ticket",
  description: null,
  status: "IN_PROGRESS",
  position: "i0",
  labels: [],
  createdAt: "2026-11-29T10:00:00.000Z",
  updatedAt: "2026-11-29T10:00:00.000Z",
}

const createdTicket: Ticket = {
  id: "t-2",
  title: "Created ticket",
  description: "Details",
  status: "IN_PROGRESS",
  position: "hz",
  labels: [],
  createdAt: "2026-12-01T10:00:00.000Z",
  updatedAt: "2026-12-01T10:00:00.000Z",
}

describe("useCreateTicket", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("creates a ticket, inserts it sorted into the SWR cache, and shows a success toast", async () => {
    createTicketRequestMock.mockResolvedValue(createdTicket)

    const mutate = vi.fn(
      async (
        updater: (current?: Ticket[]) => Ticket[],
        options: { revalidate: boolean }
      ) => {
        expect(options).toEqual({ revalidate: false })
        expect(updater([existingTicket])).toEqual([
          createdTicket,
          existingTicket,
        ])
        expect(updater(undefined)).toEqual([createdTicket])
      }
    )

    useGetTicketsMock.mockReturnValue({
      mutate,
    } as unknown as ReturnType<typeof useGetTickets>)

    const { result } = renderHook(() => useCreateTicket())

    let returned: Ticket | null = null
    await act(async () => {
      returned = await result.current.createTicket({
        title: "Created ticket",
        description: "Details",
        status: "IN_PROGRESS",
      })
    })

    expect(returned).toEqual(createdTicket)
    expect(result.current.isSubmitting).toBe(false)
    expect(result.current.submitError).toBeNull()
    expect(createTicketRequestMock).toHaveBeenCalledWith({
      title: "Created ticket",
      description: "Details",
      status: "IN_PROGRESS",
    })
    expect(toastAddMock).toHaveBeenCalledWith({
      type: "success",
      title: "Ticket created",
      description: "Added to In progress",
    })
  })

  it("sets a recoverable error message when creation fails and allows clearing it", async () => {
    createTicketRequestMock.mockRejectedValue(new Error("Network error"))

    const mutate = vi.fn()
    useGetTicketsMock.mockReturnValue({
      mutate,
    } as unknown as ReturnType<typeof useGetTickets>)

    const { result } = renderHook(() => useCreateTicket())

    let returned: Ticket | null = createdTicket
    await act(async () => {
      returned = await result.current.createTicket({
        title: "Will fail",
        status: "TODO",
      })
    })

    expect(returned).toBeNull()
    expect(result.current.isSubmitting).toBe(false)
    expect(result.current.submitError).toBe(
      "Check your connection and try again. Your draft is still here."
    )
    expect(mutate).not.toHaveBeenCalled()
    expect(toastAddMock).not.toHaveBeenCalled()

    act(() => {
      result.current.clearSubmitError()
    })
    expect(result.current.submitError).toBeNull()
  })
})
