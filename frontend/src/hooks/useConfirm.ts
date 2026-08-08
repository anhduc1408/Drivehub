import { useState } from 'react';

// ============================================================
// CONFIRM DIALOG HOOK
// ============================================================

interface ConfirmState {
  open: boolean;
  title: string;
  message: string;
  onConfirm: () => void;
  variant?: 'danger' | 'warning' | 'info' | 'default';
  confirmLabel?: string;
  cancelLabel?: string;
}

const DEFAULT_STATE: ConfirmState = {
  open: false,
  title: '',
  message: '',
  onConfirm: () => {},
};

export function useConfirm() {
  const [state, setState] = useState<ConfirmState>(DEFAULT_STATE);
  const [loading, setLoading] = useState(false);

  function confirm(options: Omit<ConfirmState, 'open'>) {
    setState({ ...options, open: true });
  }

  function close() {
    setState(DEFAULT_STATE);
    setLoading(false);
  }

  async function handleConfirm() {
    setLoading(true);
    try {
      await state.onConfirm();
    } finally {
      close();
    }
  }

  return {
    confirmProps: {
      open: state.open,
      onClose: close,
      onConfirm: handleConfirm,
      title: state.title,
      message: state.message,
      variant: state.variant,
      confirmLabel: state.confirmLabel,
      cancelLabel: state.cancelLabel,
      loading,
    },
    confirm,
  };
}
