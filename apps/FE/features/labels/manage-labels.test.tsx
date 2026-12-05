import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

vi.mock("@/src/lib/api/generated/client", () => ({
  useGetLabels: vi.fn(),
}))

vi.mock("./hooks/use-manage-labels-session", () => ({
  useManageLabelsSession: vi.fn(),
}))

import { useGetLabels } from "@/src/lib/api/generated/client"

import { makeSession } from "./components/session-fixture"
import { bugLabel } from "./hooks/test-utils"
import { useManageLabelsSession } from "./hooks/use-manage-labels-session"
import { ManageLabels } from "./manage-labels"
import { useManageLabelsStore } from "./store/manage-labels-store"

describe("ManageLabels", () => {
  const mutate = vi.fn()
  const session = makeSession()

  beforeEach(() => {
    vi.clearAllMocks()
    vi.mocked(useManageLabelsSession).mockReturnValue(session)
  })

  it("stays closed until the store opens it", () => {
    useManageLabelsStore.setState({ isOpen: false })
    vi.mocked(useGetLabels).mockReturnValue({
      data: undefined,
      isLoading: true,
      error: undefined,
      mutate,
    } as unknown as ReturnType<typeof useGetLabels>)

    render(<ManageLabels />)

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument()
  })

  it("lists labels, retries on error, and resets the session on close", async () => {
    const user = userEvent.setup()
    useManageLabelsStore.setState({ isOpen: true })
    vi.mocked(useGetLabels).mockReturnValue({
      data: [bugLabel],
      isLoading: false,
      error: undefined,
      mutate,
    } as unknown as ReturnType<typeof useGetLabels>)

    const { rerender } = render(<ManageLabels />)
    expect(screen.getByText("1 label")).toBeInTheDocument()

    vi.mocked(useGetLabels).mockReturnValue({
      data: undefined,
      isLoading: false,
      error: new Error("offline"),
      mutate,
    } as unknown as ReturnType<typeof useGetLabels>)
    rerender(<ManageLabels />)
    await user.click(screen.getByRole("button", { name: "Retry" }))
    expect(mutate).toHaveBeenCalledTimes(1)

    await user.keyboard("{Escape}")
    expect(session.reset).toHaveBeenCalledTimes(1)
    expect(useManageLabelsStore.getState().isOpen).toBe(false)
  })
})
