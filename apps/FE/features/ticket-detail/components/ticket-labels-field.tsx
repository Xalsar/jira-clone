"use client"

import { Plus, Settings2 } from "lucide-react"

import { LabelBadge } from "@/components/label-badge"
import { Button } from "@/components/ui/button"
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command"
import { Field, FieldTitle } from "@/components/ui/field"
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover"
import { Spinner } from "@/components/ui/spinner"
import { getLabelColor } from "@/lib/label-colors"
import { cn } from "@/lib/utils"
import type { Label } from "@/src/lib/api/generated/model"

import type { TicketLabelsState } from "../hooks/use-ticket-labels"

export interface TicketLabelsFieldProps {
  /** The ticket's current labels. */
  value: Label[]
  state: TicketLabelsState
  disabled: boolean
}

export function TicketLabelsField({
  value,
  state,
  disabled,
}: TicketLabelsFieldProps) {
  const selected = new Set(state.selectedIds)

  return (
    <Field>
      <FieldTitle id="ticket-labels-label">Labels</FieldTitle>
      <div
        role="group"
        aria-labelledby="ticket-labels-label"
        className="flex flex-wrap items-center gap-1.5"
      >
        {value.map((label) => (
          <LabelBadge
            key={label.id}
            name={label.name}
            color={label.color}
            removeDisabled={disabled}
            onRemove={() => state.toggleLabel(label.id)}
          />
        ))}

        <Popover
          open={state.isPickerOpen}
          onOpenChange={state.changePickerOpen}
        >
          <PopoverTrigger
            render={
              <Button
                type="button"
                variant="outline"
                size="xs"
                disabled={disabled}
                className="rounded-full border-dashed"
              />
            }
          >
            <Plus data-icon="inline-start" aria-hidden="true" />
            Add label
          </PopoverTrigger>
          <PopoverContent align="start" className="w-64 p-0">
            <Command loop label="Search or create a label">
              <CommandInput
                placeholder="Search or create…"
                value={state.query}
                onValueChange={state.changeQuery}
              />
              <CommandList>
                <CommandEmpty>
                  {state.isLoading ? "Loading labels…" : "No labels found."}
                </CommandEmpty>
                {state.labels.length > 0 ? (
                  <CommandGroup>
                    {state.labels.map((label) => (
                      <CommandItem
                        key={label.id}
                        value={label.name}
                        data-checked={selected.has(label.id)}
                        onSelect={() => state.toggleLabel(label.id)}
                      >
                        <span
                          aria-hidden="true"
                          className={cn(
                            "size-2 shrink-0 rounded-full",
                            getLabelColor(label.color).swatchClassName
                          )}
                        />
                        <span className="truncate">{label.name}</span>
                        <span className="sr-only">
                          {selected.has(label.id) ? "(added)" : ""}
                        </span>
                      </CommandItem>
                    ))}
                  </CommandGroup>
                ) : null}
                {state.canCreate ? (
                  <CommandGroup forceMount>
                    <CommandItem
                      forceMount
                      value={`create ${state.query}`}
                      disabled={state.isCreating}
                      onSelect={() => void state.createAndAdd()}
                    >
                      {state.isCreating ? (
                        <Spinner aria-hidden="true" />
                      ) : (
                        <Plus aria-hidden="true" />
                      )}
                      <span className="truncate">
                        Create “{state.query.trim()}”
                      </span>
                    </CommandItem>
                  </CommandGroup>
                ) : null}
                <CommandSeparator alwaysRender />
                <CommandGroup forceMount>
                  <CommandItem
                    forceMount
                    value="manage labels"
                    onSelect={state.manageLabels}
                  >
                    <Settings2 aria-hidden="true" />
                    Manage labels…
                  </CommandItem>
                </CommandGroup>
              </CommandList>
            </Command>
          </PopoverContent>
        </Popover>
      </div>
    </Field>
  )
}
