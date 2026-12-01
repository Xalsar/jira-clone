"use client"

import { useState } from "react"
import type { Dialog as DialogPrimitive } from "@base-ui/react/dialog"
import { AlertCircle } from "lucide-react"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Dialog, DialogContent, DialogHeader } from "@/components/ui/dialog"
import { Field, FieldTitle } from "@/components/ui/field"
import { Separator } from "@/components/ui/separator"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { BOARD_COLUMNS } from "@/lib/ticket-columns"
import { cn } from "@/lib/utils"
import type {
  Ticket,
  TicketStatus,
  UpdateTicket,
} from "@/src/lib/api/generated/model"

import { InlineDescriptionEditor } from "./inline-description-editor"
import { InlineTitleEditor } from "./inline-title-editor"

type EditingField = "title" | "description" | null

const TIMESTAMP_FORMATTER = new Intl.DateTimeFormat("en-US", {
  month: "short",
  day: "numeric",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
})

function formatTimestamp(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) {
    return iso
  }
  return TIMESTAMP_FORMATTER.format(date)
}

export interface TicketDetailDialogProps {
  ticket: Ticket | null
  isSaving: boolean
  saveError: string | null
  onClose: () => void
  onUpdateTicket: (
    ticketId: string,
    input: UpdateTicket
  ) => Promise<Ticket | null>
  onClearSaveError: () => void
}

export function TicketDetailDialog({
  ticket,
  isSaving,
  saveError,
  onClose,
  onUpdateTicket,
  onClearSaveError,
}: TicketDetailDialogProps) {
  const [editingField, setEditingField] = useState<EditingField>(null)

  function clearErrorIfPresent() {
    if (saveError) {
      onClearSaveError()
    }
  }

  function startEditing(field: Exclude<EditingField, null>) {
    if (isSaving) {
      return
    }
    clearErrorIfPresent()
    setEditingField(field)
  }

  function cancelEditing() {
    setEditingField(null)
    clearErrorIfPresent()
  }

  async function savePatch(
    ticketId: string,
    input: UpdateTicket
  ): Promise<boolean> {
    const updated = await onUpdateTicket(ticketId, input)
    if (updated) {
      setEditingField(null)
      return true
    }
    return false
  }

  async function handleStatusChange(current: Ticket, nextValue: string[]) {
    const selected = nextValue[0] as TicketStatus | undefined
    if (!selected || selected === current.status || isSaving) {
      return
    }
    clearErrorIfPresent()
    await onUpdateTicket(current.id, { status: selected })
  }

  function handleOpenChange(
    nextOpen: boolean,
    eventDetails: DialogPrimitive.Root.ChangeEventDetails
  ) {
    if (nextOpen) {
      return
    }
    if (isSaving) {
      eventDetails.cancel()
      return
    }
    // First Escape cancels the active inline edit; the next one closes the modal.
    if (eventDetails.reason === "escape-key" && editingField !== null) {
      eventDetails.cancel()
      cancelEditing()
      return
    }
    setEditingField(null)
    onClose()
  }

  return (
    <Dialog open={Boolean(ticket)} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-lg" showCloseButton={!isSaving}>
        {ticket ? (
          <div className="flex flex-col gap-5">
            <DialogHeader className="pr-8">
              <InlineTitleEditor
                title={ticket.title}
                isEditing={editingField === "title"}
                isSaving={isSaving}
                onStartEdit={() => startEditing("title")}
                onCancelEdit={cancelEditing}
                onSave={(title) => savePatch(ticket.id, { title })}
                onClearSaveError={clearErrorIfPresent}
              />
            </DialogHeader>

            <Field>
              <FieldTitle id="edit-ticket-status-label">Column</FieldTitle>
              <ToggleGroup
                aria-labelledby="edit-ticket-status-label"
                variant="outline"
                spacing={2}
                disabled={isSaving}
                value={[ticket.status]}
                onValueChange={(nextValue) => {
                  void handleStatusChange(ticket, nextValue)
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

            <InlineDescriptionEditor
              description={ticket.description}
              isEditing={editingField === "description"}
              isSaving={isSaving}
              onStartEdit={() => startEditing("description")}
              onCancelEdit={cancelEditing}
              onSave={(description) => savePatch(ticket.id, { description })}
              onClearSaveError={clearErrorIfPresent}
            />

            {saveError ? (
              <Alert variant="destructive">
                <AlertCircle aria-hidden="true" />
                <AlertTitle>Could not update ticket</AlertTitle>
                <AlertDescription>{saveError}</AlertDescription>
              </Alert>
            ) : null}

            <div className="flex flex-col gap-3">
              <Separator />
              <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                <span>Created {formatTimestamp(ticket.createdAt)}</span>
                <span>Updated {formatTimestamp(ticket.updatedAt)}</span>
              </div>
            </div>
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  )
}
