"use client"

import { type FormEvent, type KeyboardEvent, useRef, useState } from "react"
import { AlertCircle } from "lucide-react"

import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldTitle,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Kbd, KbdGroup } from "@/components/ui/kbd"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { cn } from "@/lib/utils"
import type { CreateTicket, TicketStatus } from "@/src/lib/api/generated/model"

import { BOARD_COLUMNS } from "../lib/board-columns"

export interface CreateTicketDialogProps {
  open: boolean
  formKey: number
  defaultStatus: TicketStatus
  isSubmitting: boolean
  submitError: string | null
  onOpenChange: (open: boolean) => void
  onSubmit: (input: CreateTicket) => Promise<void>
  onClearSubmitError: () => void
}

interface CreateTicketFormProps {
  defaultStatus: TicketStatus
  isSubmitting: boolean
  submitError: string | null
  onSubmit: (input: CreateTicket) => Promise<void>
  onClearSubmitError: () => void
}

function CreateTicketForm({
  defaultStatus,
  isSubmitting,
  submitError,
  onSubmit,
  onClearSubmitError,
}: CreateTicketFormProps) {
  const [title, setTitle] = useState("")
  const [description, setDescription] = useState("")
  const [status, setStatus] = useState<TicketStatus>(defaultStatus)
  const [titleError, setTitleError] = useState<string | null>(null)
  const titleInputRef = useRef<HTMLInputElement>(null)

  async function submitDraft() {
    if (isSubmitting) {
      return
    }

    const trimmedTitle = title.trim()
    if (!trimmedTitle) {
      setTitleError("Enter a title before creating the ticket.")
      titleInputRef.current?.focus()
      return
    }

    const trimmedDescription = description.trim()
    await onSubmit({
      title: trimmedTitle,
      description: trimmedDescription.length > 0 ? trimmedDescription : null,
      status,
    })
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    void submitDraft()
  }

  function handleFormKeyDown(event: KeyboardEvent<HTMLFormElement>) {
    if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
      event.preventDefault()
      void submitDraft()
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      onKeyDown={handleFormKeyDown}
      noValidate
      className="flex flex-col gap-5"
    >
      <FieldGroup>
        <Field data-invalid={Boolean(titleError) || undefined}>
          <FieldLabel htmlFor="ticket-title">Title</FieldLabel>
          <Input
            ref={titleInputRef}
            id="ticket-title"
            name="title"
            autoFocus
            maxLength={200}
            disabled={isSubmitting}
            placeholder="What needs to be done?"
            value={title}
            aria-invalid={Boolean(titleError) || undefined}
            aria-describedby={titleError ? "ticket-title-error" : undefined}
            onChange={(event) => {
              setTitle(event.target.value)
              if (titleError) {
                setTitleError(null)
              }
              if (submitError) {
                onClearSubmitError()
              }
            }}
          />
          {titleError ? (
            <FieldError id="ticket-title-error">{titleError}</FieldError>
          ) : null}
        </Field>

        <Field>
          <FieldLabel htmlFor="ticket-description">
            Description{" "}
            <span className="font-normal text-muted-foreground">
              (optional)
            </span>
          </FieldLabel>
          <Textarea
            id="ticket-description"
            name="description"
            rows={3}
            maxLength={5000}
            disabled={isSubmitting}
            placeholder="Add context, acceptance criteria, or links..."
            value={description}
            onChange={(event) => {
              setDescription(event.target.value)
              if (submitError) {
                onClearSubmitError()
              }
            }}
          />
        </Field>

        <Field>
          <FieldTitle id="ticket-status-label">Column</FieldTitle>
          <ToggleGroup
            aria-labelledby="ticket-status-label"
            variant="outline"
            spacing={2}
            disabled={isSubmitting}
            value={[status]}
            onValueChange={(nextValue) => {
              const selected = nextValue[0] as TicketStatus | undefined
              if (selected) {
                setStatus(selected)
              }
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
      </FieldGroup>

      {submitError ? (
        <Alert variant="destructive">
          <AlertCircle aria-hidden="true" />
          <AlertTitle>Could not create ticket</AlertTitle>
          <AlertDescription>{submitError}</AlertDescription>
        </Alert>
      ) : null}

      <DialogFooter className="sm:items-center">
        <span className="hidden items-center gap-1.5 text-xs text-muted-foreground sm:mr-auto sm:inline-flex">
          <KbdGroup>
            <Kbd>⌘</Kbd>
            <Kbd>↵</Kbd>
          </KbdGroup>
          <span>to create</span>
        </span>
        <DialogClose
          render={
            <Button type="button" variant="ghost" disabled={isSubmitting} />
          }
        >
          Cancel
        </DialogClose>
        <Button type="submit" disabled={isSubmitting}>
          {isSubmitting ? (
            <Spinner data-icon="inline-start" aria-hidden="true" />
          ) : null}
          {isSubmitting ? "Creating…" : "Create ticket"}
        </Button>
      </DialogFooter>
    </form>
  )
}

export function CreateTicketDialog({
  open,
  formKey,
  defaultStatus,
  isSubmitting,
  submitError,
  onOpenChange,
  onSubmit,
  onClearSubmitError,
}: CreateTicketDialogProps) {
  function handleOpenChange(nextOpen: boolean) {
    if (!nextOpen && isSubmitting) {
      return
    }
    onOpenChange(nextOpen)
  }

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-lg" showCloseButton={!isSubmitting}>
        <DialogHeader>
          <DialogTitle>New ticket</DialogTitle>
        </DialogHeader>
        <CreateTicketForm
          key={formKey}
          defaultStatus={defaultStatus}
          isSubmitting={isSubmitting}
          submitError={submitError}
          onSubmit={onSubmit}
          onClearSubmitError={onClearSubmitError}
        />
      </DialogContent>
    </Dialog>
  )
}
