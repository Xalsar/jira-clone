import { Pencil } from "lucide-react"

import { Button } from "@/components/ui/button"
import { DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Field, FieldTitle } from "@/components/ui/field"
import type { Ticket, TicketStatus } from "@/src/lib/api/generated/model"

import { TicketStatusField } from "./ticket-status-field"

export interface TicketDetailViewProps {
  ticket: Ticket
  isSaving: boolean
  onStartEdit: () => void
  onChangeStatus: (status: TicketStatus) => void
}

/** Read-only ticket details. Status still changes instantly; the rest needs Edit. */
export function TicketDetailView({
  ticket,
  isSaving,
  onStartEdit,
  onChangeStatus,
}: TicketDetailViewProps) {
  return (
    <>
      <DialogHeader className="flex-row items-start justify-between gap-3 pr-8">
        <DialogTitle className="leading-snug">{ticket.title}</DialogTitle>
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={isSaving}
          onClick={onStartEdit}
        >
          <Pencil data-icon="inline-start" aria-hidden="true" />
          Edit
        </Button>
      </DialogHeader>

      <TicketStatusField
        status={ticket.status}
        disabled={isSaving}
        onChange={onChangeStatus}
      />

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
    </>
  )
}
