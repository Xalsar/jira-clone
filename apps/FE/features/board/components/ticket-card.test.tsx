import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import type { Ticket } from "@/src/lib/api/generated/model"

import { TicketCard } from "./ticket-card"

const baseTicket: Ticket = {
  id: "t-1",
  title: "Implement board view",
  description: "Render three columns",
  status: "TODO",
  position: "i0",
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
})
