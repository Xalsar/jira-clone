import { render, screen } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("@dnd-kit/core", () => ({
  useDraggable: vi.fn(),
}))

import { useDraggable } from "@dnd-kit/core"

import type { Ticket } from "@/src/lib/api/generated/model"

import { DraggableTicketCard } from "./draggable-ticket-card"

const useDraggableMock = vi.mocked(useDraggable)

const ticket: Ticket = {
  id: "t-1",
  title: "Draggable ticket",
  description: "Move across columns",
  status: "TODO",
  createdAt: "2026-11-29T12:00:00.000Z",
  updatedAt: "2026-11-29T12:00:00.000Z",
}

describe("DraggableTicketCard", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("registers the ticket with useDraggable and renders its content", () => {
    useDraggableMock.mockReturnValue({
      attributes: { role: "button", tabIndex: 0 },
      listeners: {},
      setNodeRef: vi.fn(),
      isDragging: false,
    } as unknown as ReturnType<typeof useDraggable>)

    render(<DraggableTicketCard ticket={ticket} />)

    expect(useDraggableMock).toHaveBeenCalledWith({
      id: "t-1",
      data: { ticket },
    })
    expect(screen.getByText("Draggable ticket")).toBeInTheDocument()
    expect(screen.getByText("Move across columns")).toBeInTheDocument()
  })

  it("passes dragging state down to TicketCard", () => {
    useDraggableMock.mockReturnValue({
      attributes: { role: "button", tabIndex: 0 },
      listeners: {},
      setNodeRef: vi.fn(),
      isDragging: true,
    } as unknown as ReturnType<typeof useDraggable>)

    const { container } = render(<DraggableTicketCard ticket={ticket} />)

    expect(container.querySelector("[data-slot='card']")).toHaveClass(
      "opacity-40"
    )
  })
})
