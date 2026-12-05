import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"

import { LabelColorPicker } from "./label-color-picker"

describe("LabelColorPicker", () => {
  it("marks the current color and reports a new pick", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<LabelColorPicker value="RED" onChange={onChange} />)

    expect(screen.getByRole("button", { name: "Red" })).toHaveAttribute(
      "aria-pressed",
      "true"
    )
    await user.click(screen.getByRole("button", { name: "Teal" }))
    expect(onChange).toHaveBeenCalledWith("TEAL")
  })

  it("ignores clicking the current color, which would clear it", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(<LabelColorPicker value="RED" onChange={onChange} />)

    await user.click(screen.getByRole("button", { name: "Red" }))
    expect(onChange).not.toHaveBeenCalled()
  })
})
