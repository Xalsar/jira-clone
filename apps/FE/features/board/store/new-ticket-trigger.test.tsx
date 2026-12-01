import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("@/src/lib/auth-client", () => ({
  authClient: {
    useSession: vi.fn(),
  },
}))

import { authClient } from "@/src/lib/auth-client"

import { useCreateTicketStore } from "./create-ticket-store"
import { NewTicketTrigger } from "./new-ticket-trigger"

const useSessionMock = vi.mocked(authClient.useSession)

describe("NewTicketTrigger", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    useCreateTicketStore.setState({
      isOpen: false,
      defaultStatus: "TODO",
      openCount: 0,
    })
  })

  it("renders nothing when signed out", () => {
    useSessionMock.mockReturnValue({
      data: null,
      isPending: false,
    } as unknown as ReturnType<typeof authClient.useSession>)

    const { container } = render(<NewTicketTrigger />)

    expect(container).toBeEmptyDOMElement()
  })

  it("opens the create ticket dialog defaulted to TODO when clicked", async () => {
    const user = userEvent.setup()
    useSessionMock.mockReturnValue({
      data: { session: { id: "s-1" }, user: { id: "u-1" } },
      isPending: false,
    } as unknown as ReturnType<typeof authClient.useSession>)

    render(<NewTicketTrigger />)

    await user.click(screen.getByRole("button", { name: "New ticket" }))

    expect(useCreateTicketStore.getState()).toMatchObject({
      isOpen: true,
      defaultStatus: "TODO",
      openCount: 1,
    })
  })
})
