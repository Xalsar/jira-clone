import { beforeEach, describe, expect, it } from "vitest"

import { useCreateTicketStore } from "./create-ticket-store"

describe("useCreateTicketStore", () => {
  beforeEach(() => {
    useCreateTicketStore.setState({
      isOpen: false,
      defaultStatus: "TODO",
      openCount: 0,
    })
  })

  it("opens with default TODO status and increments openCount", () => {
    useCreateTicketStore.getState().open()

    expect(useCreateTicketStore.getState()).toMatchObject({
      isOpen: true,
      defaultStatus: "TODO",
      openCount: 1,
    })
  })

  it("opens with a targeted column status and closes cleanly", () => {
    useCreateTicketStore.getState().open("IN_PROGRESS")

    expect(useCreateTicketStore.getState()).toMatchObject({
      isOpen: true,
      defaultStatus: "IN_PROGRESS",
      openCount: 1,
    })

    useCreateTicketStore.getState().close()

    expect(useCreateTicketStore.getState().isOpen).toBe(false)
    expect(useCreateTicketStore.getState().defaultStatus).toBe("IN_PROGRESS")
  })
})
