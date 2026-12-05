import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"

import type { Ticket, UpdateTicket } from "@/src/lib/api/generated/model"

import { useTicketDeleteConfirm } from "../hooks/use-ticket-delete-confirm"
import { useTicketEditForm } from "../hooks/use-ticket-edit-form"
import { TicketDetailDialog } from "./ticket-detail-dialog"

interface DialogWithSessionProps {
  ticket: Ticket | null
  isSaving?: boolean
  saveError?: string | null
  onClose?: () => void
  onUpdateTicket?: (
    ticketId: string,
    input: UpdateTicket
  ) => Promise<Ticket | null>
  onClearSaveError?: () => void
  isDeleting?: boolean
  deleteError?: string | null
  onDeleteTicket?: (ticketId: string) => Promise<boolean>
  onClearDeleteError?: () => void
}

// The dialog is presentational; pair it with the real edit-form hook so these
// tests exercise the full editing behaviour the way TicketDetail does.
function DialogWithSession({
  ticket,
  isSaving = false,
  saveError = null,
  onClose = vi.fn(),
  onUpdateTicket = vi.fn(),
  onClearSaveError = vi.fn(),
  isDeleting = false,
  deleteError = null,
  onDeleteTicket = vi.fn(),
  onClearDeleteError = vi.fn(),
}: DialogWithSessionProps) {
  const deleteConfirm = useTicketDeleteConfirm({
    ticket,
    isBusy: isSaving || isDeleting,
    deleteTicket: onDeleteTicket,
    clearDeleteError: onClearDeleteError,
    onDeleted: onClose,
  })
  const editSession = useTicketEditForm({
    ticket,
    isSaving: isSaving || isDeleting,
    editTicket: onUpdateTicket,
    clearSaveError: onClearSaveError,
    onClose,
  })
  return (
    <TicketDetailDialog
      ticket={ticket}
      isSaving={isSaving}
      saveError={saveError}
      editSession={editSession}
      onClearSaveError={onClearSaveError}
      isDeleting={isDeleting}
      deleteError={deleteError}
      deleteConfirm={deleteConfirm}
    />
  )
}

const baseTicket: Ticket = {
  id: "t-1",
  title: "Fix login redirect",
  description: "Preserve original URL after sign-in",
  status: "TODO",
  position: "i0",
  labels: [],
  createdAt: "2026-11-29T12:00:00.000Z",
  updatedAt: "2026-12-01T14:30:00.000Z",
}

