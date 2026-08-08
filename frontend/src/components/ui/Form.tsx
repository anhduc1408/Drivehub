import { type ReactNode, type FormHTMLAttributes } from 'react';
import { cn } from '@/lib/utils';
import { Button } from './Button';

// ============================================================
// FORM WRAPPER COMPONENT
// ============================================================

interface FormProps extends FormHTMLAttributes<HTMLFormElement> {
  children: ReactNode;
  onSubmit: (e: React.FormEvent<HTMLFormElement>) => void;
  className?: string;
  loading?: boolean;
}

export function Form({ children, onSubmit, className, loading = false, ...props }: FormProps) {
  return (
    <form
      onSubmit={onSubmit}
      noValidate
      className={cn(
        'space-y-4 transition-opacity duration-200', 
        loading && 'opacity-70 pointer-events-none',
        className
      )}
      {...props}
    >
      {children}
    </form>
  );
}

// ============================================================
// FORM SECTION
// ============================================================

interface FormSectionProps {
  title?: string;
  description?: string;
  children: ReactNode;
  className?: string;
}

export function FormSection({ title, description, children, className }: FormSectionProps) {
  return (
    <div className={cn('space-y-4', className)}>
      {(title || description) && (
        <div className="pb-1 border-b border-outline-variant">
          {title && <h3 className="text-sm font-semibold text-on-surface">{title}</h3>}
          {description && <p className="text-xs text-on-surface-variant mt-0.5">{description}</p>}
        </div>
      )}
      {children}
    </div>
  );
}

// ============================================================
// FORM ACTIONS
// ============================================================

interface FormActionsProps {
  onCancel?: () => void;
  submitLabel?: string;
  cancelLabel?: string;
  loading?: boolean;
  className?: string;
}

export function FormActions({
  onCancel,
  submitLabel = 'Lưu',
  cancelLabel = 'Hủy',
  loading = false,
  className,
}: FormActionsProps) {
  return (
    <div className={cn('flex items-center justify-end gap-3 pt-4 border-t border-outline-variant', className)}>
      {onCancel && (
        <Button type="button" variant="outline" onClick={onCancel} disabled={loading}>
          {cancelLabel}
        </Button>
      )}
      <Button type="submit" loading={loading}>
        {submitLabel}
      </Button>
    </div>
  );
}

// ============================================================
// FORM ROW - for responsive 2-column layouts
// ============================================================

export function FormRow({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn('grid grid-cols-1 gap-4 sm:grid-cols-2', className)}>
      {children}
    </div>
  );
}
