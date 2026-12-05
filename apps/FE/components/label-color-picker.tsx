import { Check } from "lucide-react"

import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { cn } from "@/lib/utils"
import { isLabelColor, LABEL_COLORS } from "@/lib/label-colors"
import type { LabelColor } from "@/src/lib/api/generated/model"

export interface LabelColorPickerProps {
  value: LabelColor
  onChange: (color: LabelColor) => void
  disabled?: boolean
  "aria-label"?: string
}

export function LabelColorPicker({
  value,
  onChange,
  disabled = false,
  "aria-label": ariaLabel = "Label color",
}: LabelColorPickerProps) {
  return (
    <ToggleGroup
      aria-label={ariaLabel}
      value={[value]}
      onValueChange={(next) => {
        // Single-select: clicking the current color would clear it; ignore that.
        const picked = next[0]
        if (picked && isLabelColor(picked)) {
          onChange(picked)
        }
      }}
      disabled={disabled}
      spacing={1}
      className="flex-wrap"
    >
      {LABEL_COLORS.map((color) => (
        <ToggleGroupItem
          key={color.value}
          value={color.value}
          aria-label={color.name}
          title={color.name}
          className="size-8 min-w-8 rounded-full p-0 hover:bg-transparent aria-pressed:bg-transparent"
        >
          <span
            aria-hidden="true"
            className={cn(
              "flex size-6 items-center justify-center rounded-full text-white ring-offset-2 ring-offset-background",
              color.swatchClassName,
              color.value === value && "ring-2 ring-foreground"
            )}
          >
            {color.value === value ? <Check className="size-3.5" /> : null}
          </span>
        </ToggleGroupItem>
      ))}
    </ToggleGroup>
  )
}
