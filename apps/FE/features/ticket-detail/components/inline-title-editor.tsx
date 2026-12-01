"use client"

import { type KeyboardEvent, useRef, useState } from "react"
import { Pencil } from "lucide-react"

import { DialogTitle } from "@/components/ui/dialog"
import { Field, FieldError } from "@/components/ui/field"
import { Input } from "@/components/ui/input"

export interface InlineTitleEditorProps {
  title: string
  isEditing: boolean
  isSaving: boolean
  onStartEdit: () => void
  onCancelEdit: () => void
  onSave: (nextTitle: string) => Promise<boolean>
  onClearSaveError: () => void
}

interface TitleInputProps {
  initialTitle: string
  isSaving: boolean
  onCancelEdit: () => void
  onSave: (nextTitle: string) => Promise<boolean>
  onClearSaveError: () => void
}

function TitleInput({
  initialTitle,
  isSaving,
  onCancelEdit,
  onSave,
  onClearSaveError,
}: TitleInputProps) {
  const [draft, setDraft] = useState(initialTitle)
  const [validationError, setValidationError] = useState<string | null>(null)
  const isCancellingRef = useRef(false)
  const inputRef = useRef<HTMLInputElement>(null)

  async function commitDraft() {
    if (isSaving) {
      return
    }

    const trimmed = draft.trim()
    if (!trimmed) {
      setValidationError("Title cannot be empty.")
      inputRef.current?.focus()
      return
    }

    if (trimmed === initialTitle) {
      onCancelEdit()
      return
    }

    await onSave(trimmed)
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter") {
      event.preventDefault()
      event.currentTarget.blur()
      return
    }

    if (event.key === "Escape") {
      event.preventDefault()
      event.stopPropagation()
      isCancellingRef.current = true
      onCancelEdit()
    }
  }

  function handleBlur() {
    if (isCancellingRef.current) {
      return
    }
    void commitDraft()
  }

  return (
    <>
      <DialogTitle className="sr-only">{initialTitle}</DialogTitle>
      <Field data-invalid={Boolean(validationError) || undefined}>
        <Input
          ref={inputRef}
          aria-label="Ticket title"
          autoFocus
          maxLength={200}
          disabled={isSaving}
          value={draft}
          aria-invalid={Boolean(validationError) || undefined}
          aria-describedby={
            validationError ? "edit-ticket-title-error" : undefined
          }
          className="font-heading text-base font-medium"
          onChange={(event) => {
            setDraft(event.target.value)
            if (validationError) {
              setValidationError(null)
            }
            onClearSaveError()
          }}
          onKeyDown={handleKeyDown}
          onBlur={handleBlur}
        />
        {validationError ? (
          <FieldError id="edit-ticket-title-error">
            {validationError}
          </FieldError>
        ) : null}
      </Field>
    </>
  )
}

export function InlineTitleEditor({
  title,
  isEditing,
  isSaving,
  onStartEdit,
  onCancelEdit,
  onSave,
  onClearSaveError,
}: InlineTitleEditorProps) {
  if (isEditing) {
    return (
      <TitleInput
        initialTitle={title}
        isSaving={isSaving}
        onCancelEdit={onCancelEdit}
        onSave={onSave}
        onClearSaveError={onClearSaveError}
      />
    )
  }

  return (
    <DialogTitle render={<div />}>
      <button
        type="button"
        disabled={isSaving}
        title="Click to edit title"
        onClick={onStartEdit}
        className="group -mx-2 -my-1 flex w-[calc(100%+1rem)] items-start justify-between gap-2 rounded-lg px-2 py-1 text-left transition-colors hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:pointer-events-none disabled:opacity-60"
      >
        <span className="leading-snug">{title}</span>
        <Pencil
          aria-hidden="true"
          className="mt-0.5 size-3.5 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
        />
      </button>
    </DialogTitle>
  )
}
