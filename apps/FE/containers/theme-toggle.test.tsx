import { render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { beforeEach, describe, expect, it, vi } from "vitest"

const setThemeMock = vi.fn()
let resolvedThemeValue = "light"

vi.mock("next-themes", () => ({
  useTheme: () => ({
    resolvedTheme: resolvedThemeValue,
    setTheme: setThemeMock,
  }),
}))

import { ThemeToggle } from "./theme-toggle"

describe("ThemeToggle", () => {
  beforeEach(() => {
    setThemeMock.mockClear()
    resolvedThemeValue = "light"
  })

  it("switches from light to dark on click", async () => {
    const user = userEvent.setup()
    render(<ThemeToggle />)

    await user.click(screen.getByRole("button", { name: "Toggle theme" }))

    expect(setThemeMock).toHaveBeenCalledWith("dark")
  })

  it("switches from dark to light on click", async () => {
    resolvedThemeValue = "dark"
    const user = userEvent.setup()
    render(<ThemeToggle />)

    await user.click(screen.getByRole("button", { name: "Toggle theme" }))

    expect(setThemeMock).toHaveBeenCalledWith("light")
  })
})
