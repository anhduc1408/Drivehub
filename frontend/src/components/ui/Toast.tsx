import { useEffect } from 'react';
import { CheckCircle2, XCircle, AlertTriangle, Info, X } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useToastStore } from '@/store';
import type { Toast, ToastType } from '@/types';

// ============================================================
// TOAST NOTIFICATION COMPONENT
// ============================================================

const toastConfig: Record<
  ToastType,
  { icon: React.ReactNode; containerClass: string }
> = {
  success: {
    icon: <CheckCircle2 className="text-success-600" size={20} />,
    containerClass: 'bg-surface border-l-4 border-success-500',
  },
  error: {
    icon: <XCircle className="text-error-600" size={20} />,
    containerClass: 'bg-surface border-l-4 border-error-500',
  },
  warning: {
    icon: <AlertTriangle className="text-warning-600" size={20} />,
    containerClass: 'bg-surface border-l-4 border-warning-500',
  },
  info: {
    icon: <Info className="text-info-600" size={20} />,
    containerClass: 'bg-surface border-l-4 border-info-500',
  },
};

// Single Toast Item
function ToastItem({ toast }: { toast: Toast }) {
  const { dismiss } = useToastStore();
  const config = toastConfig[toast.type];

  return (
    <div
      role="alert"
      aria-live="assertive"
      className={cn(
        'flex items-start gap-3 rounded-xl px-4 py-3 shadow-lg',
        'w-full max-w-sm pointer-events-auto',
        'animate-in slide-in-from-right-4 fade-in duration-300',
        config.containerClass,
      )}
    >
      <span className="mt-0.5 shrink-0">{config.icon}</span>

      <div className="flex-1 min-w-0">
        <p className="text-sm font-semibold text-on-surface">{toast.title}</p>
        {toast.message && (
          <p className="mt-0.5 text-xs text-on-surface-variant">{toast.message}</p>
        )}
      </div>

      <button
        onClick={() => dismiss(toast.id)}
        className="ml-2 shrink-0 rounded p-0.5 text-on-surface-variant transition-colors hover:bg-surface-variant hover:text-on-surface"
        aria-label="Đóng thông báo"
      >
        <X size={16} />
      </button>
    </div>
  );
}

// Toast Container
export function ToastContainer() {
  const { toasts } = useToastStore();

  return (
    <div
      aria-label="Notifications"
      className="fixed bottom-4 right-4 z-[100] flex flex-col gap-2 items-end pointer-events-none"
    >
      {toasts.map((toast) => (
        <ToastItem key={toast.id} toast={toast} />
      ))}
    </div>
  );
}
