import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { describe, expect, it, vi } from "vitest"

import { bugLabel, docsLabel } from "../hooks/test-utils"
import { LabelList } from "./label-list"
import { makeSession } from "./session-fixture"

describe("LabelList", () => {
  const session = makeSession()

  it("shows skeletons while loading", () => {
    render(
      <LabelList
        isLoading
        isError={false}
        labels={[]}
        session={session}
        onRetry={vi.fn()}
      />
    )
    expect(screen.getByLabelText("Loading labels")).toBeInTheDocument()
  })

  it("shows an error with retry", async () => {
    const user = userEvent.setup()
    const onRetry = vi.fn()
    render(
      <LabelList
        isLoading={false}
        isError
        labels={[]}
        session={session}
        onRetry={onRetry}
      />
    )

    expect(screen.getByText("Could not load labels")).toBeInTheDocument()
    await user.click(screen.getByRole("button", { name: "Retry" }))
    expect(onRetry).toHaveBeenCalledTimes(1)
  })

  it("shows an empty state", () => {
    render(
      <LabelList
        isLoading={false}
        isError={false}
        labels={[]}
        session={session}
        onRetry={vi.fn()}
      />
    )
    expect(screen.getByText("No labels yet")).toBeInTheDocument()
  })

  it("lists the labels", () => {
    render(
      <LabelList
        isLoading={false}
        isError={false}
        labels={[bugLabel, docsLabel]}
        session={session}
        onRetry={vi.fn()}
      />
    )
    expect(screen.getAllByRole("listitem")).toHaveLength(2)
  })
})
