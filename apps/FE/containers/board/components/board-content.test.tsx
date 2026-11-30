import { render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"

import type { Ticket } from "@/src/lib/api/generated/model"

import { BoardContent } from "./board-content"

const sampleTickets: Ticket[] = [
  {
    id: "t-1",
    title: "Todo ticket",
    description: "Waiting to start",
    status: "TODO",
    createdAt: "2026-11-29T12:00:00.000Z",
    updatedAt: "2026-11-29T12:00:00.000Z",
  },
  {
    id: "t-2",
    title: "Working ticket",
    description: null,
    status: "IN_PROGRESS",
    createdAt: "2026-11-29T12:01:00.000Z",
    updatedAt: "2026-11-29T12:01:00.000Z",
  },
  {
    id: "t-3",
    title: "Completed ticket",
    description: "Merged and verified",
    status: "DONE",
    createdAt: "2026-11-29T12:02:00.000Z",
    updatedAt: "2026-11-29T12:02:00.000Z",
  },
]

describe("BoardContent", () => {
  it("renders loading skeletons when loading", () => {
    render(
      <BoardContent isLoading isError={false} tickets={[]} onRetry={vi.fn()} />
    )

    expect(screen.getByLabelText("Loading board")).toBeInTheDocument()
  })

  it("renders error alert and calls onRetry when Retry is clicked", async () => {
    const user = userEvent.setup()
    const onRetry = vi.fn()

    render(
      <BoardContent isLoading={false} isError tickets={[]} onRetry={onRetry} />
    )

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Could not load tickets"
    )
    await user.click(screen.getByRole("button", { name: "Retry" }))
    expect(onRetry).toHaveBeenCalledTimes(1)
  })

  it("groups tickets into Todo, In progress, and Done columns", () => {
    render(
      <BoardContent
        isLoading={false}
        isError={false}
        tickets={sampleTickets}
        onRetry={vi.fn()}
      />
    )

    const todoColumn = screen.getByRole("region", { name: "Todo" })
    const inProgressColumn = screen.getByRole("region", { name: "In progress" })
    const doneColumn = screen.getByRole("region", { name: "Done" })

    expect(within(todoColumn).getByText("Todo ticket")).toBeInTheDocument()
    expect(
      within(inProgressColumn).getByText("Working ticket")
    ).toBeInTheDocument()
    expect(within(doneColumn).getByText("Completed ticket")).toBeInTheDocument()
  })
})
