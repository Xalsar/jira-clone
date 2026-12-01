import { fireEvent, render, screen, waitFor } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"

import { CreateTicketDialog } from "./create-ticket-dialog"

describe("CreateTicketDialog", () => {
  it("validates blank title, clears errors on input, and submits trimmed fields with selected column", async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn().mockResolvedValue(undefined)
    const onClearSubmitError = vi.fn()

    render(
      <CreateTicketDialog
        open
        defaultStatus="TODO"
        isSubmitting={false}
        submitError={null}
        onOpenChange={vi.fn()}
        onSubmit={onSubmit}
        onClearSubmitError={onClearSubmitError}
      />
    )

    await user.click(screen.getByRole("button", { name: "Create ticket" }))

    expect(onSubmit).not.toHaveBeenCalled()
    expect(
      await screen.findByText("Enter a title before creating the ticket.")
    ).toBeInTheDocument()

    const titleInput = screen.getByLabelText("Title")
    expect(titleInput).toHaveFocus()

    await user.type(titleInput, "  Build ticket dialog  ")
    await waitFor(() => {
      expect(
        screen.queryByText("Enter a title before creating the ticket.")
      ).not.toBeInTheDocument()
    })

    await user.type(
      screen.getByLabelText(/Description/),
      "  Uses Base UI primitives  "
    )
    await user.click(screen.getByRole("button", { name: "In progress" }))
    await user.click(screen.getByRole("button", { name: "Create ticket" }))

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith({
        title: "Build ticket dialog",
        description: "Uses Base UI primitives",
        status: "IN_PROGRESS",
      })
    })
  })

  it("submits with null description via Cmd+Enter and resets defaults when reopened", async () => {
    const user = userEvent.setup()
    const onSubmit = vi.fn().mockResolvedValue(undefined)

    const { rerender } = render(
      <CreateTicketDialog
        open
        defaultStatus="DONE"
        isSubmitting={false}
        submitError={null}
        onOpenChange={vi.fn()}
        onSubmit={onSubmit}
        onClearSubmitError={vi.fn()}
      />
    )

    const titleInput = screen.getByLabelText("Title")
    await user.type(titleInput, "Shipped item")
    fireEvent.keyDown(titleInput, { key: "Enter", metaKey: true })

    await waitFor(() => {
      expect(onSubmit).toHaveBeenCalledWith({
        title: "Shipped item",
        description: null,
        status: "DONE",
      })
    })

    // Reopen with a different defaultStatus -> form resets cleanly
    rerender(
      <CreateTicketDialog
        open={false}
        defaultStatus="DONE"
        isSubmitting={false}
        submitError={null}
        onOpenChange={vi.fn()}
        onSubmit={onSubmit}
        onClearSubmitError={vi.fn()}
      />
    )
    rerender(
      <CreateTicketDialog
        open
        defaultStatus="IN_PROGRESS"
        isSubmitting={false}
        submitError={null}
        onOpenChange={vi.fn()}
        onSubmit={onSubmit}
        onClearSubmitError={vi.fn()}
      />
    )

    expect(screen.getByLabelText("Title")).toHaveValue("")
    expect(screen.getByRole("button", { name: "In progress" })).toHaveAttribute(
      "aria-pressed",
      "true"
    )
  })

  it("displays submit error alert and clears it when editing title or description", async () => {
    const user = userEvent.setup()
    const onClearSubmitError = vi.fn()

    render(
      <CreateTicketDialog
        open
        defaultStatus="TODO"
        isSubmitting={false}
        submitError="Check your connection and try again."
        onOpenChange={vi.fn()}
        onSubmit={vi.fn()}
        onClearSubmitError={onClearSubmitError}
      />
    )

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Could not create ticket"
    )

    await user.type(screen.getByLabelText("Title"), "A")
    await user.type(screen.getByLabelText(/Description/), "B")

    expect(onClearSubmitError).toHaveBeenCalledTimes(2)
  })

  it("disables controls and prevents dismissal while submitting", async () => {
    const user = userEvent.setup()
    const onOpenChange = vi.fn()
    const onSubmit = vi.fn()

    render(
      <CreateTicketDialog
        open
        defaultStatus="TODO"
        isSubmitting
        submitError={null}
        onOpenChange={onOpenChange}
        onSubmit={onSubmit}
        onClearSubmitError={vi.fn()}
      />
    )

    expect(screen.getByRole("button", { name: "Creating…" })).toBeDisabled()
    expect(screen.getByRole("button", { name: "Cancel" })).toBeDisabled()
    expect(screen.getByLabelText("Title")).toBeDisabled()

    await user.keyboard("{Escape}")
    fireEvent.keyDown(screen.getByLabelText("Title"), {
      key: "Enter",
      ctrlKey: true,
    })

    expect(onOpenChange).not.toHaveBeenCalled()
    expect(onSubmit).not.toHaveBeenCalled()
  })

  it("calls onOpenChange(false) when Cancel is clicked", async () => {
    const user = userEvent.setup()
    const onOpenChange = vi.fn()

    render(
      <CreateTicketDialog
        open
        defaultStatus="TODO"
        isSubmitting={false}
        submitError={null}
        onOpenChange={onOpenChange}
        onSubmit={vi.fn()}
        onClearSubmitError={vi.fn()}
      />
    )

    await user.click(screen.getByRole("button", { name: "Cancel" }))

    expect(onOpenChange).toHaveBeenCalledWith(false)
  })
})