describe("TicketDetailDialog", () => {
  it("renders nothing when ticket is null", () => {
    render(<DialogWithSession ticket={null} />)

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
  })

  it("shows the ticket read-only with an Edit button", () => {
    render(<DialogWithSession ticket={baseTicket} />)

    expect(
      screen.getByRole("dialog", { name: "Fix login redirect" })
    ).toBeVisible()
    expect(
      screen.getByText("Preserve original URL after sign-in")
    ).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Todo" })).toHaveAttribute(
      "aria-pressed",
      "true"
    )
    expect(screen.getByText(/^Created /)).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Edit" })).toBeEnabled()
    expect(screen.queryByRole("textbox")).not.toBeInTheDocument()
  })

  it("shows a placeholder for an empty description and raw unparseable timestamps", () => {
    render(
      <DialogWithSession
        ticket={{ ...baseTicket, description: null, createdAt: "invalid-date" }}
      />
    )

    expect(screen.getByText("No description.")).toBeInTheDocument()
    expect(screen.getByText("Created invalid-date")).toBeInTheDocument()
  })

  it("edits title and description together and saves only the changed fields", async () => {
    const user = userEvent.setup()
    const onUpdateTicket = vi.fn().mockResolvedValue(baseTicket)

    render(
      <DialogWithSession ticket={baseTicket} onUpdateTicket={onUpdateTicket} />
    )

    await user.click(screen.getByRole("button", { name: "Edit" }))

    const title = screen.getByLabelText("Title")
    const description = screen.getByLabelText("Description")
    expect(title).toHaveFocus()
    expect(title).toHaveValue("Fix login redirect")
    expect(description).toHaveValue("Preserve original URL after sign-in")
    // The footer ends the dialog in edit mode; timestamps are view-only.
    expect(screen.queryByText(/^Created /)).not.toBeInTheDocument()

    await user.clear(title)
    await user.type(title, "  New title  ")
    await user.clear(description)
    await user.click(screen.getByRole("button", { name: "Save" }))

    await waitFor(() => {
      expect(onUpdateTicket).toHaveBeenCalledWith("t-1", {
        title: "New title",
        description: null,
      })
    })
    expect(await screen.findByRole("button", { name: "Edit" })).toBeVisible()
  })

  it("treats the column as part of the draft while editing", async () => {
    const user = userEvent.setup()
    const onUpdateTicket = vi.fn().mockResolvedValue(baseTicket)

    render(
      <DialogWithSession ticket={baseTicket} onUpdateTicket={onUpdateTicket} />
    )

    await user.click(screen.getByRole("button", { name: "Edit" }))
    await user.click(screen.getByRole("button", { name: "Done" }))

    // Not saved yet: the column change is only in the draft.
    expect(onUpdateTicket).not.toHaveBeenCalled()
    expect(screen.getByRole("button", { name: "Done" })).toHaveAttribute(
      "aria-pressed",
      "true"
    )

    // A column-only change still counts as unsaved; discarding reverts it.
    await user.click(screen.getByRole("button", { name: "Cancel" }))
    await user.click(screen.getByRole("button", { name: "Discard changes" }))
    expect(onUpdateTicket).not.toHaveBeenCalled()
    expect(screen.getByRole("button", { name: "Todo" })).toHaveAttribute(
      "aria-pressed",
      "true"
    )

    // Save sends the column with the other changes in one request.
    await user.click(screen.getByRole("button", { name: "Edit" }))
    await user.click(screen.getByRole("button", { name: "In progress" }))
    await user.type(screen.getByLabelText("Title"), "!")
    await user.click(screen.getByRole("button", { name: "Save" }))

    await waitFor(() => {
      expect(onUpdateTicket).toHaveBeenCalledWith("t-1", {
        title: "Fix login redirect!",
        status: "IN_PROGRESS",
      })
    })
    expect(onUpdateTicket).toHaveBeenCalledTimes(1)
  })

  it("saves with Cmd+Enter and sends only the description when the title is unchanged", async () => {
    const user = userEvent.setup()
    const onUpdateTicket = vi.fn().mockResolvedValue(baseTicket)

    render(
      <DialogWithSession ticket={baseTicket} onUpdateTicket={onUpdateTicket} />
    )

    await user.click(screen.getByRole("button", { name: "Edit" }))
    const description = screen.getByLabelText("Description")
    await user.type(description, " please")
    fireEvent.keyDown(description, { key: "Enter", metaKey: true })

    await waitFor(() => {
      expect(onUpdateTicket).toHaveBeenCalledWith("t-1", {
        description: "Preserve original URL after sign-in please",
      })
    })
  })

  it("leaves edit mode without a request when nothing changed", async () => {
    const user = userEvent.setup()
    const onUpdateTicket = vi.fn()

    render(
      <DialogWithSession ticket={baseTicket} onUpdateTicket={onUpdateTicket} />
    )

    await user.click(screen.getByRole("button", { name: "Edit" }))
    await user.click(screen.getByRole("button", { name: "Save" }))

    expect(await screen.findByRole("button", { name: "Edit" })).toBeVisible()
    expect(onUpdateTicket).not.toHaveBeenCalled()
  })

  it("rejects an empty title", async () => {
    const user = userEvent.setup()
    const onUpdateTicket = vi.fn()

    render(
      <DialogWithSession ticket={baseTicket} onUpdateTicket={onUpdateTicket} />
    )

    await user.click(screen.getByRole("button", { name: "Edit" }))
    await user.clear(screen.getByLabelText("Title"))
    await user.click(screen.getByRole("button", { name: "Save" }))

    expect(
      await screen.findByText("Title cannot be empty.")
    ).toBeInTheDocument()
    expect(onUpdateTicket).not.toHaveBeenCalled()
  })

  it("cancels an unchanged edit straight away, via the button or Escape, without closing", async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()

    render(<DialogWithSession ticket={baseTicket} onClose={onClose} />)

    await user.click(screen.getByRole("button", { name: "Edit" }))
    await user.click(screen.getByRole("button", { name: "Cancel" }))
    expect(screen.getByRole("button", { name: "Edit" })).toBeVisible()

    await user.click(screen.getByRole("button", { name: "Edit" }))
    await user.keyboard("{Escape}")
    expect(screen.getByRole("button", { name: "Edit" })).toBeVisible()
    expect(onClose).not.toHaveBeenCalled()

    // Not editing: Escape closes the dialog.
    await user.keyboard("{Escape}")
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it("asks before discarding unsaved changes on Cancel or Escape", async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()

    render(<DialogWithSession ticket={baseTicket} onClose={onClose} />)

    await user.click(screen.getByRole("button", { name: "Edit" }))
    await user.type(screen.getByLabelText("Title"), " now")
    await user.click(screen.getByRole("button", { name: "Cancel" }))

    expect(screen.getByText("Unsaved changes")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Keep editing" }))
    expect(screen.queryByText("Unsaved changes")).not.toBeInTheDocument()
    expect(screen.getByLabelText("Title")).toHaveFocus()
    expect(screen.getByLabelText("Title")).toHaveValue("Fix login redirect now")

    await user.keyboard("{Escape}")
    await user.click(screen.getByRole("button", { name: "Discard changes" }))

    expect(screen.getByRole("button", { name: "Edit" })).toBeVisible()
    expect(
      screen.getByRole("dialog", { name: "Fix login redirect" })
    ).toBeVisible()
    expect(onClose).not.toHaveBeenCalled()

    // Editing again starts from the saved ticket, not the discarded draft.
    await user.click(screen.getByRole("button", { name: "Edit" }))
    expect(screen.getByLabelText("Title")).toHaveValue("Fix login redirect")
  })

  it("asks before closing with unsaved changes and closes on Discard & close", async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()

    render(<DialogWithSession ticket={baseTicket} onClose={onClose} />)

    await user.click(screen.getByRole("button", { name: "Edit" }))
    await user.type(screen.getByLabelText("Description"), "!")
    await user.click(screen.getByRole("button", { name: "Close" }))
    expect(onClose).not.toHaveBeenCalled()

    // Escape keeps the existing close prompt instead of downgrading it.
    await user.keyboard("{Escape}")
    await user.click(screen.getByRole("button", { name: "Discard & close" }))
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it("closes straight away while editing without changes", async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()

    render(<DialogWithSession ticket={baseTicket} onClose={onClose} />)

    await user.click(screen.getByRole("button", { name: "Edit" }))
    await user.click(screen.getByRole("button", { name: "Close" }))
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it("changes status instantly in view mode and ignores the current status", async () => {
    const user = userEvent.setup()
    const onUpdateTicket = vi.fn().mockResolvedValue(baseTicket)
    const onClearSaveError = vi.fn()

    render(
      <DialogWithSession
        ticket={baseTicket}
        onUpdateTicket={onUpdateTicket}
        onClearSaveError={onClearSaveError}
      />
    )

    await user.click(screen.getByRole("button", { name: "In progress" }))
    expect(onUpdateTicket).toHaveBeenCalledWith("t-1", {
      status: "IN_PROGRESS",
    })
    expect(onClearSaveError).toHaveBeenCalled()

    // Clicking the active item would deselect it; the status is kept.
    await user.click(screen.getByRole("button", { name: "Todo" }))
    expect(onUpdateTicket).toHaveBeenCalledTimes(1)
  })

  it("keeps the draft and shows the error when a save fails", async () => {
    const user = userEvent.setup()
    const onUpdateTicket = vi.fn().mockResolvedValue(null)
    const onClearSaveError = vi.fn()

    const { rerender } = render(
      <DialogWithSession
        ticket={baseTicket}
        onUpdateTicket={onUpdateTicket}
        onClearSaveError={onClearSaveError}
      />
    )

    await user.click(screen.getByRole("button", { name: "Edit" }))
    await user.type(screen.getByLabelText("Title"), "!")
    await user.click(screen.getByRole("button", { name: "Save" }))
    await waitFor(() => {
      expect(onUpdateTicket).toHaveBeenCalledTimes(1)
    })

    rerender(
      <DialogWithSession
        ticket={baseTicket}
        saveError="Check your connection and try again."
        onUpdateTicket={onUpdateTicket}
        onClearSaveError={onClearSaveError}
      />
    )

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Could not update ticket"
    )
    expect(screen.getByLabelText("Title")).toHaveValue("Fix login redirect!")

    onClearSaveError.mockClear()
    await user.type(screen.getByLabelText("Title"), "?")
    expect(onClearSaveError).toHaveBeenCalled()
  })

  it("shows a save error in view mode too", () => {
    render(<DialogWithSession ticket={baseTicket} saveError="Status failed." />)

    expect(screen.getByRole("alert")).toHaveTextContent("Status failed.")
  })

  it("locks the form and dismissal while saving", async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    const onUpdateTicket = vi.fn()

    const { rerender } = render(
      <DialogWithSession ticket={baseTicket} onClose={onClose} />
    )
    await user.click(screen.getByRole("button", { name: "Edit" }))
    await user.type(screen.getByLabelText("Title"), "!")

    rerender(
      <DialogWithSession
        ticket={baseTicket}
        isSaving
        onClose={onClose}
        onUpdateTicket={onUpdateTicket}
      />
    )

    expect(screen.getByRole("button", { name: "Saving…" })).toBeDisabled()
    expect(screen.getByRole("button", { name: "Cancel" })).toBeDisabled()
    expect(screen.getByLabelText("Title")).toBeDisabled()
    expect(
      screen.queryByRole("button", { name: "Close" })
    ).not.toBeInTheDocument()

    await user.keyboard("{Escape}")
    fireEvent.keyDown(screen.getByLabelText("Description"), {
      key: "Enter",
      ctrlKey: true,
    })
    expect(onClose).not.toHaveBeenCalled()
    expect(onUpdateTicket).not.toHaveBeenCalled()
    expect(screen.queryByText("Unsaved changes")).not.toBeInTheDocument()
  })

  it("disables Edit and status changes while saving", async () => {
    const user = userEvent.setup()
    const onUpdateTicket = vi.fn()

    render(
      <DialogWithSession
        ticket={baseTicket}
        isSaving
        onUpdateTicket={onUpdateTicket}
      />
    )

    expect(screen.getByRole("button", { name: "Edit" })).toBeDisabled()
    expect(screen.getByRole("button", { name: "Done" })).toBeDisabled()
    await user.keyboard("{Escape}")
    expect(screen.getByRole("dialog")).toBeVisible()
  })

  it("deletes the ticket after confirmation and closes", async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    const onDeleteTicket = vi.fn().mockResolvedValue(true)

    render(
      <DialogWithSession
        ticket={baseTicket}
        onClose={onClose}
        onDeleteTicket={onDeleteTicket}
      />
    )

    await user.click(screen.getByRole("button", { name: "Delete ticket" }))
    expect(onDeleteTicket).not.toHaveBeenCalled()
    expect(screen.getByText("Delete this ticket?")).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Delete ticket" })).toBeDisabled()
    expect(screen.getByRole("button", { name: "Edit" })).toBeDisabled()

    await user.click(screen.getByRole("button", { name: "Delete" }))

    await waitFor(() => {
      expect(onClose).toHaveBeenCalledTimes(1)
    })
    expect(onDeleteTicket).toHaveBeenCalledWith("t-1")
  })

  it("backs out of a pending delete with Cancel or Escape without closing", async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    const onDeleteTicket = vi.fn()

    render(
      <DialogWithSession
        ticket={baseTicket}
        onClose={onClose}
        onDeleteTicket={onDeleteTicket}
      />
    )

    await user.click(screen.getByRole("button", { name: "Delete ticket" }))
    await user.click(screen.getByRole("button", { name: "Cancel" }))
    expect(screen.queryByText("Delete this ticket?")).not.toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Delete ticket" }))
    await user.keyboard("{Escape}")
    expect(screen.queryByText("Delete this ticket?")).not.toBeInTheDocument()
    expect(onClose).not.toHaveBeenCalled()
    expect(onDeleteTicket).not.toHaveBeenCalled()
  })

  it("locks the dialog while deleting and shows a delete error", async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()

    const { rerender } = render(
      <DialogWithSession ticket={baseTicket} onClose={onClose} />
    )
    await user.click(screen.getByRole("button", { name: "Delete ticket" }))

    rerender(
      <DialogWithSession ticket={baseTicket} onClose={onClose} isDeleting />
    )
    expect(screen.getByRole("button", { name: "Deleting…" })).toBeDisabled()
    expect(screen.getByRole("button", { name: "Cancel" })).toBeDisabled()
    expect(
      screen.queryByRole("button", { name: "Close" })
    ).not.toBeInTheDocument()
    await user.keyboard("{Escape}")
    expect(screen.getByText("Delete this ticket?")).toBeInTheDocument()
    expect(onClose).not.toHaveBeenCalled()

    rerender(
      <DialogWithSession
        ticket={baseTicket}
        onClose={onClose}
        deleteError="Check your connection and try again."
      />
    )
    expect(screen.getByText("Could not delete ticket")).toBeInTheDocument()
    // The confirmation stays open so the delete can be retried.
    expect(screen.getByRole("button", { name: "Delete" })).toBeEnabled()
  })
})
