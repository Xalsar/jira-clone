import { describe, expect, it } from "vitest"

import type { Label, Ticket } from "@/src/lib/api/generated/model"

import {
  filterTicketsByLabels,
  isLabelNameTaken,
  removeLabelFromTickets,
  replaceLabelOnTickets,
  sortLabelsByName,
} from "./labels"

const bug: Label = { id: "l-bug", name: "bug", color: "RED" }
const docs: Label = { id: "l-docs", name: "docs", color: "GRAY" }

function ticket(id: string, labels: Label[]): Ticket {
  return {
    id,
    title: id,
    description: null,
    status: "TODO",
    position: "i0",
    labels,
    createdAt: "2026-11-29T10:00:00.000Z",
    updatedAt: "2026-11-29T10:00:00.000Z",
  }
}

describe("sortLabelsByName", () => {
  it("sorts by name, then id, without mutating the input", () => {
    const input = [docs, bug, { ...bug, id: "l-bug-0" }]
    expect(sortLabelsByName(input).map((label) => label.id)).toEqual([
      "l-bug",
      "l-bug-0",
      "l-docs",
    ])
    expect(input[0]).toBe(docs)
  })
})

describe("isLabelNameTaken", () => {
  it("compares trimmed names case-insensitively, ignoring one id", () => {
    expect(isLabelNameTaken([bug, docs], "  BUG ")).toBe(true)
    expect(isLabelNameTaken([bug, docs], "Bug", "l-bug")).toBe(false)
    expect(isLabelNameTaken([bug, docs], "feature")).toBe(false)
  })
})

describe("filterTicketsByLabels", () => {
  const tickets = [ticket("a", [bug]), ticket("b", [docs]), ticket("c", [])]

  it("returns every ticket when no label is chosen", () => {
    expect(filterTicketsByLabels(tickets, [])).toBe(tickets)
  })

  it("keeps tickets with any of the chosen labels", () => {
    expect(
      filterTicketsByLabels(tickets, ["l-bug"]).map((item) => item.id)
    ).toEqual(["a"])
    expect(
      filterTicketsByLabels(tickets, ["l-bug", "l-docs"]).map((item) => item.id)
    ).toEqual(["a", "b"])
  })
})

describe("replaceLabelOnTickets", () => {
  it("renames the label where it is used and re-sorts that ticket's labels", () => {
    const untouched = ticket("c", [docs])
    const result = replaceLabelOnTickets(
      [ticket("a", [bug, docs]), untouched],
      {
        id: "l-bug",
        name: "zz-defect",
        color: "ORANGE",
      }
    )

    expect(result[0]!.labels).toEqual([
      docs,
      { id: "l-bug", name: "zz-defect", color: "ORANGE" },
    ])
    expect(result[1]).toBe(untouched)
  })
})

describe("removeLabelFromTickets", () => {
  it("drops the label from tickets that have it and leaves others alone", () => {
    const untouched = ticket("b", [docs])
    const result = removeLabelFromTickets(
      [ticket("a", [bug, docs]), untouched],
      "l-bug"
    )

    expect(result[0]!.labels).toEqual([docs])
    expect(result[1]).toBe(untouched)
  })
})
