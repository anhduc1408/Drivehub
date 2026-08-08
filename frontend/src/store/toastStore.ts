import { create } from 'zustand';
import type { Toast, ToastType } from '@/types';
import { generateId } from '@/lib/utils';
import { DEFAULT_TOAST_DURATION } from '@/constants';

// ============================================================
// TOAST STORE
// ============================================================

interface ToastStore {
  toasts: Toast[];
  toast: (type: ToastType, title: string, message?: string, duration?: number) => void;
  success: (title: string, message?: string) => void;
  error: (title: string, message?: string) => void;
  warning: (title: string, message?: string) => void;
  info: (title: string, message?: string) => void;
  dismiss: (id: string) => void;
  dismissAll: () => void;
}

export const useToastStore = create<ToastStore>((set, get) => ({
  toasts: [],

  toast(type, title, message, duration = DEFAULT_TOAST_DURATION) {
    const id = generateId();
    const newToast: Toast = { id, type, title, message, duration };
    set((state) => ({ toasts: [...state.toasts, newToast] }));
    if (duration && duration > 0) {
      setTimeout(() => {
        set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) }));
      }, duration);
    }
  },

  success: (title, message) => get().toast('success', title, message),
  error: (title, message) => get().toast('error', title, message),
  warning: (title, message) => get().toast('warning', title, message),
  info: (title, message) => get().toast('info', title, message),

  dismiss(id) {
    set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) }));
  },

  dismissAll() {
    set({ toasts: [] });
  },
}));
