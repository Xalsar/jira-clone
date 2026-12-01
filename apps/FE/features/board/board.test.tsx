import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"
import type { DragEndEvent, DragOverEvent, DragStartEvent } from "@dnd-kit/core"

let latestDndProps: {
  id?: string
  sensors?: unknown
  onDragStart?: (event: DragStartEvent) => void
  onDragOver?: (event: DragOverEvent) => void
  onDragCancel?: () => void
  onDragEnd?: (event: DragEndEvent) => void
} = {}

vi.mock("@dnd-kit/core", () => ({
  closestCorners: vi.fn(),
  useDroppable: vi.fn(() => ({ isOver: false, setNodeRef: vi.fn() })),
  DndContext: ({
    children,
    id,
    sensors,
    onDragStart,
    onDragOver,
    onDragCancel,
    onDragEnd,
  }: {
    children: React.ReactNode
    id?: string
    sensors?: unknown
    onDragStart?: (event: DragStartEvent) => void
    onDragOver?: (event: DragOverEvent) => void
    onDragCancel?: () => void
    onDragEnd?: (event: DragEndEvent) => void
  }) => {
    latestDndProps = {
      id,
      sensors,
      onDragStart,
      onDragOver,
      onDragCancel,
      onDragEnd,
    }
    return <div data-testid="dnd-context">{children}</div>
  },
  DragOverlay: ({ children }: { children?: React.ReactNode }) => (
    <div data-testid="drag-overlay">{children}</div>
  ),
}))

