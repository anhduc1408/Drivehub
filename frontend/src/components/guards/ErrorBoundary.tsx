import React from 'react';
import { ErrorBoundary as ReactErrorBoundary, FallbackProps } from 'react-error-boundary';
import { Button } from '@/components/ui';
import { AlertCircle, RefreshCw } from 'lucide-react';

// ============================================================
// ERROR BOUNDARY FALLBACK
// ============================================================

function ErrorFallback({ error, resetErrorBoundary }: FallbackProps) {
  return (
    <div className="flex min-h-[400px] flex-col items-center justify-center p-6 text-center">
      <div className="mb-4 rounded-full bg-red-100 p-3">
        <AlertCircle size={32} className="text-red-600" />
      </div>
      <h2 className="mb-2 text-xl font-bold text-neutral-900">Đã xảy ra lỗi hệ thống cục bộ</h2>
      <p className="mb-6 max-w-md text-sm text-neutral-500">
        Rất tiếc, ứng dụng gặp sự cố ngoài ý muốn. Vui lòng thử tải lại trang hoặc báo cáo nếu lỗi vẫn tiếp diễn.
      </p>
      
      {/* Optional: Show error details in development */}
      {import.meta.env.DEV && (
        <pre className="mb-6 max-w-2xl overflow-auto rounded-xl bg-neutral-100 p-4 text-left text-xs text-red-600">
          {error instanceof Error ? error.message : String(error)}
        </pre>
      )}

      <Button
        onClick={resetErrorBoundary}
        leftIcon={<RefreshCw size={18} />}
        variant="primary"
      >
        Tải lại trang
      </Button>
    </div>
  );
}

// ============================================================
// ERROR BOUNDARY COMPONENT
// ============================================================

interface ErrorBoundaryProps {
  children: React.ReactNode;
}

export function ErrorBoundary({ children }: ErrorBoundaryProps) {
  return (
    <ReactErrorBoundary
      FallbackComponent={ErrorFallback}
      onReset={() => {
        // Reset the state of your app so the error doesn't happen again
        window.location.reload();
      }}
    >
      {children}
    </ReactErrorBoundary>
  );
}
