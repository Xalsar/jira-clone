import type { ReactNode } from "react"
import { Pencil, Trash2 } from "lucide-react"

import { Button } from "@/components/ui/button"
import { DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldTitle } from "@/components/ui/field"
import type { Ticket, TicketStatus } from "@/src/lib/api/generated/model"

import { TicketStatusField } from "./ticket-status-field"

export interface TicketDetailViewProps {
  ticket: Ticket
  isSaving: boolean
  isConfirmingDelete: boolean
  onStartEdit: () => void
  onChangeStatus: (status: TicketStatus) => void
  onRequestDelete: () => void
  /** The Labels field, rendered under the status. */
  labelsField?: ReactNode
}

/** Read-only ticket details. Status still changes instantly; the rest needs Edit. */
export function TicketDetailView({
  ticket,
  isSaving,
  isConfirmingDelete,
  onStartEdit,
  onChangeStatus,
  onRequestDelete,
  labelsField,
}: TicketDetailViewProps) {
  return (
    <>
      <DialogHeader>
        <DialogTitle className="pr-8 leading-snug">{ticket.title}</DialogTitle>
      </DialogHeader>

      <TicketStatusField
        status={ticket.status}
        disabled={isSaving}
        onChange={onChangeStatus}
      />

      {labelsField}

      <Field>
        <FieldTitle>Description</FieldTitle>
        {ticket.description ? (
          <p className="text-sm leading-relaxed whitespace-pre-wrap text-foreground">
            {ticket.description}
          </p>
        ) : (
          <p className="text-sm text-muted-foreground">No description.</p>
        )}
      </Field>

      {/* Actions sit bottom-right, where edit mode's Cancel / Save appear. */}
      <div className="flex items-center justify-end gap-2">
        <Button
          type="button"
          variant="ghost"
          size="sm"
          aria-label="Delete ticket"
          disabled={isSaving || isConfirmingDelete}
          onClick={onRequestDelete}
          className="text-muted-foreground hover:text-destructive"
        >
          <Trash2 data-icon="inline-start" aria-hidden="true" />
          Delete
        </Button>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={isSaving || isConfirmingDelete}
          onClick={onStartEdit}
        >
          <Pencil data-icon="inline-start" aria-hidden="true" />
          Edit
        </Button>
      </div>
    </>
  )
}
