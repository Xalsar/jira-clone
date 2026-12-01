"use client"

import { type KeyboardEvent, useEffect } from "react"
import { zodResolver } from "@hookform/resolvers/zod"
import { AlertCircle } from "lucide-react"
import { Controller, useForm } from "react-hook-form"
import { z } from "zod"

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
import { BOARD_COLUMNS } from "@/lib/ticket-columns"
import { cn } from "@/lib/utils"
import type { CreateTicket, TicketStatus } from "@/src/lib/api/generated/model"

const createTicketFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(1, "Enter a title before creating the ticket.")
    .max(200, "Title must be 200 characters or fewer."),
  description: z
    .string()
    .trim()
    .max(5000, "Description must be 5000 characters or fewer."),
  status: z.enum(["TODO", "IN_PROGRESS", "DONE"]),
})

type CreateTicketFormValues = z.infer<typeof createTicketFormSchema>

export interface CreateTicketDialogProps {
  open: boolean
  defaultStatus: TicketStatus
  isSubmitting: boolean
  submitError: string | null
  onOpenChange: (open: boolean) => void
  onSubmit: (input: CreateTicket) => Promise<void>
  onClearSubmitError: () => void
}

export function CreateTicketDialog({
  open,
  defaultStatus,
  isSubmitting,
  submitError,
  onOpenChange,
  onSubmit,
  onClearSubmitError,
}: CreateTicketDialogProps) {
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CreateTicketFormValues>({
    resolver: zodResolver(createTicketFormSchema),
    defaultValues: {
      title: "",
      description: "",
      status: defaultStatus,
    },
  })

  useEffect(() => {
    if (open) {
      reset({
        title: "",
        description: "",
        status: defaultStatus,
      })
    }
  }, [open, defaultStatus, reset])

  function handleClearSubmitError() {
    if (submitError) {
      onClearSubmitError()
    }
  }

  async function handleValidSubmit(values: CreateTicketFormValues) {
    if (isSubmitting) {
      return
    }

    await onSubmit({
      title: values.title,
      description: values.description.length > 0 ? values.description : null,
      status: values.status,
    })
  }

  function handleFormKeyDown(event: KeyboardEvent<HTMLFormElement>) {
    if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
      event.preventDefault()
      if (!isSubmitting) {
        void handleSubmit(handleValidSubmit)()
      }
    }
  }

  function handleDialogOpenChange(nextOpen: boolean) {
    if (!nextOpen && isSubmitting) {
      return
    }
    onOpenChange(nextOpen)
  }

  return (
    <Dialog open={open} onOpenChange={handleDialogOpenChange}>
      <DialogContent className="sm:max-w-lg" showCloseButton={!isSubmitting}>
        <DialogHeader>
          <DialogTitle>New ticket</DialogTitle>
        </DialogHeader>

        <form
          onSubmit={(event) => {
            void handleSubmit(handleValidSubmit)(event)
          }}
          onKeyDown={handleFormKeyDown}
          noValidate
          className="flex flex-col gap-5"
        >
          <FieldGroup>
            <Field data-invalid={Boolean(errors.title) || undefined}>
              <FieldLabel htmlFor="ticket-title">Title</FieldLabel>
              <Input
                id="ticket-title"
                autoFocus
                maxLength={200}
                disabled={isSubmitting}
                placeholder="What needs to be done?"
                aria-invalid={Boolean(errors.title) || undefined}
                aria-describedby={
                  errors.title ? "ticket-title-error" : undefined
                }
                {...register("title", {
                  onChange: handleClearSubmitError,
                })}
              />
              {errors.title ? (
                <FieldError id="ticket-title-error">
                  {errors.title.message}
                </FieldError>
              ) : null}
            </Field>

            <Field data-invalid={Boolean(errors.description) || undefined}>
              <FieldLabel htmlFor="ticket-description">
                Description{" "}
                <span className="font-normal text-muted-foreground">
                  (optional)
                </span>
              </FieldLabel>
              <Textarea
                id="ticket-description"
                rows={3}
                maxLength={5000}
                disabled={isSubmitting}
                placeholder="Add context, acceptance criteria, or links..."
                aria-invalid={Boolean(errors.description) || undefined}
                aria-describedby={
                  errors.description ? "ticket-description-error" : undefined
                }
                {...register("description", {
                  onChange: handleClearSubmitError,
                })}
              />
              {errors.description ? (
                <FieldError id="ticket-description-error">
                  {errors.description.message}
                </FieldError>
              ) : null}
            </Field>

            <Field>
              <FieldTitle id="ticket-status-label">Column</FieldTitle>
              <Controller
                name="status"
                control={control}
                render={({ field }) => (
                  <ToggleGroup
                    aria-labelledby="ticket-status-label"
                    variant="outline"
                    spacing={2}
                    disabled={isSubmitting}
                    value={[field.value]}
                    onValueChange={(nextValue) => {
                      const selected = nextValue[0] as TicketStatus | undefined
                      if (selected) {
                        field.onChange(selected)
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
                )}
              />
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
      </DialogContent>
    </Dialog>
  )
}
