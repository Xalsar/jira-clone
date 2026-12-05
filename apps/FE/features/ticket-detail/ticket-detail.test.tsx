import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("@/src/lib/api/generated/client", () => ({
  useGetTickets: vi.fn(),
}))

vi.mock("./hooks/use-edit-ticket", () => ({
  useEditTicket: vi.fn(),
}))

vi.mock("./hooks/use-delete-ticket", () => ({
  useDeleteTicket: vi.fn(),
}))

import { useGetTickets } from "@/src/lib/api/generated/client"

import { useDeleteTicket } from "./hooks/use-delete-ticket"
import { useEditTicket } from "./hooks/use-edit-ticket"
import { useEditTicketStore } from "./store/edit-ticket-store"
import { TicketDetail } from "./ticket-detail"

const useGetTicketsMock = vi.mocked(useGetTickets)
const useEditTicketMock = vi.mocked(useEditTicket)
const useDeleteTicketMock = vi.mocked(useDeleteTicket)

const sampleTickets = [
  {
    id: "seed-1",
    title: "Seeded ticket",
    description: "From API",
    status: "TODO" as const,
    position: "i0",
    createdAt: "2026-11-29T12:00:00.000Z",
    updatedAt: "2026-11-29T12:00:00.000Z",
  },
]

describe("TicketDetail", () => {
  const editTicketMock = vi.fn()
  const clearSaveErrorMock = vi.fn()
  const deleteTicketMock = vi.fn()
  const clearDeleteErrorMock = vi.fn()

  beforeEach(() => {
    vi.clearAllMocks()
    useEditTicketStore.setState({ selectedTicketId: null })
    useEditTicketMock.mockReturnValue({
      editTicket: editTicketMock,
      isSaving: false,
      saveError: null,
      clearSaveError: clearSaveErrorMock,
    })
    useDeleteTicketMock.mockReturnValue({
      deleteTicket: deleteTicketMock,
      isDeleting: false,
      deleteError: null,
      clearDeleteError: clearDeleteErrorMock,
    })
  })

  it("renders nothing when no ticket is selected or ticket is missing from cache", () => {
    useGetTicketsMock.mockReturnValue({
      data: undefined,
    } as unknown as ReturnType<typeof useGetTickets>)

    const { rerender } = render(<TicketDetail />)
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()

    useEditTicketStore.setState({ selectedTicketId: "unknown-id" })
    rerender(<TicketDetail />)
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
  })

  it("renders the selected ticket, supports editing, and clears errors on close", async () => {
    const user = userEvent.setup()
    editTicketMock.mockResolvedValue({
      ...sampleTickets[0],
      title: "Edited title",
    })
    useGetTicketsMock.mockReturnValue({
      data: sampleTickets,
    } as unknown as ReturnType<typeof useGetTickets>)
    useEditTicketStore.setState({ selectedTicketId: "seed-1" })

    render(<TicketDetail />)

    expect(screen.getByRole("dialog", { name: "Seeded ticket" })).toBeVisible()

    await user.click(screen.getByRole("button", { name: "Edit" }))
    const input = screen.getByLabelText("Title")
    await user.clear(input)
    await user.type(input, "Edited title")
    await user.click(screen.getByRole("button", { name: "Save" }))

    await waitFor(() => {
      expect(editTicketMock).toHaveBeenCalledWith("seed-1", {
        title: "Edited title",
      })
    })
    clearSaveErrorMock.mockClear()

    await user.click(screen.getByRole("button", { name: "Close" }))
    expect(useEditTicketStore.getState().selectedTicketId).toBeNull()
    expect(clearSaveErrorMock).toHaveBeenCalledTimes(1)
  })

  it("deletes the selected ticket after confirmation and clears the selection", async () => {
    const user = userEvent.setup()
    deleteTicketMock.mockResolvedValue(true)
    useGetTicketsMock.mockReturnValue({
      data: sampleTickets,
    } as unknown as ReturnType<typeof useGetTickets>)
    useEditTicketStore.setState({ selectedTicketId: "seed-1" })

    render(<TicketDetail />)

    await user.click(screen.getByRole("button", { name: "Delete ticket" }))
    await user.click(screen.getByRole("button", { name: "Delete" }))

    await waitFor(() => {
      expect(useEditTicketStore.getState().selectedTicketId).toBeNull()
    })
    expect(deleteTicketMock).toHaveBeenCalledWith("seed-1")
  })

  it("drops a pending delete confirmation when the dialog closes", async () => {
    const user = userEvent.setup()
    useGetTicketsMock.mockReturnValue({
      data: sampleTickets,
    } as unknown as ReturnType<typeof useGetTickets>)
    useEditTicketStore.setState({ selectedTicketId: "seed-1" })

    const { rerender } = render(<TicketDetail />)

    await user.click(screen.getByRole("button", { name: "Delete ticket" }))
    await user.click(screen.getByRole("button", { name: "Close" }))
    expect(useEditTicketStore.getState().selectedTicketId).toBeNull()
    expect(clearDeleteErrorMock).toHaveBeenCalled()

    useEditTicketStore.setState({ selectedTicketId: "seed-1" })
    rerender(<TicketDetail />)
    expect(screen.queryByText("Delete this ticket?")).not.toBeInTheDocument()
    expect(deleteTicketMock).not.toHaveBeenCalled()
  })
})
