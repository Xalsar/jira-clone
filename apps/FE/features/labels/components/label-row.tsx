import { Pencil, Trash2 } from "lucide-react"

import { LabelBadge } from "@/components/label-badge"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import { Spinner } from "@/components/ui/spinner"
import type { LabelWithUsage } from "@/src/lib/api/generated/model"

import type { ManageLabelsSession } from "../hooks/use-manage-labels-session"
import { LabelForm } from "./label-form"

export interface LabelRowProps {
  label: LabelWithUsage
  edit: ManageLabelsSession["edit"]
  remove: ManageLabelsSession["remove"]
  isBusy: boolean
}

function formatUsage(count: number): string {
  if (count === 0) {
    return "Not used yet"
  }
  return count === 1 ? "1 ticket" : `${count} tickets`
}

export function LabelRow({ label, edit, remove, isBusy }: LabelRowProps) {
  if (edit.labelId === label.id) {
    return (
      <div className="bg-muted/40 px-3 py-3">
        <LabelForm
          id={`edit-label-${label.id}`}
          nameLabel={`Rename “${label.name}”`}
          form={edit.form}
          serverError={edit.serverError}
          isSubmitting={edit.isSubmitting}
          submitLabel="Save"
          submittingLabel="Saving…"
          autoFocus
          onSubmit={edit.submit}
          onClearServerError={edit.clearServerError}
          onCancel={edit.cancel}
        />
      </div>
    )
  }

  if (remove.labelId === label.id) {
    return (
      <div className="px-3 py-3">
        <Alert variant="destructive">
          <Trash2 aria-hidden="true" />
          <AlertTitle>Delete “{label.name}”?</AlertTitle>
          <AlertDescription className="flex flex-col gap-2.5">
            <span>
              {label.ticketCount === 0
                ? "No tickets use it."
                : `It will be removed from ${formatUsage(label.ticketCount)}; the tickets are kept.`}{" "}
              This can’t be undone.
            </span>
            {remove.error ? (
              <span className="font-medium">
                Could not delete the label. {remove.error}
              </span>
            ) : null}
            <div className="flex items-center justify-end gap-2">
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={remove.isDeleting}
                onClick={remove.cancel}
              >
                Cancel
              </Button>
              <Button
                type="button"
                variant="destructive"
                size="sm"
                autoFocus
                disabled={remove.isDeleting}
                onClick={() => void remove.confirm()}
              >
                {remove.isDeleting ? (
                  <Spinner data-icon="inline-start" aria-hidden="true" />
                ) : null}
                {remove.isDeleting ? "Deleting…" : "Delete label"}
              </Button>
            </div>
          </AlertDescription>
        </Alert>
      </div>
    )
  }

  return (
    <div className="flex min-h-11 items-center gap-3 py-1.5 pr-1.5 pl-3">
      <LabelBadge name={label.name} color={label.color} className="max-w-48" />
      <span className="flex-1 text-xs text-muted-foreground">
        {formatUsage(label.ticketCount)}
      </span>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label={`Edit label ${label.name}`}
        disabled={isBusy}
        onClick={() => edit.start(label)}
      >
        <Pencil aria-hidden="true" />
      </Button>
      <Button
        type="button"
        variant="ghost"
        size="icon-sm"
        aria-label={`Delete label ${label.name}`}
        disabled={isBusy}
        onClick={() => remove.request(label.id)}
        className="text-muted-foreground hover:text-destructive"
      >
        <Trash2 aria-hidden="true" />
      </Button>
    </div>
  )
}
