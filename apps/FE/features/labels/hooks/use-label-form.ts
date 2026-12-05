import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import { z } from "zod"

import { LABEL_COLORS } from "@/lib/label-colors"
import { LABEL_NAME_MAX_LENGTH } from "@/lib/labels"
import type { LabelColor } from "@/src/lib/api/generated/model"

const LABEL_COLOR_VALUES = LABEL_COLORS.map((color) => color.value) as [
  LabelColor,
  ...LabelColor[],
]

export const labelFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Give the label a name.")
    .max(
      LABEL_NAME_MAX_LENGTH,
      `Name must be ${LABEL_NAME_MAX_LENGTH} characters or fewer.`
    ),
  color: z.enum(LABEL_COLOR_VALUES),
})

export type LabelFormValues = z.infer<typeof labelFormSchema>

export const EMPTY_LABEL_FORM: LabelFormValues = { name: "", color: "GRAY" }

/** Name + color form state for creating or editing a label. */
export function useLabelForm() {
  return useForm<LabelFormValues>({
    resolver: zodResolver(labelFormSchema),
    defaultValues: EMPTY_LABEL_FORM,
  })
}

export type LabelFormApi = ReturnType<typeof useLabelForm>
