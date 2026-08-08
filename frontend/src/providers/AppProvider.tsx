import React from 'react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { ToastContainer } from '@/components/ui/Toast';
import { ErrorBoundary } from '@/components/guards/ErrorBoundary';

// ============================================================
// GLOBAL QUERY CLIENT
// ============================================================

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30 * 1000, // 30s cache
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
});

// ============================================================
// APP PROVIDER
// ============================================================

interface AppProviderProps {
  children: React.ReactNode;
}

export function AppProvider({ children }: AppProviderProps) {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        {/* We can add ThemeProvider here later if needed */}
        {children}
        <ToastContainer />
      </QueryClientProvider>
    </ErrorBoundary>
  );
}
