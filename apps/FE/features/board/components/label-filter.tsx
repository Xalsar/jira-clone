import { X } from "lucide-react"

import { Button } from "@/components/ui/button"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { getLabelColor } from "@/lib/label-colors"
import { cn } from "@/lib/utils"
import type { Label } from "@/src/lib/api/generated/model"

export interface LabelFilterProps {
  labels: Label[]
  selectedIds: string[]
  onChange: (labelIds: string[]) => void
  onClear: () => void
}

/** Filter chips above the board: show tickets with any of the chosen labels. */
export function LabelFilter({
  labels,
  selectedIds,
  onChange,
  onClear,
}: LabelFilterProps) {
  if (labels.length === 0) {
    return null
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <span
        id="label-filter-title"
        className="text-xs font-medium text-muted-foreground"
      >
        Filter by label
      </span>
      <ToggleGroup
        aria-labelledby="label-filter-title"
        multiple
        variant="outline"
        size="sm"
        spacing={1}
        value={selectedIds}
        onValueChange={(labelIds) => onChange(labelIds)}
        className="flex-wrap"
      >
        {labels.map((label) => (
          <ToggleGroupItem
            key={label.id}
            value={label.id}
            className="gap-1.5 rounded-full border-dashed aria-pressed:border-solid aria-pressed:border-foreground/30"
          >
            <span
              aria-hidden="true"
              className={cn(
                "size-2 rounded-full",
                getLabelColor(label.color).swatchClassName
              )}
            />
            {label.name}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      {selectedIds.length > 0 ? (
        <Button type="button" variant="ghost" size="sm" onClick={onClear}>
          <X data-icon="inline-start" aria-hidden="true" />
          Clear
        </Button>
      ) : null}
    </div>
  )
}
