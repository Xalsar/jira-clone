import { renderHook } from "@testing-library/react"
import { vi } from "vitest"

import { useLabelForm, type LabelFormApi } from "../hooks/use-label-form"
import type { ManageLabelsSession } from "../hooks/use-manage-labels-session"

/** A real react-hook-form instance for label form tests. */
export function makeLabelForm(): LabelFormApi {
  return renderHook(() => useLabelForm()).result.current
}

/** A ManageLabelsSession with real forms and spies; override what a test needs. */
export function makeSession(
  overrides: {
    create?: Partial<ManageLabelsSession["create"]>
    edit?: Partial<ManageLabelsSession["edit"]>
    remove?: Partial<ManageLabelsSession["remove"]>
    isBusy?: boolean
  } = {}
): ManageLabelsSession {
  return {
    create: {
      form: makeLabelForm(),
      serverError: null,
      isSubmitting: false,
      clearServerError: vi.fn(),
      submit: vi.fn(async () => {}),
      ...overrides.create,
    },
    edit: {
      labelId: null,
      form: makeLabelForm(),
      serverError: null,
      isSubmitting: false,
      clearServerError: vi.fn(),
      start: vi.fn(),
      cancel: vi.fn(),
      submit: vi.fn(async () => {}),
      ...overrides.edit,
    },
    remove: {
      labelId: null,
      error: null,
      isDeleting: false,
      request: vi.fn(),
      cancel: vi.fn(),
      confirm: vi.fn(async () => {}),
      ...overrides.remove,
    },
    isBusy: overrides.isBusy ?? false,
    reset: vi.fn(),
  }
}
