import { render, screen } from "@testing-library/react"
import { describe, expect, it } from "vitest"

import type { Ticket } from "@/src/lib/api/generated/model"

import { BoardColumn } from "./board-column"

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
  it("renders heading, count badge, and all tickets", () => {
    render(
      <BoardColumn
        status="TODO"
        label="Todo"
        accentClassName="bg-muted-foreground/60"
        tickets={tickets}
      />
    )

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
        accentClassName="bg-emerald-600"
        tickets={[]}
      />
    )

    expect(screen.getByLabelText("0 tickets")).toHaveTextContent("0")
    expect(screen.getByText("No tickets in Done")).toBeInTheDocument()
  })
})
