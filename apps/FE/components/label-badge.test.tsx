import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"

import { LabelBadge } from "./label-badge"

describe("LabelBadge", () => {
  it("renders the name with the color's classes and no remove button by default", () => {
    render(<LabelBadge name="bug" color="RED" />)

    expect(screen.getByText("bug").parentElement).toHaveClass("bg-red-100")
    expect(screen.queryByRole("button")).not.toBeInTheDocument()
  })

  it("calls onRemove from its × button", async () => {
    const user = userEvent.setup()
    const onRemove = vi.fn()
    render(<LabelBadge name="bug" color="RED" size="sm" onRemove={onRemove} />)

    await user.click(screen.getByRole("button", { name: "Remove label bug" }))
    expect(onRemove).toHaveBeenCalledTimes(1)
  })
})
