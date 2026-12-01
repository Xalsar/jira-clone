import { beforeEach, describe, expect, it } from "vitest"

import { useCreateTicketStore } from "./create-ticket-store"

describe("useCreateTicketStore", () => {
  beforeEach(() => {
    useCreateTicketStore.setState({
      isOpen: false,
      defaultStatus: "TODO",
    })
  })

  it("opens with default TODO status", () => {
    useCreateTicketStore.getState().open()

    expect(useCreateTicketStore.getState()).toMatchObject({
      isOpen: true,
      defaultStatus: "TODO",
    })
  })

  it("opens with a targeted column status and closes cleanly", () => {
    useCreateTicketStore.getState().open("IN_PROGRESS")

    expect(useCreateTicketStore.getState()).toMatchObject({
      isOpen: true,
      defaultStatus: "IN_PROGRESS",
    })

    useCreateTicketStore.getState().close()

    expect(useCreateTicketStore.getState().isOpen).toBe(false)
    expect(useCreateTicketStore.getState().defaultStatus).toBe("IN_PROGRESS")
  })
})
