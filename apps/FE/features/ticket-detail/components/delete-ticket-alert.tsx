import { Trash2 } from "lucide-react"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"

export interface DeleteTicketAlertProps {
  isDeleting: boolean
  disabled: boolean
  onCancel: () => void
  onConfirm: () => void
}

export function DeleteTicketAlert({
  isDeleting,
  disabled,
  onCancel,
  onConfirm,
}: DeleteTicketAlertProps) {
  return (
    <Alert variant="destructive">
      <Trash2 aria-hidden="true" />
      <AlertTitle>Delete this ticket?</AlertTitle>
      <AlertDescription className="flex flex-col gap-2.5">
        <span>This permanently removes it from the board.</span>
        <div className="flex items-center justify-end gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={disabled}
            onClick={onCancel}
          >
            Cancel
          </Button>
          <Button
            type="button"
            variant="destructive"
            size="sm"
            autoFocus
            disabled={disabled}
            onClick={onConfirm}
          >
            {isDeleting ? (
              <Spinner data-icon="inline-start" aria-hidden="true" />
            ) : null}
            {isDeleting ? "Deleting…" : "Delete"}
          </Button>
        </div>
      </AlertDescription>
    </Alert>
  )
}
