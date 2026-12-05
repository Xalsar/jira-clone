"use client"

import type { KeyboardEvent, ReactNode } from "react"
import { Controller, type UseFormReturn } from "react-hook-form"

import { Button } from "@/components/ui/button"
import { DialogFooter, DialogTitle } from "@/components/ui/dialog"
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Kbd, KbdGroup } from "@/components/ui/kbd"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"
import type { Ticket } from "@/src/lib/api/generated/model"

import type { TicketEditFormValues } from "../hooks/use-ticket-edit-form"
import { TicketStatusField } from "./ticket-status-field"

export interface TicketEditFormProps {
  ticket: Ticket
  form: UseFormReturn<TicketEditFormValues>
  isSaving: boolean
  /** Alerts (unsaved changes, save error) shown above the buttons. */
  alerts?: ReactNode
  onSubmit: () => Promise<void>
  onCancel: () => void
  onClearSaveError: () => void
}

export function TicketEditForm({
  ticket,
  form,
  isSaving,
  alerts,
  onSubmit,
  onCancel,
  onClearSaveError,
}: TicketEditFormProps) {
  const {
    register,
    formState: { errors },
  } = form

  function handleKeyDown(event: KeyboardEvent<HTMLFormElement>) {
    if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
      event.preventDefault()
      void onSubmit()
    }
  }

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault()
        void onSubmit()
      }}
      onKeyDown={handleKeyDown}
      noValidate
      className="flex flex-col gap-5"
    >
      <DialogTitle className="sr-only">{ticket.title}</DialogTitle>

      <FieldGroup>
        <Field data-invalid={Boolean(errors.title) || undefined}>
          <FieldLabel htmlFor="edit-ticket-title">Title</FieldLabel>
          <Input
            id="edit-ticket-title"
            autoFocus
            maxLength={200}
            disabled={isSaving}
            aria-invalid={Boolean(errors.title) || undefined}
            aria-describedby={
              errors.title ? "edit-ticket-title-error" : undefined
            }
            {...register("title", { onChange: onClearSaveError })}
          />
          {errors.title ? (
            <FieldError id="edit-ticket-title-error">
              {errors.title.message}
            </FieldError>
          ) : null}
        </Field>

        <Controller
          name="status"
          control={form.control}
          render={({ field }) => (
            <TicketStatusField
              status={field.value}
              disabled={isSaving}
              onChange={(status) => {
                field.onChange(status)
                onClearSaveError()
              }}
            />
          )}
        />

        <Field data-invalid={Boolean(errors.description) || undefined}>
          <FieldLabel htmlFor="edit-ticket-description">Description</FieldLabel>
          <Textarea
            id="edit-ticket-description"
            rows={5}
            maxLength={5000}
            disabled={isSaving}
            placeholder="Add context, acceptance criteria, or links..."
            aria-invalid={Boolean(errors.description) || undefined}
            aria-describedby={
              errors.description ? "edit-ticket-description-error" : undefined
            }
            {...register("description", { onChange: onClearSaveError })}
          />
          {errors.description ? (
            <FieldError id="edit-ticket-description-error">
              {errors.description.message}
            </FieldError>
          ) : null}
        </Field>
      </FieldGroup>

      {alerts}

      <DialogFooter className="sm:items-center">
        <span className="hidden items-center gap-1.5 text-xs text-muted-foreground sm:mr-auto sm:inline-flex">
          <KbdGroup>
            <Kbd>⌘</Kbd>
            <Kbd>↵</Kbd>
          </KbdGroup>
          <span>to save</span>
        </span>
        <Button
          type="button"
          variant="ghost"
          disabled={isSaving}
          onClick={onCancel}
        >
          Cancel
        </Button>
        <Button type="submit" disabled={isSaving}>
          {isSaving ? (
            <Spinner data-icon="inline-start" aria-hidden="true" />
          ) : null}
          {isSaving ? "Saving…" : "Save"}
        </Button>
      </DialogFooter>
    </form>
  )
}
