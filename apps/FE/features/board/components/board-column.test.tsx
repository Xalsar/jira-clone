import { render, screen } from "@testing-library/react"
import { beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("@dnd-kit/core", () => ({
  useDroppable: vi.fn(),
  useDraggable: vi.fn(() => ({
    attributes: {},
    listeners: {},
    setNodeRef: vi.fn(),
    isDragging: false,
  })),
}))

import { useDroppable } from "@dnd-kit/core"

import type { Ticket } from "@/src/lib/api/generated/model"

import { BoardColumn } from "./board-column"

const useDroppableMock = vi.mocked(useDroppable)

const tickets: Ticket[] = [
  {
    id: "t-1",
    title: "First task",
    description: "Task details",
    status: "TODO",
    createdAt: "2026-11-29T12:00:00.000Z",
    updatedAt: "2026-11-29T12:00:00.000Z",
  },
  {
    id: "t-2",
    title: "Second task",
    description: null,
    status: "TODO",
    createdAt: "2026-11-29T12:01:00.000Z",
    updatedAt: "2026-11-29T12:01:00.000Z",
  },
]

describe("BoardColumn", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    useDroppableMock.mockReturnValue({
      isOver: false,
      setNodeRef: vi.fn(),
    } as unknown as ReturnType<typeof useDroppable>)
  })

  it("renders heading, count badge, and all tickets", () => {
    render(
      <BoardColumn
        status="TODO"
        label="Todo"
        accentClassName="bg-muted-foreground/60"
        tickets={tickets}
      />
    )

    expect(useDroppableMock).toHaveBeenCalledWith({ id: "TODO" })
    expect(screen.getByRole("region", { name: "Todo" })).toBeInTheDocument()
    expect(screen.getByLabelText("2 tickets")).toHaveTextContent("2")
    expect(screen.getByText("First task")).toBeInTheDocument()
    expect(screen.getByText("Second task")).toBeInTheDocument()
  })

  it("renders an empty column state when there are no tickets", () => {
    render(
      <BoardColumn
        status="DONE"
        label="Done"
        accentClassName="bg-success"
        tickets={[]}
      />
    )

    expect(screen.getByLabelText("0 tickets")).toHaveTextContent("0")
    expect(screen.getByText("No tickets in Done")).toBeInTheDocument()
  })

  it("marks the column when a dragged card hovers over it", () => {
    useDroppableMock.mockReturnValue({
      isOver: true,
      setNodeRef: vi.fn(),
    } as unknown as ReturnType<typeof useDroppable>)

    render(
      <BoardColumn
        status="IN_PROGRESS"
        label="In progress"
        accentClassName="bg-info"
        tickets={[]}
      />
    )

    expect(screen.getByRole("region", { name: "In progress" })).toHaveAttribute(
      "data-over",
      "true"
    )
  })
})
