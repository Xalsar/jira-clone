import { act, renderHook } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("@/components/ui/toast", () => ({
  toast: {
    add: vi.fn(),
  },
}))

vi.mock("@/src/lib/api/generated/client", () => ({
  useGetTickets: vi.fn(),
  updateTicket: vi.fn(),
}))

import { toast } from "@/components/ui/toast"
import {
  updateTicket as updateTicketRequest,
  useGetTickets,
} from "@/src/lib/api/generated/client"
import type { Ticket } from "@/src/lib/api/generated/model"

import { useEditTicket } from "./use-edit-ticket"

const useGetTicketsMock = vi.mocked(useGetTickets)
const updateTicketRequestMock = vi.mocked(updateTicketRequest)
const toastAddMock = vi.mocked(toast.add)

const firstTicket: Ticket = {
  id: "t-1",
  title: "Original title",
  description: "Original description",
  status: "TODO",
  position: "i0",
  labels: [],
  createdAt: "2026-11-29T10:00:00.000Z",
  updatedAt: "2026-11-29T10:00:00.000Z",
}

const secondTicket: Ticket = {
  id: "t-2",
  title: "Second ticket",
  description: null,
  status: "IN_PROGRESS",
  position: "i0",
  labels: [],
  createdAt: "2026-11-29T11:00:00.000Z",
  updatedAt: "2026-11-29T11:00:00.000Z",
}

const updatedTicket: Ticket = {
  ...firstTicket,
  title: "Updated title",
  status: "IN_PROGRESS",
  position: "hz",
  updatedAt: "2026-12-01T12:00:00.000Z",
}

describe("useEditTicket", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("updates a ticket, replaces and sorts it in the SWR cache, and shows a toast", async () => {
    updateTicketRequestMock.mockResolvedValue(updatedTicket)

    const mutate = vi.fn(
      async (
        updater: (current?: Ticket[]) => Ticket[],
        options: { revalidate: boolean }
      ) => {
        expect(options).toEqual({ revalidate: false })
        expect(updater([firstTicket, secondTicket])).toEqual([
          updatedTicket,
          secondTicket,
        ])
        expect(updater(undefined)).toEqual([])
      }
    )

    useGetTicketsMock.mockReturnValue({
      mutate,
    } as unknown as ReturnType<typeof useGetTickets>)

    const { result } = renderHook(() => useEditTicket())

    let returned: Ticket | null = null
    await act(async () => {
      returned = await result.current.editTicket("t-1", {
        title: "Updated title",
        status: "IN_PROGRESS",
      })
    })

    expect(returned).toEqual(updatedTicket)
    expect(result.current.isSaving).toBe(false)
    expect(result.current.saveError).toBeNull()
    expect(updateTicketRequestMock).toHaveBeenCalledWith("t-1", {
      title: "Updated title",
      status: "IN_PROGRESS",
    })
    expect(toastAddMock).toHaveBeenCalledWith({
      type: "success",
      title: "Ticket updated",
    })
  })

  it("sets a recoverable error message on failure and allows clearing it", async () => {
    updateTicketRequestMock.mockRejectedValue(new Error("Network error"))

    const mutate = vi.fn()
    useGetTicketsMock.mockReturnValue({
      mutate,
    } as unknown as ReturnType<typeof useGetTickets>)

    const { result } = renderHook(() => useEditTicket())

    let returned: Ticket | null = updatedTicket
    await act(async () => {
      returned = await result.current.editTicket("t-1", { title: "Will fail" })
    })

    expect(returned).toBeNull()
    expect(result.current.isSaving).toBe(false)
    expect(result.current.saveError).toBe(
      "Check your connection and try again. Your draft is still here."
    )
    expect(mutate).not.toHaveBeenCalled()
    expect(toastAddMock).not.toHaveBeenCalled()

    act(() => {
      result.current.clearSaveError()
    })
    expect(result.current.saveError).toBeNull()
  })
})
