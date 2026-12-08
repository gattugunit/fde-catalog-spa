import { create } from "zustand";

export type ToastKind = "success" | "error";

export interface Toast {
  id: number;
  kind: ToastKind;
  message: string;
}

interface ToastState {
  toasts: Toast[];
  show: (kind: ToastKind, message: string) => number;
  dismiss: (id: number) => void;
}

/** Success toasts hide themselves; errors stay until dismissed (WCAG 2.2.1). */
export const SUCCESS_TOAST_MS = 5000;

let nextId = 1;

export const useToastStore = create<ToastState>()((set, get) => ({
  toasts: [],

  show: (kind, message) => {
    const id = nextId++;
    set({ toasts: [...get().toasts, { id, kind, message }] });
    if (kind === "success") {
      setTimeout(() => get().dismiss(id), SUCCESS_TOAST_MS);
    }
    return id;
  },

  dismiss: (id) => set({ toasts: get().toasts.filter((t) => t.id !== id) }),
}));

/**
 * Call from anywhere: components, mutation callbacks, plain functions. Like
 * Android's Toast.makeText(), no hook or context needed at the call site.
 */
export const toast = {
  success: (message: string) =>
    useToastStore.getState().show("success", message),
  error: (message: string) => useToastStore.getState().show("error", message),
};
