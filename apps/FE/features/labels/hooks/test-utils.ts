import { expect, vi } from "vitest"

import type { LabelWithUsage, Ticket } from "@/src/lib/api/generated/model"

export const bugLabel: LabelWithUsage = {
  id: "l-bug",
  name: "bug",
  color: "RED",
  ticketCount: 1,
}

export const docsLabel: LabelWithUsage = {
  id: "l-docs",
  name: "docs",
  color: "GRAY",
  ticketCount: 0,
}

export const labelledTicket: Ticket = {
  id: "t-1",
  title: "Fix login",
  description: null,
  status: "TODO",
  position: "i0",
  labels: [{ id: "l-bug", name: "bug", color: "RED" }],
  createdAt: "2026-11-29T10:00:00.000Z",
  updatedAt: "2026-11-29T10:00:00.000Z",
}

/**
 * A stand-in for SWR's bound `mutate` that applies updaters to `current`
 * and records the results, so tests can assert on the new cache value.
 */
export function cacheMutate<T>(current: T) {
  const results: T[] = []
  const mutate = vi.fn(
    async (updater?: (latest?: T) => T, options?: unknown) => {
      if (typeof updater === "function") {
        expect(options).toEqual({ revalidate: false })
        // Also covers the "cache is empty" branch of every updater.
        updater(undefined)
        results.push(updater(current))
      }
      return undefined
    }
  )
  return { mutate, results }
}
