import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"

import { bugLabel, docsLabel } from "../hooks/test-utils"
import { ManageLabelsDialog } from "./manage-labels-dialog"
import { makeSession } from "./session-fixture"

describe("ManageLabelsDialog", () => {
  it("renders the create form and the counted list, and submits", async () => {
    const user = userEvent.setup()
    const session = makeSession()
    render(
      <ManageLabelsDialog
        open
        isLoading={false}
        isError={false}
        labels={[bugLabel, docsLabel]}
        session={session}
        onRetry={vi.fn()}
        onClose={vi.fn()}
      />
    )

    expect(screen.getByRole("dialog", { name: "Labels" })).toBeInTheDocument()
    expect(screen.getByText("2 labels")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Create" }))
    expect(session.create.submit).toHaveBeenCalledTimes(1)
  })

  it("uses a neutral heading while loading and says '1 label' for one", () => {
    const session = makeSession()
    const { rerender } = render(
      <ManageLabelsDialog
        open
        isLoading
        isError={false}
        labels={[]}
        session={session}
        onRetry={vi.fn()}
        onClose={vi.fn()}
      />
    )
    expect(screen.getByText("Your labels")).toBeInTheDocument()

    rerender(
      <ManageLabelsDialog
        open
        isLoading={false}
        isError={false}
        labels={[bugLabel]}
        session={session}
        onRetry={vi.fn()}
        onClose={vi.fn()}
      />
    )
    expect(screen.getByText("1 label")).toBeInTheDocument()
  })

  it("calls onClose when dismissed", async () => {
    const user = userEvent.setup()
    const onClose = vi.fn()
    render(
      <ManageLabelsDialog
        open
        isLoading={false}
        isError={false}
        labels={[]}
        session={makeSession()}
        onRetry={vi.fn()}
        onClose={onClose}
      />
    )

    await user.keyboard("{Escape}")
    expect(onClose).toHaveBeenCalledTimes(1)
  })
})
