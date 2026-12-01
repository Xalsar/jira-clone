import { z } from "@hono/zod-openapi"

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

export const MoveTicketSchema = z
  .object({
    status: TicketStatusSchema,
    position: TicketPositionSchema,
  })
  .openapi("MoveTicket")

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
    createdAt: z.iso
      .datetime()
      .openapi({ example: "2026-11-29T12:00:00.000Z" }),
    updatedAt: z.iso
      .datetime()
      .openapi({ example: "2026-11-29T12:00:00.000Z" }),
  })
  .openapi("Ticket")

export type TicketStatus = z.infer<typeof TicketStatusSchema>
export type MoveTicket = z.infer<typeof MoveTicketSchema>
export type Ticket = z.infer<typeof TicketSchema>
