import { fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"

import type { Ticket, UpdateTicket } from "@/src/lib/api/generated/model"

import { useTicketEditSession } from "../hooks/use-ticket-edit-session"
import { TicketDetailDialog } from "./ticket-detail-dialog"

interface DialogWithSessionProps {
  ticket: Ticket | null
  isSaving: boolean
  saveError: string | null
  onClose: () => void
  onUpdateTicket: (
    ticketId: string,
    input: UpdateTicket
  ) => Promise<Ticket | null>
  onClearSaveError: () => void
}

// The dialog is presentational; pair it with the real edit-session hook so
// these tests exercise the full editing behaviour the way TicketDetail does.
function DialogWithSession({
  ticket,
  isSaving,
  saveError,
  onClose,
  onUpdateTicket,
  onClearSaveError,
}: DialogWithSessionProps) {
  const editSession = useTicketEditSession({
    ticket,
    isSaving,
    saveError,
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
    />
  )
}

const baseTicket: Ticket = {
  id: "t-1",
  title: "Fix login redirect",
  description: "Preserve original URL after sign-in",
  status: "TODO",
  position: "i0",
  createdAt: "2026-11-29T12:00:00.000Z",
  updatedAt: "2026-12-01T14:30:00.000Z",
}

describe("TicketDetailDialog", () => {
  it("renders nothing when ticket is null", () => {
    render(
      <DialogWithSession
        ticket={null}
        isSaving={false}
        saveError={null}
        onClose={vi.fn()}
        onUpdateTicket={vi.fn()}
        onClearSaveError={vi.fn()}
      />
    )

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
  })

  it("displays title, description, column, and timestamps in read mode", () => {
    render(
      <DialogWithSession
        ticket={baseTicket}
        isSaving={false}
        saveError={null}
        onClose={vi.fn()}
        onUpdateTicket={vi.fn()}
        onClearSaveError={vi.fn()}
      />
    )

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
    expect(screen.getByText(/^Updated /)).toBeInTheDocument()
  })

  it("shows empty description placeholder and supports unparseable timestamps gracefully", () => {
    render(
      <DialogWithSession
        ticket={{
          ...baseTicket,
          description: null,
          createdAt: "invalid-date",
        }}
        isSaving={false}
        saveError={null}
        onClose={vi.fn()}
        onUpdateTicket={vi.fn()}
        onClearSaveError={vi.fn()}
      />
    )

    expect(screen.getByText("Add a description…")).toBeInTheDocument()
    expect(screen.getByText("Created invalid-date")).toBeInTheDocument()
  })

  it("edits title inline on click and saves on Enter, validates empty input, and reverts on Escape without closing dialog", async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    const onUpdateTicket = vi.fn().mockResolvedValue({
      ...baseTicket,
      title: "Updated login redirect",
    })
    const onClearSaveError = vi.fn()

    render(
      <DialogWithSession
        ticket={baseTicket}
        isSaving={false}
        saveError="Previous error"
        onClose={onClose}
        onUpdateTicket={onUpdateTicket}
        onClearSaveError={onClearSaveError}
      />
    )

    await user.click(screen.getByRole("button", { name: "Fix login redirect" }))
    expect(onClearSaveError).toHaveBeenCalled()

    const input = screen.getByLabelText("Ticket title")
    expect(input).toHaveValue("Fix login redirect")

    // Escape cancels inline edit without closing dialog
    await user.clear(input)
    await user.type(input, "Temporary title{Escape}")
    expect(screen.queryByLabelText("Ticket title")).not.toBeInTheDocument()
    expect(onClose).not.toHaveBeenCalled()
    expect(onUpdateTicket).not.toHaveBeenCalled()

    // Empty title shows validation error
    await user.click(screen.getByRole("button", { name: "Fix login redirect" }))
    const retryInput = screen.getByLabelText("Ticket title")
    await user.clear(retryInput)
    await user.type(retryInput, "   {Enter}")
    expect(screen.getByText("Title cannot be empty.")).toBeInTheDocument()
    expect(onUpdateTicket).not.toHaveBeenCalled()

    // Typing clears validation error and Enter submits
    await user.clear(retryInput)
    await user.type(retryInput, "  Updated login redirect  {Enter}")
    expect(onUpdateTicket).toHaveBeenCalledWith("t-1", {
      title: "Updated login redirect",
    })
    expect(screen.queryByLabelText("Ticket title")).not.toBeInTheDocument()
  })

  it("saves title on blur and skips API call when title is unchanged", async () => {
    const user = userEvent.setup()
    const onUpdateTicket = vi.fn().mockResolvedValue({
      ...baseTicket,
      title: "Saved on blur",
    })

    render(
      <DialogWithSession
        ticket={baseTicket}
        isSaving={false}
        saveError={null}
        onClose={vi.fn()}
        onUpdateTicket={onUpdateTicket}
        onClearSaveError={vi.fn()}
      />
    )

    // Unchanged title exits cleanly on blur
    await user.click(screen.getByRole("button", { name: "Fix login redirect" }))
    expect(screen.getByLabelText("Ticket title")).toHaveFocus()
    await user.tab()
    expect(onUpdateTicket).not.toHaveBeenCalled()
    expect(screen.queryByLabelText("Ticket title")).not.toBeInTheDocument()

    // Changed title saves on blur
    await user.click(screen.getByRole("button", { name: "Fix login redirect" }))
    const input = screen.getByLabelText("Ticket title")
    await user.clear(input)
    await user.type(input, "Saved on blur")
    await user.tab()

    expect(onUpdateTicket).toHaveBeenCalledWith("t-1", {
      title: "Saved on blur",
    })
  })

  it("edits description inline with Save, Cancel, Escape, Ctrl+Enter, and clears blank description to null", async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    const onUpdateTicket = vi
      .fn()
      .mockResolvedValueOnce({
        ...baseTicket,
        description: "New details",
      })
      .mockResolvedValueOnce({
        ...baseTicket,
        description: null,
      })
    const onClearSaveError = vi.fn()

    const { rerender } = render(
      <DialogWithSession
        ticket={baseTicket}
        isSaving={false}
        saveError="Failed earlier"
        onClose={onClose}
        onUpdateTicket={onUpdateTicket}
        onClearSaveError={onClearSaveError}
      />
    )

    // Click to open description editor, then Cancel
    await user.click(screen.getByRole("button", { name: "Edit description" }))
    expect(onClearSaveError).toHaveBeenCalled()
    const textarea = screen.getByLabelText("Ticket description")
    expect(textarea).toHaveValue("Preserve original URL after sign-in")

    await user.click(screen.getByRole("button", { name: "Cancel" }))
    expect(
      screen.queryByLabelText("Ticket description")
    ).not.toBeInTheDocument()

    // Escape cancels immediately when description is unchanged
    await user.click(screen.getByRole("button", { name: "Edit description" }))
    await user.keyboard("{Escape}")
    expect(
      screen.queryByLabelText("Ticket description")
    ).not.toBeInTheDocument()
    expect(onClose).not.toHaveBeenCalled()

    // Explicit Cancel button discards dirty edits without prompting
    await user.click(screen.getByRole("button", { name: "Edit description" }))
    await user.type(screen.getByLabelText("Ticket description"), " extra")
    await user.click(screen.getByRole("button", { name: "Cancel" }))
    expect(
      screen.queryByLabelText("Ticket description")
    ).not.toBeInTheDocument()
    expect(
      screen.queryByText("Unsaved description changes")
    ).not.toBeInTheDocument()
    expect(onClose).not.toHaveBeenCalled()

    // Unchanged description skips API call on Save
    await user.click(screen.getByRole("button", { name: "Edit description" }))
    await user.click(screen.getByRole("button", { name: "Save" }))
    expect(onUpdateTicket).not.toHaveBeenCalled()

    // Save via button
    await user.click(screen.getByRole("button", { name: "Edit description" }))
    const editArea = screen.getByLabelText("Ticket description")
    await user.clear(editArea)
    await user.type(editArea, "  New details  ")
    await user.click(screen.getByRole("button", { name: "Save" }))
    expect(onUpdateTicket).toHaveBeenCalledWith("t-1", {
      description: "New details",
    })

    // Rerender with updated ticket and clear description via Ctrl+Enter
    rerender(
      <DialogWithSession
        ticket={{ ...baseTicket, description: "New details" }}
        isSaving={false}
        saveError={null}
        onClose={onClose}
        onUpdateTicket={onUpdateTicket}
        onClearSaveError={onClearSaveError}
      />
    )

    await user.click(screen.getByRole("button", { name: "Edit description" }))
    const clearArea = screen.getByLabelText("Ticket description")
    await user.clear(clearArea)
    fireEvent.keyDown(clearArea, { key: "Enter", ctrlKey: true })
    expect(onUpdateTicket).toHaveBeenCalledWith("t-1", {
      description: null,
    })
  })

  it("changes status via column toggle and updates ticket immediately", async () => {
    const user = userEvent.setup()
    const onUpdateTicket = vi.fn().mockResolvedValue({
      ...baseTicket,
      status: "IN_PROGRESS",
    })
    const onClearSaveError = vi.fn()

    render(
      <DialogWithSession
        ticket={baseTicket}
        isSaving={false}
        saveError="Old error"
        onClose={vi.fn()}
        onUpdateTicket={onUpdateTicket}
        onClearSaveError={onClearSaveError}
      />
    )

    await user.click(screen.getByRole("button", { name: "In progress" }))
    expect(onClearSaveError).toHaveBeenCalled()
    expect(onUpdateTicket).toHaveBeenCalledWith("t-1", {
      status: "IN_PROGRESS",
    })
  })

  it("preserves draft and renders error alert when save fails, and locks dialog dismissal while saving", async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    const onUpdateTicket = vi.fn().mockResolvedValue(null)

    const { rerender } = render(
      <DialogWithSession
        ticket={baseTicket}
        isSaving={false}
        saveError="Check your connection and try again."
        onClose={onClose}
        onUpdateTicket={onUpdateTicket}
        onClearSaveError={vi.fn()}
      />
    )

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Could not update ticket"
    )

    await user.click(screen.getByRole("button", { name: "Edit description" }))
    await user.type(screen.getByLabelText("Ticket description"), " updated")
    await user.click(screen.getByRole("button", { name: "Save" }))
    // Stays in edit mode when onUpdateTicket resolves to null
    expect(screen.getByLabelText("Ticket description")).toBeInTheDocument()

    // While saving, Save button shows Saving… and Escape does not close dialog
    rerender(
      <DialogWithSession
        ticket={baseTicket}
        isSaving
        saveError={null}
        onClose={onClose}
        onUpdateTicket={onUpdateTicket}
        onClearSaveError={vi.fn()}
      />
    )

    expect(screen.getByRole("button", { name: "Saving…" })).toBeDisabled()
    await user.keyboard("{Escape}")
    expect(onClose).not.toHaveBeenCalled()
  })

  it("cancels an unchanged active edit on the first Escape when focus has moved to the Save button, and closes on the second", async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()

    render(
      <DialogWithSession
        ticket={baseTicket}
        isSaving={false}
        saveError={null}
        onClose={onClose}
        onUpdateTicket={vi.fn()}
        onClearSaveError={vi.fn()}
      />
    )

    await user.click(screen.getByRole("button", { name: "Edit description" }))
    screen.getByRole("button", { name: "Save" }).focus()

    await user.keyboard("{Escape}")
    expect(
      screen.queryByLabelText("Ticket description")
    ).not.toBeInTheDocument()
    expect(onClose).not.toHaveBeenCalled()

    await user.keyboard("{Escape}")
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  it("prompts before closing when description has unsaved edits, allows keeping or discarding, and clears prompt on further typing", async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    const props = {
      isSaving: false,
      saveError: null,
      onClose,
      onUpdateTicket: vi.fn(),
      onClearSaveError: vi.fn(),
    }

    const { rerender } = render(
      <DialogWithSession ticket={baseTicket} {...props} />
    )

    await user.click(screen.getByRole("button", { name: "Edit description" }))
    const textarea = screen.getByLabelText("Ticket description")
    await user.type(textarea, " with unsaved draft")

    // Attempting to close shows the confirmation banner instead of closing
    await user.click(screen.getByRole("button", { name: "Close" }))
    expect(onClose).not.toHaveBeenCalled()
    expect(screen.getByText("Unsaved description changes")).toBeInTheDocument()

    // Pressing Escape while close prompt is shown keeps the "Discard & close" prompt
    await user.keyboard("{Escape}")
    expect(onClose).not.toHaveBeenCalled()
    expect(
      screen.getByRole("button", { name: "Discard & close" })
    ).toBeInTheDocument()

    // Keep editing dismisses the banner, preserves draft, and restores textarea focus
    await user.click(screen.getByRole("button", { name: "Keep editing" }))
    expect(
      screen.queryByText("Unsaved description changes")
    ).not.toBeInTheDocument()
    expect(textarea).toHaveValue(
      "Preserve original URL after sign-in with unsaved draft"
    )
    expect(textarea).toHaveFocus()

    // Typing again after triggering the banner clears it automatically
    await user.click(screen.getByRole("button", { name: "Close" }))
    expect(screen.getByText("Unsaved description changes")).toBeInTheDocument()
    await user.type(textarea, "!")
    expect(
      screen.queryByText("Unsaved description changes")
    ).not.toBeInTheDocument()

    // Discard & close closes the dialog and resets edit mode
    await user.click(screen.getByRole("button", { name: "Close" }))
    await user.click(screen.getByRole("button", { name: "Discard & close" }))
    expect(onClose).toHaveBeenCalledTimes(1)

    rerender(<DialogWithSession ticket={null} {...props} />)
    rerender(<DialogWithSession ticket={baseTicket} {...props} />)
    expect(
      await screen.findByRole("button", { name: "Edit description" })
    ).toBeInTheDocument()
  })

  it("prompts on Escape and when switching to title while description is dirty", async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()

    render(
      <DialogWithSession
        ticket={baseTicket}
        isSaving={false}
        saveError={null}
        onClose={onClose}
        onUpdateTicket={vi.fn()}
        onClearSaveError={vi.fn()}
      />
    )

    // Escape inside textarea with dirty edits prompts instead of silently discarding
    await user.click(screen.getByRole("button", { name: "Edit description" }))
    await user.type(screen.getByLabelText("Ticket description"), " draft")
    await user.keyboard("{Escape}")
    expect(screen.getByText("Unsaved description changes")).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: "Discard changes" })
    ).toBeInTheDocument()
    expect(onClose).not.toHaveBeenCalled()

    // Clicking Close escalates the Escape prompt to Discard & close
    await user.click(screen.getByRole("button", { name: "Close" }))
    expect(
      screen.getByRole("button", { name: "Discard & close" })
    ).toBeInTheDocument()

    // Escape when focus is on Save button with dirty edits prompts and Discard changes exits edit mode
    await user.click(screen.getByRole("button", { name: "Keep editing" }))
    screen.getByRole("button", { name: "Save" }).focus()
    await user.keyboard("{Escape}")
    await user.click(screen.getByRole("button", { name: "Discard changes" }))
    expect(
      screen.queryByLabelText("Ticket description")
    ).not.toBeInTheDocument()
    expect(onClose).not.toHaveBeenCalled()

    expect(onClose).not.toHaveBeenCalled()
  })

  it("edits the title while the description draft stays open, like Jira", async () => {
    const user = userEvent.setup()
    const onUpdateTicket = vi.fn().mockResolvedValue({
      ...baseTicket,
      title: "Renamed",
    })

    render(
      <DialogWithSession
        ticket={baseTicket}
        isSaving={false}
        saveError={null}
        onClose={vi.fn()}
        onUpdateTicket={onUpdateTicket}
        onClearSaveError={vi.fn()}
      />
    )

    await user.click(screen.getByRole("button", { name: "Edit description" }))
    await user.type(screen.getByLabelText("Ticket description"), " more")

    // Opening the title does not prompt or close the description editor
    await user.click(screen.getByRole("button", { name: "Fix login redirect" }))
    expect(
      screen.queryByText("Unsaved description changes")
    ).not.toBeInTheDocument()
    expect(screen.getByLabelText("Ticket title")).toBeInTheDocument()
    expect(screen.getByLabelText("Ticket description")).toHaveValue(
      "Preserve original URL after sign-in more"
    )

    // Saving the title keeps the description draft open
    const titleInput = screen.getByLabelText("Ticket title")
    await user.clear(titleInput)
    await user.type(titleInput, "Renamed{Enter}")
    expect(onUpdateTicket).toHaveBeenCalledWith("t-1", { title: "Renamed" })
    expect(screen.queryByLabelText("Ticket title")).not.toBeInTheDocument()
    expect(screen.getByLabelText("Ticket description")).toHaveValue(
      "Preserve original URL after sign-in more"
    )
  })

  it("resets edit mode when the dialog is closed while editing without changes", async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    const props = {
      isSaving: false,
      saveError: null,
      onClose,
      onUpdateTicket: vi.fn(),
      onClearSaveError: vi.fn(),
    }

    const { rerender } = render(
      <DialogWithSession ticket={baseTicket} {...props} />
    )

    await user.click(screen.getByRole("button", { name: "Edit description" }))
    await user.click(screen.getByRole("button", { name: "Close" }))
    expect(onClose).toHaveBeenCalledTimes(1)

    rerender(<DialogWithSession ticket={null} {...props} />)
    rerender(<DialogWithSession ticket={baseTicket} {...props} />)

    expect(
      await screen.findByRole("button", { name: "Edit description" })
    ).toBeInTheDocument()
    expect(
      screen.queryByLabelText("Ticket description")
    ).not.toBeInTheDocument()
  })

  it("closes dialog on Escape when not editing and on close button click", async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()

    render(
      <DialogWithSession
        ticket={baseTicket}
        isSaving={false}
        saveError={null}
        onClose={onClose}
        onUpdateTicket={vi.fn()}
        onClearSaveError={vi.fn()}
      />
    )

    await user.keyboard("{Escape}")
    expect(onClose).toHaveBeenCalledTimes(1)

    await user.click(screen.getByRole("button", { name: "Close" }))
    expect(onClose).toHaveBeenCalledTimes(2)
  })
})
