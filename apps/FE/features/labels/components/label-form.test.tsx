import { act, fireEvent, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"

import { useLabelForm, type LabelFormApi } from "../hooks/use-label-form"
import { LabelForm, type LabelFormProps } from "./label-form"
import { makeLabelForm } from "./session-fixture"

function renderForm(overrides: Partial<LabelFormProps> = {}) {
  const props: LabelFormProps = {
    id: "new-label",
    nameLabel: "New label",
    form: makeLabelForm(),
    serverError: null,
    isSubmitting: false,
    submitLabel: "Create",
    submittingLabel: "Creating…",
    onSubmit: vi.fn(async () => {}),
    onClearServerError: vi.fn(),
    ...overrides,
  }
  render(<LabelForm {...props} />)
  return props
}

describe("LabelForm", () => {
  it("binds the name and color to the form and submits", async () => {
    const user = userEvent.setup()
    const props = renderForm()
    const form: LabelFormApi = props.form

    await user.type(screen.getByLabelText("New label"), "bug")
    expect(form.getValues("name")).toBe("bug")
    expect(props.onClearServerError).toHaveBeenCalled()

    await user.click(screen.getByRole("button", { name: "Teal" }))
    expect(form.getValues("color")).toBe("TEAL")

    await user.click(screen.getByRole("button", { name: "Create" }))
    expect(props.onSubmit).toHaveBeenCalledTimes(1)
  })

  it("shows a placeholder preview, the busy state, and the server error", () => {
    renderForm({ serverError: "Try again.", isSubmitting: true })

    expect(screen.getByText("preview")).toBeInTheDocument()
    expect(screen.getByText("Try again.")).toBeInTheDocument()
    expect(screen.getByLabelText("New label")).toHaveAttribute(
      "aria-invalid",
      "true"
    )
    expect(screen.getByRole("button", { name: "Creating…" })).toBeDisabled()
  })

  it("prefers the field's validation error over the server error", () => {
    let form: LabelFormApi | undefined
    // The form's owner must re-render for errors to show, as in the app.
    function Harness() {
      form = useLabelForm()
      return (
        <LabelForm
          id="new-label"
          nameLabel="New label"
          form={form}
          serverError="Try again."
          isSubmitting={false}
          submitLabel="Create"
          submittingLabel="Creating…"
          onSubmit={vi.fn(async () => {})}
          onClearServerError={vi.fn()}
        />
      )
    }
    render(<Harness />)
    expect(screen.getByText("Try again.")).toBeInTheDocument()

    act(() => form!.setError("name", { message: "Give the label a name." }))

    expect(screen.getByText("Give the label a name.")).toBeInTheDocument()
    expect(screen.queryByText("Try again.")).toBeNull()
  })

  it("offers Cancel, which Escape also triggers, when onCancel is given", async () => {
    const user = userEvent.setup()
    const props = renderForm({ onCancel: vi.fn() })

    await user.click(screen.getByRole("button", { name: "Cancel" }))
    fireEvent.keyDown(screen.getByLabelText("New label"), { key: "Escape" })
    expect(props.onCancel).toHaveBeenCalledTimes(2)
  })

  it("ignores Escape without onCancel", () => {
    renderForm()

    expect(() =>
      fireEvent.keyDown(screen.getByLabelText("New label"), { key: "Escape" })
    ).not.toThrow()
    expect(screen.queryByRole("button", { name: "Cancel" })).toBeNull()
  })
})
