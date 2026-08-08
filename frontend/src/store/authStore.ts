import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { User, AuthState, UserRole } from '@/types';
import { ACCESS_TOKEN_KEY, REFRESH_TOKEN_KEY, USER_KEY } from '@/constants';

const ROLE_PRIORITY: UserRole[] = ['OWNER', 'MANAGER', 'INSTRUCTOR', 'SALE', 'LEARNER', 'USER', 'GUEST'];

function getHighestPriorityRole(roles: UserRole[]): UserRole {
  if (!roles || roles.length === 0) return 'GUEST';
  for (const role of ROLE_PRIORITY) {
    if (roles.includes(role)) {
      return role;
    }
  }
  return 'GUEST';
}

// ============================================================
// AUTH STORE
// ============================================================

interface AuthStore extends AuthState {
  setAuth: (user: User, accessToken: string, refreshToken?: string) => void;
  clearAuth: () => void;
  switchRole: (role: UserRole) => void;
  hasRole: (...roles: UserRole[]) => boolean;
  isOwner: () => boolean;
  isManager: () => boolean;
  isSale: () => boolean;
  isInstructor: () => boolean;
  isLearner: () => boolean;
}

export const useAuthStore = create<AuthStore>()(
  persist(
    (set, get) => ({
      isAuthenticated: false,
      user: null,
      accessToken: null,
      roles: [],
      currentActiveRole: null,

      setAuth(user: User, accessToken: string, refreshToken?: string) {
        const roles = user.roles.map((r) => r.name) as UserRole[];
        const currentActiveRole = getHighestPriorityRole(roles);
        localStorage.setItem(ACCESS_TOKEN_KEY, accessToken);
        if (refreshToken) {
          localStorage.setItem(REFRESH_TOKEN_KEY, refreshToken);
        }
        localStorage.setItem(USER_KEY, JSON.stringify(user));
        set({ isAuthenticated: true, user, accessToken, roles, currentActiveRole });
      },

      clearAuth() {
        localStorage.removeItem(ACCESS_TOKEN_KEY);
        localStorage.removeItem(REFRESH_TOKEN_KEY);
        localStorage.removeItem(USER_KEY);
        set({ isAuthenticated: false, user: null, accessToken: null, roles: [], currentActiveRole: null });
      },

      switchRole(role: UserRole) {
        set({ currentActiveRole: role });
      },

      hasRole(...roles: UserRole[]) {
        const userRoles = get().roles;
        if (userRoles.includes('OWNER')) return true;
        return roles.some((r) => userRoles.includes(r));
      },

      isOwner: () => get().roles.includes('OWNER'),
      isManager: () => get().roles.includes('MANAGER'),
      isSale: () => get().roles.includes('SALE'),
      isInstructor: () => get().roles.includes('INSTRUCTOR'),
      isLearner: () => get().roles.includes('LEARNER'),
    }),
    {
      name: 'drivehub-auth',
      partialize: (state) => ({
        isAuthenticated: state.isAuthenticated,
        user: state.user,
        accessToken: state.accessToken,
        roles: state.roles,
        currentActiveRole: state.currentActiveRole,
      }),
    },
  ),
);
