import { render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("./hooks/use-create-ticket", () => ({
  useCreateTicket: vi.fn(),
}))

import { useEditTicketStore } from "@/features/ticket-detail/store/edit-ticket-store"

import { CreateTicket } from "./create-ticket"
import { useCreateTicket } from "./hooks/use-create-ticket"
import { useCreateTicketStore } from "./store/create-ticket-store"

const useCreateTicketMock = vi.mocked(useCreateTicket)

describe("CreateTicket", () => {
  const createTicketMock = vi.fn()
  const clearSubmitErrorMock = vi.fn()

  beforeEach(() => {
    vi.clearAllMocks()
    useCreateTicketStore.setState({
      isOpen: false,
      defaultStatus: "TODO",
    })
    useEditTicketStore.setState({
      selectedTicketId: null,
    })
    useCreateTicketMock.mockReturnValue({
      createTicket: createTicketMock,
      isSubmitting: false,
      submitError: null,
      clearSubmitError: clearSubmitErrorMock,
    })
  })

  it("opens via keyboard shortcut, submits, and closes on success", async () => {
    const user = userEvent.setup()
    createTicketMock.mockResolvedValue({
      id: "new-1",
      title: "Created via shortcut",
      description: null,
      status: "TODO",
      position: "i0",
      createdAt: "2026-12-01T12:00:00.000Z",
      updatedAt: "2026-12-01T12:00:00.000Z",
    })

    render(<CreateTicket />)

    await user.keyboard("c")
    expect(screen.getByRole("dialog", { name: "New ticket" })).toBeVisible()

    await user.type(screen.getByLabelText("Title"), "Created via shortcut")
    await user.click(screen.getByRole("button", { name: "Create ticket" }))

    await waitFor(() => {
      expect(createTicketMock).toHaveBeenCalledWith({
        title: "Created via shortcut",
        description: null,
        status: "TODO",
      })
    })
    await waitFor(() => {
      expect(
        screen.queryByRole("dialog", { name: "New ticket" })
      ).not.toBeInTheDocument()
    })
  })

  it("keeps dialog open when creation fails, clears error on cancel, and disables shortcut while detail modal is open", async () => {
    const user = userEvent.setup()
    createTicketMock.mockResolvedValue(null)
    useEditTicketStore.setState({ selectedTicketId: "seed-1" })

    render(<CreateTicket />)

    await user.keyboard("c")
    expect(
      screen.queryByRole("dialog", { name: "New ticket" })
    ).not.toBeInTheDocument()

    useEditTicketStore.setState({ selectedTicketId: null })
    useCreateTicketStore.getState().open("IN_PROGRESS")

    expect(
      await screen.findByRole("dialog", { name: "New ticket" })
    ).toBeVisible()

    await user.type(screen.getByLabelText("Title"), "Retry me")
    await user.click(screen.getByRole("button", { name: "Create ticket" }))

    await waitFor(() => {
      expect(createTicketMock).toHaveBeenCalledWith({
        title: "Retry me",
        description: null,
        status: "IN_PROGRESS",
      })
    })
    expect(screen.getByRole("dialog", { name: "New ticket" })).toBeVisible()

    await user.click(screen.getByRole("button", { name: "Cancel" }))
    expect(
      screen.queryByRole("dialog", { name: "New ticket" })
    ).not.toBeInTheDocument()
    expect(clearSubmitErrorMock).toHaveBeenCalled()
  })
})
