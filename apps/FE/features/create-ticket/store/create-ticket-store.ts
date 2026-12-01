import { create } from "zustand"

import type { TicketStatus } from "@/src/lib/api/generated/model"

export interface CreateTicketStoreState {
  isOpen: boolean
  defaultStatus: TicketStatus
  open: (status?: TicketStatus) => void
  close: () => void
}

export const useCreateTicketStore = create<CreateTicketStoreState>((set) => ({
  isOpen: false,
  defaultStatus: "TODO",
  open: (status = "TODO") =>
    set({
      isOpen: true,
      defaultStatus: status,
    }),
  close: () => set({ isOpen: false }),
}))
