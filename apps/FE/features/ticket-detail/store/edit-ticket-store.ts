import { create } from "zustand"

export interface EditTicketStoreState {
  selectedTicketId: string | null
  open: (ticketId: string) => void
  close: () => void
}

export const useEditTicketStore = create<EditTicketStoreState>((set) => ({
  selectedTicketId: null,
  open: (ticketId) => set({ selectedTicketId: ticketId }),
  close: () => set({ selectedTicketId: null }),
}))
