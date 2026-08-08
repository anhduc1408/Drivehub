import { AlertTriangle, HelpCircle, Info, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';
import { Button } from './Button';
import { Modal } from './Modal';
import { ReactNode } from 'react';

// ============================================================
// CONFIRM DIALOG COMPONENT
// ============================================================

type ConfirmVariant = 'danger' | 'warning' | 'info' | 'default';

interface ConfirmDialogProps {
  open: boolean;
  onClose: () => void;
  onConfirm: () => void;
  title: string;
  message: ReactNode;
  variant?: ConfirmVariant;
  confirmLabel?: string;
  cancelLabel?: string;
  loading?: boolean;
}

const variantConfig: Record<
  ConfirmVariant,
  {
    icon: React.ReactNode;
    iconBg: string;
    confirmVariant: 'primary' | 'error' | 'warning';
  }
> = {
  danger: {
    icon: <Trash2 size={22} />,
    iconBg: 'bg-red-100 text-red-600',
    confirmVariant: 'error',
  },
  warning: {
    icon: <AlertTriangle size={22} />,
    iconBg: 'bg-amber-100 text-amber-600',
    confirmVariant: 'warning',
  },
  info: {
    icon: <Info size={22} />,
    iconBg: 'bg-blue-100 text-primary',
    confirmVariant: 'primary',
  },
  default: {
    icon: <HelpCircle size={22} />,
    iconBg: 'bg-neutral-100 text-neutral-600',
    confirmVariant: 'primary',
  },
};

export function ConfirmDialog({
  open,
  onClose,
  onConfirm,
  title,
  message,
  variant = 'default',
  confirmLabel = 'Xác nhận',
  cancelLabel = 'Hủy',
  loading = false,
}: ConfirmDialogProps) {
  const config = variantConfig[variant];

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="sm"
      showCloseButton={false}
      closeOnOverlayClick={!loading}
    >
      <div className="flex flex-col items-center gap-4 py-2 text-center">
        <div className={cn('flex h-12 w-12 items-center justify-center rounded-full', config.iconBg)}>
          {config.icon}
        </div>

        <div>
          <h3 className="text-base font-semibold text-neutral-900">{title}</h3>
          <p className="mt-1 text-sm text-neutral-500">{message}</p>
        </div>

        <div className="flex w-full gap-3">
          <Button
            variant="outline"
            fullWidth
            onClick={onClose}
            disabled={loading}
          >
            {cancelLabel}
          </Button>
          <Button
            variant={config.confirmVariant}
            fullWidth
            onClick={onConfirm}
            loading={loading}
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </Modal>
  );
}
