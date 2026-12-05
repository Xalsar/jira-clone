import { Field, FieldTitle } from "@/components/ui/field"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { BOARD_COLUMNS } from "@/lib/ticket-columns"
import { cn } from "@/lib/utils"
import type { TicketStatus } from "@/src/lib/api/generated/model"

export interface TicketStatusFieldProps {
  status: TicketStatus
  disabled: boolean
  onChange: (status: TicketStatus) => void
}

export function TicketStatusField({
  status,
  disabled,
  onChange,
}: TicketStatusFieldProps) {
  return (
    <Field>
      <FieldTitle id="edit-ticket-status-label">Column</FieldTitle>
      <ToggleGroup
        aria-labelledby="edit-ticket-status-label"
        variant="outline"
        spacing={2}
        disabled={disabled}
        value={[status]}
        onValueChange={(nextValue) => {
          const selected = nextValue[0] as TicketStatus | undefined
          // Clicking the active item deselects it: keep the current status.
          if (selected) {
            onChange(selected)
          }
        }}
        className="flex-wrap"
      >
        {BOARD_COLUMNS.map((column) => (
          <ToggleGroupItem
            key={column.status}
            value={column.status}
            className="gap-1.5"
          >
            <span
              aria-hidden="true"
              className={cn(
                "size-2 shrink-0 rounded-full",
                column.accentClassName
              )}
            />
            {column.label}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
    </Field>
  )
}
