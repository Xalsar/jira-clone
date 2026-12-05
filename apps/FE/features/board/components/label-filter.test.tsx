import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"

import { LabelFilter } from "./label-filter"

const bug = { id: "l-bug", name: "bug", color: "RED" as const }
const docs = { id: "l-docs", name: "docs", color: "GRAY" as const }

describe("LabelFilter", () => {
  it("renders nothing when there are no labels", () => {
    const { container } = render(
      <LabelFilter
        labels={[]}
        selectedIds={[]}
        onChange={vi.fn()}
        onClear={vi.fn()}
      />
    )
    expect(container).toBeEmptyDOMElement()
  })

  it("toggles labels and hides Clear until one is chosen", async () => {
    const user = userEvent.setup()
    const onChange = vi.fn()
    render(
      <LabelFilter
        labels={[bug, docs]}
        selectedIds={[]}
        onChange={onChange}
        onClear={vi.fn()}
      />
    )

    expect(screen.queryByRole("button", { name: "Clear" })).toBeNull()
    await user.click(screen.getByRole("button", { name: "bug" }))
    expect(onChange).toHaveBeenCalledWith(["l-bug"])
  })
})
