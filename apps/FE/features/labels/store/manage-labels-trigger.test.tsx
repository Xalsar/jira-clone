import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("@/src/lib/auth-client", () => ({
  authClient: {
    useSession: vi.fn(),
  },
}))

import { authClient } from "@/src/lib/auth-client"

import { useManageLabelsStore } from "./manage-labels-store"
import { ManageLabelsTrigger } from "./manage-labels-trigger"

const useSessionMock = vi.mocked(authClient.useSession)

describe("ManageLabelsTrigger", () => {
  beforeEach(() => {
    vi.clearAllMocks()
    useManageLabelsStore.setState({ isOpen: false })
  })

  it("renders nothing when signed out", () => {
    useSessionMock.mockReturnValue({
      data: null,
    } as unknown as ReturnType<typeof authClient.useSession>)

    const { container } = render(<ManageLabelsTrigger />)

    expect(container).toBeEmptyDOMElement()
  })

  it("opens the Manage labels dialog", async () => {
    const user = userEvent.setup()
    useSessionMock.mockReturnValue({
      data: { session: { id: "s-1" } },
    } as unknown as ReturnType<typeof authClient.useSession>)

    render(<ManageLabelsTrigger />)
    await user.click(screen.getByRole("button", { name: "Labels" }))

    expect(useManageLabelsStore.getState().isOpen).toBe(true)
  })
})
