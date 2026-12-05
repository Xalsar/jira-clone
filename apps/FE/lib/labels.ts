import type { Label, Ticket } from "@/src/lib/api/generated/model"

export const LABEL_NAME_MAX_LENGTH = 32

export function sortLabelsByName<T extends Pick<Label, "id" | "name">>(
  labels: T[]
): T[] {
  return [...labels].sort(
    (a, b) => a.name.localeCompare(b.name) || a.id.localeCompare(b.id)
  )
}

export function isLabelNameTaken(
  labels: Pick<Label, "id" | "name">[],
  name: string,
  exceptId?: string
): boolean {
  const wanted = name.trim().toLowerCase()
  return labels.some(
    (label) => label.id !== exceptId && label.name.toLowerCase() === wanted
  )
}

/** Tickets carrying at least one of `labelIds`; every ticket when none are chosen. */
export function filterTicketsByLabels(
  tickets: Ticket[],
  labelIds: string[]
): Ticket[] {
  if (labelIds.length === 0) {
    return tickets
  }
  const wanted = new Set(labelIds)
  return tickets.filter((ticket) =>
    ticket.labels.some((label) => wanted.has(label.id))
  )
}

/** Applies a renamed / recolored label to every ticket that carries it. */
export function replaceLabelOnTickets(
  tickets: Ticket[],
  updated: Label
): Ticket[] {
  return tickets.map((ticket) =>
    ticket.labels.some((label) => label.id === updated.id)
      ? {
          ...ticket,
          labels: sortLabelsByName(
            ticket.labels.map((label) =>
              label.id === updated.id
                ? { id: updated.id, name: updated.name, color: updated.color }
                : label
            )
          ),
        }
      : ticket
  )
}

export function removeLabelFromTickets(
  tickets: Ticket[],
  labelId: string
): Ticket[] {
  return tickets.map((ticket) =>
    ticket.labels.some((label) => label.id === labelId)
      ? {
          ...ticket,
          labels: ticket.labels.filter((label) => label.id !== labelId),
        }
      : ticket
  )
}