vi.mock("@dnd-kit/sortable", () => ({
  SortableContext: ({ children }: { children: React.ReactNode }) => (
    <>{children}</>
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

vi.mock("@/src/lib/api/generated/client", () => ({
  useGetTickets: vi.fn(),
}))

vi.mock("./hooks/use-board-dnd", () => ({
  useBoardDnd: vi.fn(),
}))

vi.mock("./hooks/use-create-ticket", () => ({
  useCreateTicket: vi.fn(),
}))

import { useGetTickets } from "@/src/lib/api/generated/client"

import { Board } from "./board"
import { useBoardDnd } from "./hooks/use-board-dnd"
import { useCreateTicket } from "./hooks/use-create-ticket"
import { useCreateTicketStore } from "./store/create-ticket-store"

const useGetTicketsMock = vi.mocked(useGetTickets)
const useBoardDndMock = vi.mocked(useBoardDnd)
const useCreateTicketMock = vi.mocked(useCreateTicket)

const sampleTickets = [
  {
    id: "seed-1",
    title: "Seeded ticket",
    description: "From API",
    status: "TODO" as const,
    position: "i0",
    createdAt: "2026-11-29T12:00:00.000Z",
    updatedAt: "2026-11-29T12:00:00.000Z",
  },
]

describe("Board", () => {
  const sensors = [] as ReturnType<typeof useBoardDnd>["sensors"]
  const handleDragStart = vi.fn()
  const handleDragOver = vi.fn()
  const handleDragCancel = vi.fn()
  const handleDragEnd = vi.fn()
  const createTicketMock = vi.fn()
  const clearSubmitErrorMock = vi.fn()

  beforeEach(() => {
    vi.clearAllMocks()
    latestDndProps = {}
    useCreateTicketStore.setState({
      isOpen: false,
      defaultStatus: "TODO",
      openCount: 0,
    })
    useCreateTicketMock.mockReturnValue({
      createTicket: createTicketMock,
      isSubmitting: false,
      submitError: null,
      clearSubmitError: clearSubmitErrorMock,
    })
    useBoardDndMock.mockReturnValue({
      sensors,
      activeTicket: null,
      displayTickets: sampleTickets,
      handleDragStart,
      handleDragOver,
      handleDragCancel,
      handleDragEnd,
    })
  })

  it("renders loading state while fetching tickets", () => {
    useGetTicketsMock.mockReturnValue({
      data: undefined,
      error: undefined,
      isLoading: true,
      mutate: vi.fn(),
    } as unknown as ReturnType<typeof useGetTickets>)

    render(<Board />)

    expect(screen.getByLabelText("Loading board")).toBeInTheDocument()
  })

  it("renders error state and triggers mutate on retry", async () => {
    const user = userEvent.setup()
    const mutate = vi.fn()

    useGetTicketsMock.mockReturnValue({
      data: undefined,
      error: new Error("Network failure"),
      isLoading: false,
      mutate,
    } as unknown as ReturnType<typeof useGetTickets>)

    render(<Board />)

    await user.click(screen.getByRole("button", { name: "Retry" }))
    expect(mutate).toHaveBeenCalledTimes(1)
  })

  it("renders fetched tickets across the board columns and wires DndContext props", () => {
    useGetTicketsMock.mockReturnValue({
      data: sampleTickets,
      error: undefined,
      isLoading: false,
      mutate: vi.fn(),
    } as unknown as ReturnType<typeof useGetTickets>)

    render(<Board />)

    expect(screen.getByText("Seeded ticket")).toBeInTheDocument()
    expect(screen.getByText("No tickets in In progress")).toBeInTheDocument()
    expect(screen.getByText("No tickets in Done")).toBeInTheDocument()
    expect(screen.getByTestId("drag-overlay")).toBeEmptyDOMElement()
    expect(latestDndProps).toEqual({
      id: "sprint-board-dnd",
      sensors,
      onDragStart: handleDragStart,
      onDragOver: handleDragOver,
      onDragCancel: handleDragCancel,
      onDragEnd: handleDragEnd,
    })
  })

  it("renders the active ticket in DragOverlay while dragging", () => {
    useGetTicketsMock.mockReturnValue({
      data: sampleTickets,
      error: undefined,
      isLoading: false,
      mutate: vi.fn(),
    } as unknown as ReturnType<typeof useGetTickets>)
    useBoardDndMock.mockReturnValue({
      sensors,
      activeTicket: sampleTickets[0],
      displayTickets: sampleTickets,
      handleDragStart,
      handleDragOver,
      handleDragCancel,
      handleDragEnd,
    })

    render(<Board />)

    expect(screen.getByTestId("drag-overlay")).toHaveTextContent(
      "Seeded ticket"
    )
  })

  it("opens the create dialog from a column button, submits, and closes on success", async () => {
    const user = userEvent.setup()
    createTicketMock.mockResolvedValue({
      ...sampleTickets[0],
      id: "new-1",
      title: "Created from column",
      status: "IN_PROGRESS",
    })
    useGetTicketsMock.mockReturnValue({
      data: sampleTickets,
      error: undefined,
      isLoading: false,
      mutate: vi.fn(),
    } as unknown as ReturnType<typeof useGetTickets>)

    render(<Board />)

    await user.click(
      screen.getByRole("button", { name: "Add ticket to In progress" })
    )
    expect(screen.getByRole("dialog", { name: "New ticket" })).toBeVisible()

    await user.type(screen.getByLabelText("Title"), "Created from column")
    await user.click(screen.getByRole("button", { name: "Create ticket" }))

    expect(createTicketMock).toHaveBeenCalledWith({
      title: "Created from column",
      description: null,
      status: "IN_PROGRESS",
    })
    expect(
      screen.queryByRole("dialog", { name: "New ticket" })
    ).not.toBeInTheDocument()
  })

  it("keeps the dialog open when creation fails and supports shortcut + cancel dismissal", async () => {
    const user = userEvent.setup()
    createTicketMock.mockResolvedValue(null)
    useGetTicketsMock.mockReturnValue({
      data: sampleTickets,
      error: undefined,
      isLoading: false,
      mutate: vi.fn(),
    } as unknown as ReturnType<typeof useGetTickets>)

    render(<Board />)

    await user.keyboard("c")
    expect(screen.getByRole("dialog", { name: "New ticket" })).toBeVisible()

    await user.type(screen.getByLabelText("Title"), "Retry me")
    await user.click(screen.getByRole("button", { name: "Create ticket" }))

    expect(screen.getByRole("dialog", { name: "New ticket" })).toBeVisible()

    await user.click(screen.getByRole("button", { name: "Cancel" }))
    expect(
      screen.queryByRole("dialog", { name: "New ticket" })
    ).not.toBeInTheDocument()
    expect(clearSubmitErrorMock).toHaveBeenCalled()
  })
})
