import { describe, expect, it } from "vitest"

import { getLabelColor, isLabelColor, LABEL_COLORS } from "./label-colors"

describe("label colors", () => {
  it("covers every API color once, with light and dark badge classes", () => {
    expect(LABEL_COLORS.map((color) => color.value)).toEqual([
      "GRAY",
      "RED",
      "ORANGE",
      "AMBER",
      "GREEN",
      "TEAL",
      "BLUE",
      "PURPLE",
      "PINK",
    ])
    for (const color of LABEL_COLORS) {
      expect(color.badgeClassName).toMatch(/\bdark:/)
    }
  })

  it("looks colors up by value and falls back to gray", () => {
    expect(getLabelColor("TEAL").name).toBe("Teal")
    expect(getLabelColor("NOPE" as never).value).toBe("GRAY")
  })

  it("recognises API color values", () => {
    expect(isLabelColor("BLUE")).toBe(true)
    expect(isLabelColor("blue")).toBe(false)
  })
})
