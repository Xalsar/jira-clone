import { Controller } from "react-hook-form"

import { LabelBadge } from "@/components/label-badge"
import { LabelColorPicker } from "@/components/label-color-picker"
import { Button } from "@/components/ui/button"
import { Field, FieldError, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Spinner } from "@/components/ui/spinner"
import { LABEL_NAME_MAX_LENGTH } from "@/lib/labels"

import type { LabelFormApi } from "../hooks/use-label-form"

export interface LabelFormProps {
  id: string
  nameLabel: string
  form: LabelFormApi
  /** An error from the API (e.g. a 409 race), shown under the name. */
  serverError: string | null
  isSubmitting: boolean
  disabled?: boolean
  submitLabel: string
  submittingLabel: string
  placeholder?: string
  autoFocus?: boolean
  onSubmit: () => Promise<void>
  onClearServerError: () => void
  onCancel?: () => void
}

/** Name + color form shared by "New label" and a row's inline edit. */
export function LabelForm({
  id,
  nameLabel,
  form,
  serverError,
  isSubmitting,
  disabled = false,
  submitLabel,
  submittingLabel,
  placeholder,
  autoFocus = false,
  onSubmit,
  onClearServerError,
  onCancel,
}: LabelFormProps) {
  const inputId = `${id}-name`
  const errorId = `${id}-error`
  const isLocked = disabled || isSubmitting
  const error = form.formState.errors.name?.message ?? serverError
  const previewName = form.watch("name").trim()
  const previewColor = form.watch("color")

  return (
    <form
      noValidate
      onSubmit={(event) => {
        event.preventDefault()
        void onSubmit()
      }}
      onKeyDown={(event) => {
        // Escape cancels the inline edit instead of closing the whole dialog.
        if (event.key === "Escape" && onCancel) {
          event.stopPropagation()
          onCancel()
        }
      }}
      className="flex flex-col gap-3"
    >
      <Field data-invalid={error ? true : undefined}>
        <FieldLabel htmlFor={inputId}>{nameLabel}</FieldLabel>
        <div className="flex flex-wrap items-center gap-2">
          <Input
            id={inputId}
            maxLength={LABEL_NAME_MAX_LENGTH}
            placeholder={placeholder}
            autoFocus={autoFocus}
            autoComplete="off"
            disabled={isLocked}
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? errorId : undefined}
            className="min-w-0 flex-1 basis-40"
            {...form.register("name", { onChange: onClearServerError })}
          />
          <LabelBadge
            name={previewName || "preview"}
            color={previewColor}
            className="max-w-40"
          />
        </div>
        {error ? <FieldError id={errorId}>{error}</FieldError> : null}
      </Field>

      <div className="flex flex-wrap items-center justify-between gap-2">
        <Controller
          control={form.control}
          name="color"
          render={({ field }) => (
            <LabelColorPicker
              value={field.value}
              onChange={field.onChange}
              disabled={isLocked}
            />
          )}
        />
        <div className="ml-auto flex items-center gap-2">
          {onCancel ? (
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={isSubmitting}
              onClick={onCancel}
            >
              Cancel
            </Button>
          ) : null}
          <Button type="submit" size="sm" disabled={isLocked}>
            {isSubmitting ? (
              <Spinner data-icon="inline-start" aria-hidden="true" />
            ) : null}
            {isSubmitting ? submittingLabel : submitLabel}
          </Button>
        </div>
      </div>
    </form>
  )
}
