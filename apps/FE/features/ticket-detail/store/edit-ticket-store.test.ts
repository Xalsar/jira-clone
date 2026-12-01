import { beforeEach, describe, expect, it } from "vitest"

import { useEditTicketStore } from "./edit-ticket-store"

describe("useEditTicketStore", () => {
  beforeEach(() => {
    useEditTicketStore.setState({ selectedTicketId: null })
  })

  it("opens with the selected ticket id and closes cleanly", () => {
    useEditTicketStore.getState().open("ticket-1")
    expect(useEditTicketStore.getState().selectedTicketId).toBe("ticket-1")

    useEditTicketStore.getState().close()
    expect(useEditTicketStore.getState().selectedTicketId).toBeNull()
  })
})
