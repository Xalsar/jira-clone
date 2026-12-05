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

vi.mock("./hooks/use-label-filter", () => ({
  useLabelFilter: vi.fn(),
}))

import { useCreateTicketStore } from "@/features/create-ticket/store/create-ticket-store"
import { useEditTicketStore } from "@/features/ticket-detail/store/edit-ticket-store"
import { useGetTickets } from "@/src/lib/api/generated/client"

import { Board } from "./board"
import { useBoardDnd } from "./hooks/use-board-dnd"
import { useLabelFilter } from "./hooks/use-label-filter"

const useGetTicketsMock = vi.mocked(useGetTickets)
const useBoardDndMock = vi.mocked(useBoardDnd)
const useLabelFilterMock = vi.mocked(useLabelFilter)
const setSelectedLabelIds = vi.fn()
const clearLabelFilter = vi.fn()

function mockLabelFilter(
  overrides: Partial<ReturnType<typeof useLabelFilter>> = {}
) {
  useLabelFilterMock.mockReturnValue({
    labels: [],
    selectedIds: [],
    setSelectedIds: setSelectedLabelIds,
    clear: clearLabelFilter,
    ...overrides,
  })
}

const sampleTickets = [
  {
    id: "seed-1",
    title: "Seeded ticket",
    description: "From API",
    status: "TODO" as const,
    position: "i0",
    labels: [],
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

  beforeEach(() => {
    vi.clearAllMocks()
    latestDndProps = {}
    useCreateTicketStore.setState({
      isOpen: false,
      defaultStatus: "TODO",
    })
    useEditTicketStore.setState({
      selectedTicketId: null,
    })
    mockLabelFilter()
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

  it("opens create and detail stores from column and card interactions", async () => {
    const user = userEvent.setup()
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
    expect(useCreateTicketStore.getState()).toMatchObject({
      isOpen: true,
      defaultStatus: "IN_PROGRESS",
    })

    await user.click(screen.getByRole("button", { name: /^Seeded ticket/ }))
    expect(useEditTicketStore.getState().selectedTicketId).toBe("seed-1")
  })

  it("filters the columns by the chosen labels and hides the filter while loading", async () => {
    const user = userEvent.setup()
    const bug = { id: "l-bug", name: "bug", color: "RED" as const }
    const docs = { id: "l-docs", name: "docs", color: "GRAY" as const }
    useBoardDndMock.mockReturnValue({
      sensors,
      activeTicket: null,
      displayTickets: [
        { ...sampleTickets[0]!, labels: [bug] },
        {
          ...sampleTickets[0]!,
          id: "seed-2",
          title: "Docs ticket",
          position: "i1",
          labels: [docs],
        },
      ],
      handleDragStart,
      handleDragOver,
      handleDragCancel,
      handleDragEnd,
    })
    mockLabelFilter({
      labels: [
        { ...bug, ticketCount: 1 },
        { ...docs, ticketCount: 1 },
      ],
      selectedIds: ["l-bug"],
    })
    useGetTicketsMock.mockReturnValue({
      data: sampleTickets,
      error: undefined,
      isLoading: false,
      mutate: vi.fn(),
    } as unknown as ReturnType<typeof useGetTickets>)

    const { rerender } = render(<Board />)

    expect(screen.getByText("Seeded ticket")).toBeInTheDocument()
    expect(screen.queryByText("Docs ticket")).not.toBeInTheDocument()

    await user.click(screen.getByRole("button", { name: "docs" }))
    expect(setSelectedLabelIds).toHaveBeenCalledWith(["l-bug", "l-docs"])
    await user.click(screen.getByRole("button", { name: "Clear" }))
    expect(clearLabelFilter).toHaveBeenCalledTimes(1)

    useGetTicketsMock.mockReturnValue({
      data: undefined,
      error: undefined,
      isLoading: true,
      mutate: vi.fn(),
    } as unknown as ReturnType<typeof useGetTickets>)
    rerender(<Board />)
    expect(screen.queryByText("Filter by label")).not.toBeInTheDocument()
  })
})
