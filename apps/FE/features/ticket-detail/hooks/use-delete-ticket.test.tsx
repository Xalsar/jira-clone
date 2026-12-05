import { act, renderHook } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("@/components/ui/toast", () => ({
  toast: {
    add: vi.fn(),
  },
}))

vi.mock("@/src/lib/api/generated/client", () => ({
  useGetTickets: vi.fn(),
  deleteTicket: vi.fn(),
}))

import { toast } from "@/components/ui/toast"
import { ApiError } from "@/src/lib/api/fetcher"
import {
  deleteTicket as deleteTicketRequest,
  useGetTickets,
} from "@/src/lib/api/generated/client"
import type { Ticket } from "@/src/lib/api/generated/model"

import { useDeleteTicket } from "./use-delete-ticket"

const useGetTicketsMock = vi.mocked(useGetTickets)
const deleteTicketRequestMock = vi.mocked(deleteTicketRequest)
const toastAddMock = vi.mocked(toast.add)

const firstTicket: Ticket = {
  id: "t-1",
  title: "First ticket",
  description: null,
  status: "TODO",
  position: "i0",
  labels: [],
  createdAt: "2026-11-29T10:00:00.000Z",
  updatedAt: "2026-11-29T10:00:00.000Z",
}

const secondTicket: Ticket = {
  ...firstTicket,
  id: "t-2",
  title: "Second ticket",
}

function mockMutate() {
  const mutate = vi.fn(
    async (
      updater: (current?: Ticket[]) => Ticket[],
      options: { revalidate: boolean }
    ) => {
      expect(options).toEqual({ revalidate: false })
      expect(updater([firstTicket, secondTicket])).toEqual([secondTicket])
      expect(updater(undefined)).toEqual([])
    }
  )
  useGetTicketsMock.mockReturnValue({
    mutate,
  } as unknown as ReturnType<typeof useGetTickets>)
  return mutate
}

describe("useDeleteTicket", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("deletes a ticket, removes it from the SWR cache, and shows a toast", async () => {
    deleteTicketRequestMock.mockResolvedValue(undefined)
    const mutate = mockMutate()

    const { result } = renderHook(() => useDeleteTicket())

    let returned = false
    await act(async () => {
      returned = await result.current.deleteTicket("t-1")
    })

    expect(returned).toBe(true)
    expect(deleteTicketRequestMock).toHaveBeenCalledWith("t-1")
    expect(mutate).toHaveBeenCalledTimes(1)
    expect(result.current.isDeleting).toBe(false)
    expect(result.current.deleteError).toBeNull()
    expect(toastAddMock).toHaveBeenCalledWith({
      type: "success",
      title: "Ticket deleted",
    })
  })

  it("treats a 404 as already deleted and still removes it from the cache", async () => {
    deleteTicketRequestMock.mockRejectedValue(new ApiError(404, "not found"))
    const mutate = mockMutate()

    const { result } = renderHook(() => useDeleteTicket())

    let returned = false
    await act(async () => {
      returned = await result.current.deleteTicket("t-1")
    })

    expect(returned).toBe(true)
    expect(mutate).toHaveBeenCalledTimes(1)
    expect(result.current.deleteError).toBeNull()
  })

  it("sets an error message on failure and allows clearing it", async () => {
    deleteTicketRequestMock.mockRejectedValue(new ApiError(500, "boom"))
    const mutate = vi.fn()
    useGetTicketsMock.mockReturnValue({
      mutate,
    } as unknown as ReturnType<typeof useGetTickets>)

    const { result } = renderHook(() => useDeleteTicket())

    let returned = true
    await act(async () => {
      returned = await result.current.deleteTicket("t-1")
    })

    expect(returned).toBe(false)
    expect(result.current.isDeleting).toBe(false)
    expect(result.current.deleteError).toBe(
      "Check your connection and try again."
    )
    expect(mutate).not.toHaveBeenCalled()
    expect(toastAddMock).not.toHaveBeenCalled()

    act(() => {
      result.current.clearDeleteError()
    })
    expect(result.current.deleteError).toBeNull()
  })
})
