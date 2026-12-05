import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("@dnd-kit/sortable", () => ({
  useSortable: vi.fn(),
}))

import { useSortable } from "@dnd-kit/sortable"

import type { Ticket } from "@/src/lib/api/generated/model"

import { DraggableTicketCard } from "./draggable-ticket-card"

const useSortableMock = vi.mocked(useSortable)

const ticket: Ticket = {
  id: "t-1",
  title: "Draggable ticket",
  description: "Move across columns",
  status: "TODO",
  position: "i0",
  labels: [],
  createdAt: "2026-11-29T12:00:00.000Z",
  updatedAt: "2026-11-29T12:00:00.000Z",
}

describe("DraggableTicketCard", () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it("registers the ticket with useSortable, renders content, and selects on click", async () => {
    const user = userEvent.setup()
    const onSelectTicket = vi.fn()
    useSortableMock.mockReturnValue({
      attributes: { role: "button", tabIndex: 0 },
      listeners: {},
      setNodeRef: vi.fn(),
      transform: null,
      transition: undefined,
      isDragging: false,
    } as unknown as ReturnType<typeof useSortable>)

    render(
      <DraggableTicketCard ticket={ticket} onSelectTicket={onSelectTicket} />
    )

    expect(useSortableMock).toHaveBeenCalledWith({
      id: "t-1",
      data: { ticket },
    })
    expect(screen.getByText("Draggable ticket")).toBeInTheDocument()
    expect(screen.getByText("Move across columns")).toBeInTheDocument()
    expect(
      screen.getByRole("button", { name: "Drag Draggable ticket" })
    ).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: /^Draggable ticket/ }))
    expect(onSelectTicket).toHaveBeenCalledWith("t-1")
  })

  it("applies sortable transform, transition, and suppresses click while dragging", async () => {
    const user = userEvent.setup()
    const onSelectTicket = vi.fn()
    useSortableMock.mockReturnValue({
      attributes: { role: "button", tabIndex: 0 },
      listeners: {},
      setNodeRef: vi.fn(),
      transform: { x: 0, y: 24, scaleX: 1, scaleY: 1 },
      transition: "transform 200ms ease",
      isDragging: true,
    } as unknown as ReturnType<typeof useSortable>)

    const { container } = render(
      <DraggableTicketCard ticket={ticket} onSelectTicket={onSelectTicket} />
    )

    expect(container.firstChild).toHaveStyle({
      transform: "translate3d(0px, 24px, 0)",
      transition: "transform 200ms ease",
    })
    expect(container.querySelector("[data-slot='card']")).toHaveClass(
      "opacity-40"
    )

    await user.click(screen.getByRole("button", { name: /^Draggable ticket/ }))
    expect(onSelectTicket).not.toHaveBeenCalled()
  })
})
