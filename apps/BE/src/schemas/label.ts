import { z } from "@hono/zod-openapi"

export const LABEL_NAME_MAX_LENGTH = 32
export const MAX_LABELS_PER_TICKET = 20

export const LabelColorSchema = z
  .enum([
    "GRAY",
    "RED",
    "ORANGE",
    "AMBER",
    "GREEN",
    "TEAL",
    "BLUE",
    "PURPLE",
    "PINK",
  ])
  .openapi("LabelColor")

export const LabelIdParamsSchema = z
  .object({
    id: z
      .string()
      .min(1)
      .openapi({
        param: { name: "id", in: "path" },
        example: "label-1",
      }),
  })
  .openapi("LabelIdParams")

const LabelNameSchema = z
  .string()
  .trim()
  .min(1, "Name is required")
  .max(
    LABEL_NAME_MAX_LENGTH,
    `Name must be ${LABEL_NAME_MAX_LENGTH} characters or fewer`
  )

export const CreateLabelSchema = z
  .object({
    name: LabelNameSchema.openapi({ example: "bug" }),
    color: LabelColorSchema.default("GRAY"),
  })
  .openapi("CreateLabel")

export const UpdateLabelSchema = z
  .object({
    name: LabelNameSchema.optional().openapi({ example: "needs-review" }),
    color: LabelColorSchema.optional(),
  })
  .refine((data) => data.name !== undefined || data.color !== undefined, {
    message: "At least one field must be provided",
  })
  .openapi("UpdateLabel")

export const SetTicketLabelsSchema = z
  .object({
    labelIds: z
      .array(z.string().min(1))
      .max(
        MAX_LABELS_PER_TICKET,
        `A ticket can have at most ${MAX_LABELS_PER_TICKET} labels`
      )
      .refine((ids) => new Set(ids).size === ids.length, {
        message: "Label ids must be unique",
      })
      .openapi({ example: ["label-1", "label-2"] }),
  })
  .openapi("SetTicketLabels")

export const LabelSchema = z
  .object({
    id: z.string().openapi({ example: "label-1" }),
    name: z.string().openapi({ example: "bug" }),
    color: LabelColorSchema,
  })
  .openapi("Label")

export const LabelWithUsageSchema = LabelSchema.extend({
  ticketCount: z.number().int().nonnegative().openapi({ example: 3 }),
}).openapi("LabelWithUsage")

export type LabelColor = z.infer<typeof LabelColorSchema>
export type CreateLabel = z.infer<typeof CreateLabelSchema>
export type UpdateLabel = z.infer<typeof UpdateLabelSchema>
export type SetTicketLabels = z.infer<typeof SetTicketLabelsSchema>
export type Label = z.infer<typeof LabelSchema>
export type LabelWithUsage = z.infer<typeof LabelWithUsageSchema>
