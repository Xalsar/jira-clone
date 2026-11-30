import { render, screen } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"

vi.mock("next-themes", () => ({
  ThemeProvider: ({ children }: { children: React.ReactNode }) => (
    <div data-testid="next-themes-provider">{children}</div>
  ),
}))

import { ThemeProvider } from "./theme-provider"

describe("ThemeProvider", () => {
  it("renders children inside NextThemesProvider", () => {
    render(
      <ThemeProvider>
        <span>Board content</span>
      </ThemeProvider>
    )

    expect(screen.getByTestId("next-themes-provider")).toBeInTheDocument()
    expect(screen.getByText("Board content")).toBeInTheDocument()
  })
})
