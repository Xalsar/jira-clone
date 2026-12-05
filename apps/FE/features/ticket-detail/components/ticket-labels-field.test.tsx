import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeAll, describe, expect, it, vi } from "vitest"

import type { TicketLabelsState } from "../hooks/use-ticket-labels"
import { TicketLabelsField } from "./ticket-labels-field"

const bug = { id: "l-bug", name: "bug", color: "RED" as const }
const docs = { id: "l-docs", name: "docs", color: "GRAY" as const }

function makeState(
  overrides: Partial<TicketLabelsState> = {}
): TicketLabelsState {
  return {
    labels: [
      { ...bug, ticketCount: 1 },
      { ...docs, ticketCount: 0 },
    ],
    isLoading: false,
    selectedIds: ["l-bug"],
    isPickerOpen: false,
    query: "",
    canCreate: false,
    isCreating: false,
    changePickerOpen: vi.fn(),
    changeQuery: vi.fn(),
    toggleLabel: vi.fn(),
    createAndAdd: vi.fn(async () => {}),
    manageLabels: vi.fn(),
    ...overrides,
  }
}

// cmdk measures its list and scrolls the active item into view; jsdom has neither.
beforeAll(() => {
  globalThis.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  }
  Element.prototype.scrollIntoView ??= vi.fn()
})

describe("TicketLabelsField", () => {
  it("shows the ticket's labels, removes one, and opens the picker", async () => {
    const user = userEvent.setup()
    const state = makeState()
    render(<TicketLabelsField value={[bug]} state={state} disabled={false} />)

    await user.click(screen.getByRole("button", { name: "Remove label bug" }))
    expect(state.toggleLabel).toHaveBeenCalledWith("l-bug")

    await user.click(screen.getByRole("button", { name: "Add label" }))
    expect(state.changePickerOpen).toHaveBeenCalledWith(true, expect.anything())
  })

  it("lists every label in the open picker and toggles the chosen one", async () => {
    const user = userEvent.setup()
    const state = makeState({ isPickerOpen: true })
    render(<TicketLabelsField value={[bug]} state={state} disabled={false} />)

    const bugOption = await screen.findByRole("option", { name: /bug/ })
    expect(bugOption).toHaveAttribute("data-checked", "true")
    expect(bugOption).toHaveTextContent("(added)")

    await user.click(screen.getByRole("option", { name: /docs/ }))
    expect(state.toggleLabel).toHaveBeenCalledWith("l-docs")

    await user.click(screen.getByRole("option", { name: /Manage labels/ }))
    expect(state.manageLabels).toHaveBeenCalledTimes(1)
  })

  it("reports search text and offers to create a new label", async () => {
    const user = userEvent.setup()
    const state = makeState({
      isPickerOpen: true,
      query: "feature",
      canCreate: true,
    })
    render(<TicketLabelsField value={[]} state={state} disabled={false} />)

    await user.type(
      await screen.findByRole("combobox", { name: "Search or create a label" }),
      "s"
    )
    expect(state.changeQuery).toHaveBeenCalledWith("features")

    await user.click(screen.getByRole("option", { name: /Create “feature”/ }))
    expect(state.createAndAdd).toHaveBeenCalledTimes(1)
  })

  it("shows the creating, loading and empty states", async () => {
    const state = makeState({
      isPickerOpen: true,
      labels: [],
      isLoading: true,
      query: "zzz",
      canCreate: true,
      isCreating: true,
    })
    const { rerender } = render(
      <TicketLabelsField value={[]} state={state} disabled />
    )

    expect(
      await screen.findByRole("option", { name: /Create “zzz”/ })
    ).toHaveAttribute("aria-disabled", "true")
    expect(screen.getByRole("button", { name: "Add label" })).toBeDisabled()

    rerender(
      <TicketLabelsField
        value={[]}
        state={makeState({ isPickerOpen: true, labels: [], query: "zzz" })}
        disabled={false}
      />
    )
    expect(await screen.findByText("No labels found.")).toBeInTheDocument()
  })
})
