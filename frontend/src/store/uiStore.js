/**
 * Zustand store for UI state.
 */

import { create } from 'zustand';

export const useUIStore = create((set) => ({
  sidebarOpen: true,
  activeModal: null,
  toast: null,

  toggleSidebar: () => set((s) => ({ sidebarOpen: !s.sidebarOpen })),
  setSidebarOpen: (open) => set({ sidebarOpen: open }),
  openModal: (id) => set({ activeModal: id }),
  closeModal: () => set({ activeModal: null }),
  showToast: (message, type = 'info') =>
    set({ toast: { message, type, id: Date.now() } }),
  clearToast: () => set({ toast: null }),
}));
