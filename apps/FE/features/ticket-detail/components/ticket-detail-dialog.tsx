"use client"

import type { Dialog as DialogPrimitive } from "@base-ui/react/dialog"
import { AlertCircle } from "lucide-react"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Dialog, DialogContent, DialogHeader } from "@/components/ui/dialog"
import type { Ticket } from "@/src/lib/api/generated/model"

import type { TicketEditSession } from "../hooks/use-ticket-edit-session"
import { InlineDescriptionEditor } from "./inline-description-editor"
import { InlineTitleEditor } from "./inline-title-editor"
import { TicketStatusField } from "./ticket-status-field"
import { TicketTimestamps } from "./ticket-timestamps"
import { UnsavedChangesAlert } from "./unsaved-changes-alert"

export interface TicketDetailDialogProps {
  ticket: Ticket | null
  isSaving: boolean
  saveError: string | null
  editSession: TicketEditSession
}

export function TicketDetailDialog({
  ticket,
  isSaving,
  saveError,
  editSession,
}: TicketDetailDialogProps) {
  function handleOpenChange(
    nextOpen: boolean,
    eventDetails: DialogPrimitive.Root.ChangeEventDetails
  ) {
    if (nextOpen) {
      return
    }
    const mayClose = editSession.requestClose(
      eventDetails.reason === "escape-key"
    )
    if (!mayClose) {
      eventDetails.cancel()
    }
  }

  return (
    <Dialog open={Boolean(ticket)} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-lg" showCloseButton={!isSaving}>
        {ticket ? (
          <div className="flex flex-col gap-5">
            <DialogHeader className="pr-8">
              <InlineTitleEditor
                title={ticket.title}
                isEditing={editSession.isEditingTitle}
                isSaving={isSaving}
                onStartEdit={() => editSession.startEdit("title")}
                onCancelEdit={() => editSession.cancelEdit("title")}
                onSave={editSession.saveTitle}
                onClearSaveError={editSession.clearError}
              />
            </DialogHeader>

            <TicketStatusField
              status={ticket.status}
              disabled={isSaving}
              onChange={editSession.changeStatus}
            />

            <InlineDescriptionEditor
              description={ticket.description}
              isEditing={editSession.isEditingDescription}
              isSaving={isSaving}
              textareaRef={editSession.descriptionTextareaRef}
              onStartEdit={() => editSession.startEdit("description")}
              onCancelEdit={() => editSession.cancelEdit("description")}
              onRequestCancel={editSession.requestCancelDescription}
              onDirtyChange={editSession.setDescriptionDirty}
              onSave={editSession.saveDescription}
              onClearSaveError={editSession.clearError}
            />

            {editSession.pendingDiscard ? (
              <UnsavedChangesAlert
                intent={editSession.pendingDiscard}
                disabled={isSaving}
                onKeepEditing={editSession.keepEditing}
                onDiscard={editSession.confirmDiscard}
              />
            ) : null}

            {saveError ? (
              <Alert variant="destructive">
                <AlertCircle aria-hidden="true" />
                <AlertTitle>Could not update ticket</AlertTitle>
                <AlertDescription>{saveError}</AlertDescription>
              </Alert>
            ) : null}

            <TicketTimestamps
              createdAt={ticket.createdAt}
              updatedAt={ticket.updatedAt}
            />
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  )
}
