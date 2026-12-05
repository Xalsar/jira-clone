import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"

import type { Ticket } from "@/src/lib/api/generated/model"

import { TicketCard } from "./ticket-card"

const baseTicket: Ticket = {
  id: "t-1",
  title: "Implement board view",
  description: "Render three columns",
  status: "TODO",
  position: "i0",
  labels: [],
  createdAt: "2026-11-29T12:00:00.000Z",
  updatedAt: "2026-11-29T12:00:00.000Z",
}

describe("TicketCard", () => {
  it("renders ticket title and description when present", () => {
    render(<TicketCard ticket={baseTicket} />)

    expect(screen.getByText("Implement board view")).toBeInTheDocument()
    expect(screen.getByText("Render three columns")).toBeInTheDocument()
  })

  it("omits description body when description is null", () => {
    render(<TicketCard ticket={{ ...baseTicket, description: null }} />)

    expect(screen.getByText("Implement board view")).toBeInTheDocument()
    expect(screen.queryByText("Render three columns")).not.toBeInTheDocument()
  })

  it("applies dragging and overlay visual classes when active", () => {
    const { container, rerender } = render(
      <TicketCard ticket={baseTicket} isDragging />
    )

    expect(container.firstChild).toHaveClass("opacity-40")

    rerender(<TicketCard ticket={baseTicket} isOverlay />)
    expect(container.firstChild).toHaveClass("cursor-grabbing")
  })

  it("renders an interactive button and optional drag handle when onSelect is provided", async () => {
    const user = userEvent.setup()
    const onSelect = vi.fn()

    render(
      <TicketCard
        ticket={baseTicket}
        onSelect={onSelect}
        dragHandle={<button type="button">Handle</button>}
      />
    )

    await user.click(
      screen.getByRole("button", { name: /Implement board view/ })
    )
    expect(onSelect).toHaveBeenCalledTimes(1)
    expect(screen.getByRole("button", { name: "Handle" })).toBeInTheDocument()
  })

  it("lists the ticket's labels only when it has some", () => {
    const { rerender } = render(<TicketCard ticket={baseTicket} />)
    expect(screen.queryByRole("list", { name: "Labels" })).toBeNull()

    rerender(
      <TicketCard
        ticket={{
          ...baseTicket,
          labels: [{ id: "l-bug", name: "bug", color: "RED" }],
        }}
      />
    )
    expect(screen.getByRole("list", { name: "Labels" })).toHaveTextContent(
      "bug"
    )
  })
})
