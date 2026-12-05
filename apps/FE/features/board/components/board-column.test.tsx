import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("@dnd-kit/core", () => ({
  useDroppable: vi.fn(),
}))

vi.mock("@dnd-kit/sortable", () => ({
  SortableContext: ({
    children,
    items,
  }: {
    children: React.ReactNode
    items: string[]
  }) => (
    <div data-testid="sortable-context" data-items={items.join(",")}>
      {children}
    </div>
  ),
  verticalListSortingStrategy: vi.fn(),
  useSortable: vi.fn(() => ({
    attributes: {},
    listeners: {},
    setNodeRef: vi.fn(),
    transform: null,
    transition: undefined,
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
    position: "i0",
    labels: [],
    createdAt: "2026-11-29T12:00:00.000Z",
    updatedAt: "2026-11-29T12:00:00.000Z",
  },
  {
    id: "t-2",
    title: "Second task",
    description: null,
    status: "TODO",
    position: "i1",
    labels: [],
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

  it("renders heading, count badge, sortable context, and all tickets", async () => {
    const user = userEvent.setup()
    const onAddTicket = vi.fn()
    const onSelectTicket = vi.fn()

    render(
      <BoardColumn
        status="TODO"
        label="Todo"
        accentClassName="bg-muted-foreground/60"
        tickets={tickets}
        onAddTicket={onAddTicket}
        onSelectTicket={onSelectTicket}
      />
    )

    expect(useDroppableMock).toHaveBeenCalledWith({ id: "TODO" })
    expect(screen.getByRole("region", { name: "Todo" })).toBeInTheDocument()
    expect(screen.getByTestId("sortable-context")).toHaveAttribute(
      "data-items",
      "t-1,t-2"
    )
    expect(screen.getByLabelText("2 tickets")).toHaveTextContent("2")
    expect(screen.getByText("First task")).toBeInTheDocument()
    expect(screen.getByText("Second task")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Add ticket to Todo" }))
    expect(onAddTicket).toHaveBeenCalledWith("TODO")

    await user.click(screen.getByRole("button", { name: /^First task/ }))
    expect(onSelectTicket).toHaveBeenCalledWith("t-1")
  })

  it("renders an actionable empty column state when there are no tickets", async () => {
    const user = userEvent.setup()
    const onAddTicket = vi.fn()

    render(
      <BoardColumn
        status="DONE"
        label="Done"
        accentClassName="bg-success"
        tickets={[]}
        onAddTicket={onAddTicket}
        onSelectTicket={vi.fn()}
      />
    )

    expect(screen.getByLabelText("0 tickets")).toHaveTextContent("0")
    expect(screen.getByText("No tickets in Done")).toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "Add ticket" }))
    expect(onAddTicket).toHaveBeenCalledWith("DONE")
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
        onAddTicket={vi.fn()}
        onSelectTicket={vi.fn()}
      />
    )

    expect(screen.getByRole("region", { name: "In progress" })).toHaveAttribute(
      "data-over",
      "true"
    )
  })
})
