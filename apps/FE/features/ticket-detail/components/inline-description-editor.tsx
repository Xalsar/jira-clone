"use client"

import { type KeyboardEvent, type RefObject, useState } from "react"
import { Pencil } from "lucide-react"

import { Button } from "@/components/ui/button"
import { Field, FieldTitle } from "@/components/ui/field"
import { Kbd, KbdGroup } from "@/components/ui/kbd"
import { Spinner } from "@/components/ui/spinner"
import { Textarea } from "@/components/ui/textarea"

function normalizeDescription(value: string): string | null {
  const trimmed = value.trim()
  return trimmed.length > 0 ? trimmed : null
}

export interface InlineDescriptionEditorProps {
  description: string | null
  isEditing: boolean
  isSaving: boolean
  textareaRef?: RefObject<HTMLTextAreaElement | null>
  onStartEdit: () => void
  onCancelEdit: () => void
  onRequestCancel?: () => void
  onDirtyChange?: (isDirty: boolean) => void
  onSave: (nextDescription: string | null) => Promise<boolean>
  onClearSaveError: () => void
}

interface DescriptionTextareaProps {
  initialDescription: string | null
  isSaving: boolean
  textareaRef?: RefObject<HTMLTextAreaElement | null>
  onCancelEdit: () => void
  onRequestCancel?: () => void
  onDirtyChange?: (isDirty: boolean) => void
  onSave: (nextDescription: string | null) => Promise<boolean>
  onClearSaveError: () => void
}

function DescriptionTextarea({
  initialDescription,
  isSaving,
  textareaRef,
  onCancelEdit,
  onRequestCancel,
  onDirtyChange,
  onSave,
  onClearSaveError,
}: DescriptionTextareaProps) {
  const [draft, setDraft] = useState(initialDescription ?? "")

  async function commitDraft() {
    if (isSaving) {
      return
    }

    const nextDescription = normalizeDescription(draft)

    if (nextDescription === initialDescription) {
      onCancelEdit()
      return
    }

    await onSave(nextDescription)
  }

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if ((event.metaKey || event.ctrlKey) && event.key === "Enter") {
      event.preventDefault()
      void commitDraft()
      return
    }

    if (event.key === "Escape") {
      event.preventDefault()
      event.stopPropagation()
      const isDirty = normalizeDescription(draft) !== initialDescription
      if (isDirty && onRequestCancel) {
        onRequestCancel()
      } else {
        onCancelEdit()
      }
    }
  }

  return (
    <div className="flex flex-col gap-2.5">
      <Textarea
        ref={textareaRef}
        aria-label="Ticket description"
        autoFocus
        rows={4}
        maxLength={5000}
        disabled={isSaving}
        placeholder="Add context, acceptance criteria, or links..."
        value={draft}
        onChange={(event) => {
          const nextDraft = event.target.value
          setDraft(nextDraft)
          onDirtyChange?.(
            normalizeDescription(nextDraft) !== initialDescription
          )
          onClearSaveError()
        }}
        onKeyDown={handleKeyDown}
      />
      <div className="flex items-center justify-end gap-2">
        <span className="mr-auto hidden items-center gap-1.5 text-xs text-muted-foreground sm:inline-flex">
          <KbdGroup>
            <Kbd>⌘</Kbd>
            <Kbd>↵</Kbd>
          </KbdGroup>
          <span>to save</span>
        </span>
        <Button
          type="button"
          variant="ghost"
          size="sm"
          disabled={isSaving}
          onClick={onCancelEdit}
        >
          Cancel
        </Button>
        <Button
          type="button"
          size="sm"
          disabled={isSaving}
          onClick={() => {
            void commitDraft()
          }}
        >
          {isSaving ? (
            <Spinner data-icon="inline-start" aria-hidden="true" />
          ) : null}
          {isSaving ? "Saving…" : "Save"}
        </Button>
      </div>
    </div>
  )
}

export function InlineDescriptionEditor({
  description,
  isEditing,
  isSaving,
  textareaRef,
  onStartEdit,
  onCancelEdit,
  onRequestCancel,
  onDirtyChange,
  onSave,
  onClearSaveError,
}: InlineDescriptionEditorProps) {
  return (
    <Field>
      <FieldTitle>Description</FieldTitle>
      {isEditing ? (
        <DescriptionTextarea
          initialDescription={description}
          isSaving={isSaving}
          textareaRef={textareaRef}
          onCancelEdit={onCancelEdit}
          onRequestCancel={onRequestCancel}
          onDirtyChange={onDirtyChange}
          onSave={onSave}
          onClearSaveError={onClearSaveError}
        />
      ) : (
        <button
          type="button"
          aria-label="Edit description"
          disabled={isSaving}
          onClick={onStartEdit}
          className="group -mx-2.5 flex w-[calc(100%+1.25rem)] items-start justify-between gap-2 rounded-lg px-2.5 py-2 text-left transition-colors hover:bg-muted/60 focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:pointer-events-none disabled:opacity-60"
        >
          {description ? (
            <span className="text-sm leading-relaxed whitespace-pre-wrap text-foreground">
              {description}
            </span>
          ) : (
            <span className="text-sm text-muted-foreground">
              Add a description…
            </span>
          )}
          <Pencil
            aria-hidden="true"
            className="mt-0.5 size-3.5 shrink-0 text-muted-foreground opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100"
          />
        </button>
      )}
    </Field>
  )
}
