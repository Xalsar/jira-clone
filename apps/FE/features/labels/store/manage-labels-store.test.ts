import { beforeEach, describe, expect, it } from "vitest"

import { useManageLabelsStore } from "./manage-labels-store"

describe("useManageLabelsStore", () => {
  beforeEach(() => {
    useManageLabelsStore.setState({ isOpen: false })
  })

  it("opens and closes", () => {
    useManageLabelsStore.getState().open()
    expect(useManageLabelsStore.getState().isOpen).toBe(true)

    useManageLabelsStore.getState().close()
    expect(useManageLabelsStore.getState().isOpen).toBe(false)
  })
})
