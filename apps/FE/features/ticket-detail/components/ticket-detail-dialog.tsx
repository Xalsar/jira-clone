"use client"

import type { ReactNode } from "react"
import type { Dialog as DialogPrimitive } from "@base-ui/react/dialog"
import { AlertCircle } from "lucide-react"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Dialog, DialogContent } from "@/components/ui/dialog"
import type { Ticket } from "@/src/lib/api/generated/model"

import type { TicketDeleteConfirm } from "../hooks/use-ticket-delete-confirm"
import type { TicketEditSession } from "../hooks/use-ticket-edit-form"
import { DeleteTicketAlert } from "./delete-ticket-alert"
import { TicketDetailView } from "./ticket-detail-view"
import { TicketEditForm } from "./ticket-edit-form"
import { TicketTimestamps } from "./ticket-timestamps"
import { UnsavedChangesAlert } from "./unsaved-changes-alert"

export interface TicketDetailDialogProps {
  ticket: Ticket | null
  isSaving: boolean
  saveError: string | null
  editSession: TicketEditSession
  onClearSaveError: () => void
  isDeleting: boolean
  deleteError: string | null
  deleteConfirm: TicketDeleteConfirm
  labelsField?: ReactNode
}

export function TicketDetailDialog({
  ticket,
  isSaving,
  saveError,
  editSession,
  onClearSaveError,
  isDeleting,
  deleteError,
  deleteConfirm,
  labelsField,
}: TicketDetailDialogProps) {
  const isBusy = isSaving || isDeleting

  function handleOpenChange(
    nextOpen: boolean,
    eventDetails: DialogPrimitive.Root.ChangeEventDetails
  ) {
    if (nextOpen) {
      return
    }
    // Escape backs out of a pending delete before it closes the dialog.
    if (deleteConfirm.isConfirming && eventDetails.reason === "escape-key") {
      deleteConfirm.cancelDelete()
      eventDetails.cancel()
      return
    }
    const mayClose = editSession.requestClose(
      eventDetails.reason === "escape-key"
    )
    if (!mayClose) {
      eventDetails.cancel()
    }
  }

  const saveErrorAlert = saveError ? (
    <Alert variant="destructive">
      <AlertCircle aria-hidden="true" />
      <AlertTitle>Could not update ticket</AlertTitle>
      <AlertDescription>{saveError}</AlertDescription>
    </Alert>
  ) : null

  const deleteErrorAlert = deleteError ? (
    <Alert variant="destructive">
      <AlertCircle aria-hidden="true" />
      <AlertTitle>Could not delete ticket</AlertTitle>
      <AlertDescription>{deleteError}</AlertDescription>
    </Alert>
  ) : null

  return (
    <Dialog open={Boolean(ticket)} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-lg" showCloseButton={!isBusy}>
        {ticket ? (
          <div className="flex flex-col gap-5">
            {editSession.isEditing ? (
              <TicketEditForm
                ticket={ticket}
                form={editSession.form}
                isSaving={isSaving}
                onSubmit={editSession.submit}
                onCancel={editSession.requestCancel}
                onClearSaveError={onClearSaveError}
                alerts={
                  <>
                    {editSession.pendingDiscard ? (
                      <UnsavedChangesAlert
                        intent={editSession.pendingDiscard}
                        disabled={isSaving}
                        onKeepEditing={editSession.keepEditing}
                        onDiscard={editSession.confirmDiscard}
                      />
                    ) : null}
                    {saveErrorAlert}
                  </>
                }
              />
            ) : (
              <>
                <TicketDetailView
                  ticket={ticket}
                  isSaving={isBusy}
                  isConfirmingDelete={deleteConfirm.isConfirming}
                  onStartEdit={editSession.startEdit}
                  onChangeStatus={editSession.changeStatus}
                  onRequestDelete={deleteConfirm.requestDelete}
                  labelsField={labelsField}
                />
                {deleteConfirm.isConfirming ? (
                  <DeleteTicketAlert
                    isDeleting={isDeleting}
                    disabled={isBusy}
                    onCancel={deleteConfirm.cancelDelete}
                    onConfirm={() => void deleteConfirm.confirmDelete()}
                  />
                ) : null}
                {deleteErrorAlert}
                {saveErrorAlert}
                {/* Edit mode ends in a full-bleed footer, so timestamps are view-only. */}
                <TicketTimestamps
                  createdAt={ticket.createdAt}
                  updatedAt={ticket.updatedAt}
                />
              </>
            )}
          </div>
        ) : null}
      </DialogContent>
    </Dialog>
  )
}
