import { act, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it } from "vitest"

import { bugLabel, docsLabel } from "../hooks/test-utils"
import { LabelRow } from "./label-row"
import { makeLabelForm, makeSession } from "./session-fixture"

describe("LabelRow", () => {
  it("shows the label and its usage, with edit and delete buttons", async () => {
    const user = userEvent.setup()
    const session = makeSession()
    render(
      <LabelRow
        label={bugLabel}
        edit={session.edit}
        remove={session.remove}
        isBusy={false}
      />
    )

    expect(screen.getByText("1 ticket")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Edit label bug" }))
    expect(session.edit.start).toHaveBeenCalledWith(bugLabel)
    await user.click(screen.getByRole("button", { name: "Delete label bug" }))
    expect(session.remove.request).toHaveBeenCalledWith("l-bug")
  })

  it("pluralises usage and says when a label is unused", () => {
    const session = makeSession()
    const { rerender } = render(
      <LabelRow
        label={{ ...bugLabel, ticketCount: 3 }}
        edit={session.edit}
        remove={session.remove}
        isBusy
      />
    )
    expect(screen.getByText("3 tickets")).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: "Edit label bug" })
    ).toBeDisabled()

    rerender(
      <LabelRow
        label={docsLabel}
        edit={session.edit}
        remove={session.remove}
        isBusy={false}
      />
    )
    expect(screen.getByText("Not used yet")).toBeInTheDocument()
  })

  it("renders the inline edit form for the label being edited", async () => {
    const user = userEvent.setup()
    const form = makeLabelForm()
    act(() => form.reset({ name: "bug", color: "RED" }))
    const session = makeSession({ edit: { labelId: "l-bug", form } })
    render(
      <LabelRow
        label={bugLabel}
        edit={session.edit}
        remove={session.remove}
        isBusy={false}
      />
    )

    expect(screen.getByLabelText("Rename “bug”")).toHaveValue("bug")
    await user.click(screen.getByRole("button", { name: "Save" }))
    expect(session.edit.submit).toHaveBeenCalledTimes(1)
  })

  it("asks for confirmation, then deletes or cancels", async () => {
    const user = userEvent.setup()
    const session = makeSession({ remove: { labelId: "l-bug" } })
    render(
      <LabelRow
        label={bugLabel}
        edit={session.edit}
        remove={session.remove}
        isBusy={false}
      />
    )

    expect(screen.getByText("Delete “bug”?")).toBeInTheDocument()
    expect(
      screen.getByText(/removed from 1 ticket; the tickets are kept/)
    ).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Delete label" }))
    expect(session.remove.confirm).toHaveBeenCalledTimes(1)
    await user.click(screen.getByRole("button", { name: "Cancel" }))
    expect(session.remove.cancel).toHaveBeenCalledTimes(1)
  })

  it("shows the deleting state and errors for an unused label", () => {
    const session = makeSession({
      remove: { labelId: "l-docs", isDeleting: true, error: "Try again." },
    })
    render(
      <LabelRow
        label={docsLabel}
        edit={session.edit}
        remove={session.remove}
        isBusy
      />
    )

    expect(screen.getByText(/No tickets use it\./)).toBeInTheDocument()
    expect(
      screen.getByText("Could not delete the label. Try again.")
    ).toBeInTheDocument()
    expect(screen.getByRole("button", { name: "Deleting…" })).toBeDisabled()
  })
})
