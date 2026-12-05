"use client"

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import type { LabelWithUsage } from "@/src/lib/api/generated/model"

import type { ManageLabelsSession } from "../hooks/use-manage-labels-session"
import { LabelForm } from "./label-form"
import { LabelList } from "./label-list"

export interface ManageLabelsDialogProps {
  open: boolean
  isLoading: boolean
  isError: boolean
  labels: LabelWithUsage[]
  session: ManageLabelsSession
  onRetry: () => void
  onClose: () => void
}

export function ManageLabelsDialog({
  open,
  isLoading,
  isError,
  labels,
  session,
  onRetry,
  onClose,
}: ManageLabelsDialogProps) {
  const { create } = session
  const countText = labels.length === 1 ? "1 label" : `${labels.length} labels`

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) {
          onClose()
        }
      }}
    >
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Labels</DialogTitle>
          <DialogDescription>
            Create, rename, recolor or delete the labels you put on tickets.
          </DialogDescription>
        </DialogHeader>

        <div className="rounded-lg border bg-muted/40 p-3">
          <LabelForm
            id="new-label"
            nameLabel="New label"
            form={create.form}
            serverError={create.serverError}
            isSubmitting={create.isSubmitting}
            submitLabel="Create"
            submittingLabel="Creating…"
            placeholder="e.g. needs-review"
            onSubmit={create.submit}
            onClearServerError={create.clearServerError}
          />
        </div>

        <section
          aria-labelledby="label-list-heading"
          className="flex flex-col gap-2"
        >
          <div className="flex items-center justify-between">
            <h3 id="label-list-heading" className="text-sm font-medium">
              {isLoading || isError ? "Your labels" : countText}
            </h3>
            <span className="text-xs text-muted-foreground">
              Sorted by name
            </span>
          </div>
          <div className="max-h-[50vh] overflow-y-auto">
            <LabelList
              isLoading={isLoading}
              isError={isError}
              labels={labels}
              session={session}
              onRetry={onRetry}
            />
          </div>
        </section>
      </DialogContent>
    </Dialog>
  )
}
