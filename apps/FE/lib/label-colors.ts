import type { LabelColor } from "@/src/lib/api/generated/model"

export interface LabelColorOption {
  value: LabelColor
  name: string
  /** Tinted badge: readable text on a soft background, in light and dark. */
  badgeClassName: string
  /** Solid swatch for the color picker. */
  swatchClassName: string
}

// Class strings are written out in full so Tailwind can find them.
export const LABEL_COLORS: readonly LabelColorOption[] = [
  {
    value: "GRAY",
    name: "Gray",
    badgeClassName:
      "bg-zinc-100 text-zinc-700 dark:bg-zinc-400/15 dark:text-zinc-300",
    swatchClassName: "bg-zinc-500",
  },
  {
    value: "RED",
    name: "Red",
    badgeClassName:
      "bg-red-100 text-red-700 dark:bg-red-500/15 dark:text-red-300",
    swatchClassName: "bg-red-500",
  },
  {
    value: "ORANGE",
    name: "Orange",
    badgeClassName:
      "bg-orange-100 text-orange-700 dark:bg-orange-500/15 dark:text-orange-300",
    swatchClassName: "bg-orange-500",
  },
  {
    value: "AMBER",
    name: "Amber",
    badgeClassName:
      "bg-amber-100 text-amber-800 dark:bg-amber-500/15 dark:text-amber-300",
    swatchClassName: "bg-amber-400",
  },
  {
    value: "GREEN",
    name: "Green",
    badgeClassName:
      "bg-green-100 text-green-700 dark:bg-green-500/15 dark:text-green-300",
    swatchClassName: "bg-green-500",
  },
  {
    value: "TEAL",
    name: "Teal",
    badgeClassName:
      "bg-teal-100 text-teal-700 dark:bg-teal-500/15 dark:text-teal-300",
    swatchClassName: "bg-teal-500",
  },
  {
    value: "BLUE",
    name: "Blue",
    badgeClassName:
      "bg-blue-100 text-blue-700 dark:bg-blue-500/20 dark:text-blue-300",
    swatchClassName: "bg-blue-500",
  },
  {
    value: "PURPLE",
    name: "Purple",
    badgeClassName:
      "bg-violet-100 text-violet-700 dark:bg-violet-500/20 dark:text-violet-300",
    swatchClassName: "bg-violet-500",
  },
  {
    value: "PINK",
    name: "Pink",
    badgeClassName:
      "bg-pink-100 text-pink-700 dark:bg-pink-500/15 dark:text-pink-300",
    swatchClassName: "bg-pink-500",
  },
]

const COLOR_BY_VALUE = new Map(
  LABEL_COLORS.map((color) => [color.value, color])
)

export function getLabelColor(value: LabelColor): LabelColorOption {
  return COLOR_BY_VALUE.get(value) ?? LABEL_COLORS[0]!
}

export function isLabelColor(value: string): value is LabelColor {
  return COLOR_BY_VALUE.has(value as LabelColor)
}
