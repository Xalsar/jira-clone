import { fireEvent, renderHook } from "@testing-library/react"
import { describe, expect, it, vi } from "vitest"

import { useCreateTicketShortcut } from "./use-create-ticket-shortcut"

describe("useCreateTicketShortcut", () => {
  it("triggers when pressing c outside editable fields", () => {
    const onTrigger = vi.fn()
    renderHook(() => useCreateTicketShortcut(true, onTrigger))

    fireEvent.keyDown(window, { key: "c" })
    fireEvent.keyDown(window, { key: "C" })

    expect(onTrigger).toHaveBeenCalledTimes(2)
  })

  it("ignores disabled state, modifier keys, repeat events, other keys, and editable targets", () => {
    const onTrigger = vi.fn()
    const { rerender } = renderHook(
      ({ enabled }) => useCreateTicketShortcut(enabled, onTrigger),
      { initialProps: { enabled: false } }
    )

    fireEvent.keyDown(window, { key: "c" })
    expect(onTrigger).not.toHaveBeenCalled()

    rerender({ enabled: true })

    fireEvent.keyDown(window, { key: "c", metaKey: true })
    fireEvent.keyDown(window, { key: "c", ctrlKey: true })
    fireEvent.keyDown(window, { key: "c", altKey: true })
    fireEvent.keyDown(window, { key: "c", repeat: true })
    fireEvent.keyDown(window, { key: "x" })

    const input = document.createElement("input")
    document.body.appendChild(input)
    fireEvent.keyDown(input, { key: "c" })
    input.remove()

    const textarea = document.createElement("textarea")
    document.body.appendChild(textarea)
    fireEvent.keyDown(textarea, { key: "c" })
    textarea.remove()

    expect(onTrigger).not.toHaveBeenCalled()
  })
})
