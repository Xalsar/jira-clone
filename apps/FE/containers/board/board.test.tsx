import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("@/src/lib/api/generated/client", () => ({
  useGetTickets: vi.fn(),
}))

import { useGetTickets } from "@/src/lib/api/generated/client"

import { Board } from "./board"

const useGetTicketsMock = vi.mocked(useGetTickets)

describe("Board", () => {
  beforeEach(() => {
    vi.clearAllMocks()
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

  it("renders fetched tickets across the board columns", () => {
    useGetTicketsMock.mockReturnValue({
      data: [
        {
          id: "seed-1",
          title: "Seeded ticket",
          description: "From API",
          status: "TODO",
          createdAt: "2026-11-29T12:00:00.000Z",
          updatedAt: "2026-11-29T12:00:00.000Z",
        },
      ],
      error: undefined,
      isLoading: false,
      mutate: vi.fn(),
    } as unknown as ReturnType<typeof useGetTickets>)

    render(<Board />)

    expect(screen.getByText("Seeded ticket")).toBeInTheDocument()
    expect(screen.getByText("No tickets in In progress")).toBeInTheDocument()
    expect(screen.getByText("No tickets in Done")).toBeInTheDocument()
  })
})
