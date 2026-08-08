import { Navigate, Outlet } from 'react-router-dom';
import { useAuthStore } from '@/store';
import { ROUTES } from '@/constants';
import type { UserRole } from '@/types';

// ============================================================
// PRIVATE ROUTE GUARD - Require authentication
// ============================================================

export function PrivateRoute() {
  const { isAuthenticated } = useAuthStore();

  if (!isAuthenticated) {
    return <Navigate to={ROUTES.LOGIN} replace />;
  }

  return <Outlet />;
}

// ============================================================
// ROLE GUARD - Require specific roles
// ============================================================

interface RoleGuardProps {
  allowedRoles: UserRole[];
  fallback?: React.ReactNode;
  children?: React.ReactNode;
}

export function RoleGuard({ allowedRoles, fallback, children }: RoleGuardProps) {
  const { hasRole } = useAuthStore();

  if (!hasRole(...allowedRoles)) {
    return fallback ? <>{fallback}</> : <Navigate to={ROUTES.FORBIDDEN} replace />;
  }

  return children ? <>{children}</> : <Outlet />;
}

// ============================================================
// PUBLIC ROUTE - Redirect authenticated users
// ============================================================

export function PublicRoute() {
  const { isAuthenticated } = useAuthStore();

  if (isAuthenticated) {
    return <Navigate to={ROUTES.DASHBOARD} replace />;
  }

  return <Outlet />;
}
