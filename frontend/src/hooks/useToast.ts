import { useCallback } from 'react';
import { useToastStore } from '@/store';

// ============================================================
// TOAST HOOK - Convenience wrapper
// ============================================================

export function useToast() {
  const { toast, success, error, warning, info, dismiss, dismissAll } = useToastStore();

  return {
    toast,
    success: useCallback(success, [success]),
    error: useCallback(error, [error]),
    warning: useCallback(warning, [warning]),
    info: useCallback(info, [info]),
    dismiss,
    dismissAll,
  };
}
