import { AlertCircle } from "lucide-react"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"

import type { DiscardIntent } from "../hooks/use-ticket-edit-session"

export interface UnsavedChangesAlertProps {
  intent: DiscardIntent
  disabled: boolean
  onKeepEditing: () => void
  onDiscard: () => void
}

export function UnsavedChangesAlert({
  intent,
  disabled,
  onKeepEditing,
  onDiscard,
}: UnsavedChangesAlertProps) {
  return (
    <Alert>
      <AlertCircle aria-hidden="true" />
      <AlertTitle>Unsaved description changes</AlertTitle>
      <AlertDescription className="flex flex-col gap-2.5">
        <span>Your edits to the description haven&apos;t been saved yet.</span>
        <div className="flex items-center justify-end gap-2">
          <Button
            type="button"
            variant="ghost"
            size="sm"
            disabled={disabled}
            onClick={onKeepEditing}
          >
            Keep editing
          </Button>
          <Button
            type="button"
            variant="destructive"
            size="sm"
            disabled={disabled}
            onClick={onDiscard}
          >
            {intent === "close" ? "Discard & close" : "Discard changes"}
          </Button>
        </div>
      </AlertDescription>
    </Alert>
  )
}
