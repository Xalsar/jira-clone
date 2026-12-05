import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"

import type { Ticket } from "@/src/lib/api/generated/model"

import { BoardContent } from "./board-content"

const sampleTickets: Ticket[] = [
  {
    id: "t-1b",
    title: "Second todo ticket",
    description: null,
    status: "TODO",
    position: "i1",
    labels: [],
    createdAt: "2026-11-29T12:00:00.000Z",
    updatedAt: "2026-11-29T12:00:00.000Z",
  },
  {
    id: "t-1a",
    title: "Todo ticket",
    description: "Waiting to start",
    status: "TODO",
    position: "i0",
    labels: [],
    createdAt: "2026-11-29T12:05:00.000Z",
    updatedAt: "2026-11-29T12:05:00.000Z",
  },
  {
    id: "t-2",
    title: "Working ticket",
    description: null,
    status: "IN_PROGRESS",
    position: "i0",
    labels: [],
    createdAt: "2026-11-29T12:01:00.000Z",
    updatedAt: "2026-11-29T12:01:00.000Z",
  },
  {
    id: "t-3",
    title: "Completed ticket",
    description: "Merged and verified",
    status: "DONE",
    position: "i0",
    labels: [],
    createdAt: "2026-11-29T12:02:00.000Z",
    updatedAt: "2026-11-29T12:02:00.000Z",
  },
]

describe("BoardContent", () => {
  it("renders loading skeletons when loading", () => {
    render(
      <BoardContent
        isLoading
        isError={false}
        tickets={[]}
        onRetry={vi.fn()}
        onAddTicket={vi.fn()}
        onSelectTicket={vi.fn()}
      />
    )

    expect(screen.getByLabelText("Loading board")).toBeInTheDocument()
  })

  it("renders error alert and calls onRetry when Retry is clicked", async () => {
    const user = userEvent.setup()
    const onRetry = vi.fn()

    render(
      <BoardContent
        isLoading={false}
        isError
        tickets={[]}
        onRetry={onRetry}
        onAddTicket={vi.fn()}
        onSelectTicket={vi.fn()}
      />
    )

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Could not load tickets"
    )
    await user.click(screen.getByRole("button", { name: "Retry" }))
    expect(onRetry).toHaveBeenCalledTimes(1)
  })

  it("groups and sorts tickets by position across Todo, In progress, and Done columns", async () => {
    const user = userEvent.setup()
    const onAddTicket = vi.fn()
    const onSelectTicket = vi.fn()

    render(
      <BoardContent
        isLoading={false}
        isError={false}
        tickets={sampleTickets}
        onRetry={vi.fn()}
        onAddTicket={onAddTicket}
        onSelectTicket={onSelectTicket}
      />
    )

    const todoColumn = screen.getByRole("region", { name: "Todo" })
    const inProgressColumn = screen.getByRole("region", { name: "In progress" })
    const doneColumn = screen.getByRole("region", { name: "Done" })

    const todoItems = within(todoColumn).getAllByRole("listitem")
    expect(todoItems[0]).toHaveTextContent("Todo ticket")
    expect(todoItems[1]).toHaveTextContent("Second todo ticket")
    expect(
      within(inProgressColumn).getByText("Working ticket")
    ).toBeInTheDocument()
    expect(within(doneColumn).getByText("Completed ticket")).toBeInTheDocument()

    await user.click(
      within(inProgressColumn).getByRole("button", {
        name: "Add ticket to In progress",
      })
    )
    expect(onAddTicket).toHaveBeenCalledWith("IN_PROGRESS")

    await user.click(
      within(doneColumn).getByRole("button", { name: /^Completed ticket/ })
    )
    expect(onSelectTicket).toHaveBeenCalledWith("t-3")
  })
})
