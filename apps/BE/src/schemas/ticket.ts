import { z } from "@hono/zod-openapi"

import { LabelSchema } from "./label.js"

export const TicketStatusSchema = z
  .enum(["TODO", "IN_PROGRESS", "DONE"])
  .openapi("TicketStatus")

export const TicketPositionSchema = z
  .string()
  .min(1)
  .regex(/^[0-9a-z]+$/, "Position must be a base-36 fractional index key")
  .openapi({ example: "i0" })

export const TicketIdParamsSchema = z
  .object({
    id: z
      .string()
      .min(1)
      .openapi({
        param: { name: "id", in: "path" },
        example: "seed-ticket-1",
      }),
  })
  .openapi("TicketIdParams")

const TicketTitleSchema = z
  .string()
  .trim()
  .min(1, "Title is required")
  .max(200, "Title must be 200 characters or fewer")

const OptionalTicketDescriptionSchema = z
  .string()
  .trim()
  .max(5000, "Description must be 5000 characters or fewer")
  .nullable()
  .openapi({
    example:
      "Allow creating tickets with title, optional description, and status",
  })
  .transform((value) => value || null)
  .optional()

export const CreateTicketSchema = z
  .object({
    title: TicketTitleSchema.openapi({ example: "Add ticket creation dialog" }),
    description: OptionalTicketDescriptionSchema,
    status: TicketStatusSchema.default("TODO"),
  })
  .openapi("CreateTicket")

export const MoveTicketSchema = z
  .object({
    status: TicketStatusSchema,
    position: TicketPositionSchema,
  })
  .openapi("MoveTicket")

export const UpdateTicketSchema = z
  .object({
    title: TicketTitleSchema.optional().openapi({
      example: "Refine ticket editing modal",
    }),
    description: OptionalTicketDescriptionSchema,
    status: TicketStatusSchema.optional(),
  })
  .refine(
    (data) =>
      data.title !== undefined ||
      data.description !== undefined ||
      data.status !== undefined,
    { message: "At least one field must be provided" }
  )
  .openapi("UpdateTicket")

export const ErrorResponseSchema = z
  .object({
    error: z.string().openapi({ example: "Ticket not found" }),
  })
  .openapi("ErrorResponse")

export const TicketSchema = z
  .object({
    id: z.string().openapi({ example: "seed-ticket-1" }),
    title: z.string().openapi({ example: "Set up Kanban board layout" }),
    description: z
      .string()
      .nullable()
      .openapi({ example: "Render Todo, In Progress, and Done columns" }),
    status: TicketStatusSchema,
    position: TicketPositionSchema,
    labels: z.array(LabelSchema),
    createdAt: z.iso
      .datetime()
      .openapi({ example: "2026-11-29T12:00:00.000Z" }),
    updatedAt: z.iso
      .datetime()
      .openapi({ example: "2026-11-29T12:00:00.000Z" }),
  })
  .openapi("Ticket")

export type TicketStatus = z.infer<typeof TicketStatusSchema>
export type CreateTicket = z.infer<typeof CreateTicketSchema>
export type MoveTicket = z.infer<typeof MoveTicketSchema>
export type UpdateTicket = z.infer<typeof UpdateTicketSchema>
export type Ticket = z.infer<typeof TicketSchema>
