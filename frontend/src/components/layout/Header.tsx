import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Menu, LogOut, User, ChevronDown, Settings, RefreshCw, Home } from 'lucide-react';
import { cn } from '@/lib/utils';
import { useAuthStore } from '@/store';
import { authService } from '@/services';
import { Avatar } from '@/components/ui/Badge';
import { ROUTES, ACCESS_TOKEN_KEY, REFRESH_TOKEN_KEY, ROLE_LABELS } from '@/constants';
import type { UserRole } from '@/types';
import { NotificationDropdown } from './NotificationDropdown';

// ============================================================
// HEADER COMPONENT
// ============================================================

interface HeaderProps {
  onMenuClick: () => void;
}

export function Header({ onMenuClick }: HeaderProps) {
  const navigate = useNavigate();
  const { user, roles, currentActiveRole, switchRole, clearAuth } = useAuthStore();
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const [roleMenuOpen, setRoleMenuOpen] = useState(false);

  function handleRoleSwitch(role: UserRole) {
    switchRole(role);
    setRoleMenuOpen(false);
    navigate(`/dashboard/${role.toLowerCase()}`);
  }

  async function handleLogout() {
    try {
      const accessToken = localStorage.getItem(ACCESS_TOKEN_KEY);
      const refreshToken = localStorage.getItem(REFRESH_TOKEN_KEY);
      if (accessToken && refreshToken) {
        await authService.logout(accessToken, refreshToken);
      }
    } catch {
      // ignore
    } finally {
      clearAuth();
      navigate(ROUTES.LOGIN);
    }
  }

  return (
    <header className="flex h-16 shrink-0 items-center justify-between border-b border-neutral-200 bg-surface px-4 sm:px-6">
      {/* Left: Hamburger + Breadcrumb placeholder */}
      <div className="flex items-center gap-3">
        <button
          onClick={onMenuClick}
          className="rounded-lg p-1.5 text-neutral-500 transition-colors hover:bg-neutral-100 lg:hidden"
          aria-label="Mở menu"
        >
          <Menu size={22} />
        </button>
      </div>

      {/* Right: Actions */}
      <div className="flex items-center gap-2">
        {/* Back to Home */}
        <Link
          to={ROUTES.HOME}
          className="relative rounded-lg p-1.5 text-neutral-500 transition-colors hover:bg-neutral-100 hidden sm:block"
          title="Về trang chủ"
          aria-label="Về trang chủ"
        >
          <Home size={20} />
        </Link>

        {/* Notifications */}
        <NotificationDropdown />

        {/* Role Switcher */}
        {roles.length > 1 && (
          <div className="relative">
            <button
              onClick={() => setRoleMenuOpen((o) => !o)}
              className="flex items-center gap-2 rounded-xl px-3 py-1.5 text-sm font-medium transition-colors hover:bg-neutral-100 border border-neutral-200"
              aria-haspopup="true"
              aria-expanded={roleMenuOpen}
            >
              <RefreshCw size={16} className="text-primary" />
              <span className="hidden sm:inline-block text-neutral-700">
                {currentActiveRole ? ROLE_LABELS[currentActiveRole] : 'Vai trò'}
              </span>
              <ChevronDown size={14} className={cn('text-neutral-500 transition-transform', roleMenuOpen && 'rotate-180')} />
            </button>
            
            {roleMenuOpen && (
              <>
                <div
                  className="fixed inset-0 z-40"
                  onClick={() => setRoleMenuOpen(false)}
                  aria-hidden="true"
                />
                <div className="absolute right-0 top-full z-50 mt-1 w-48 rounded-xl border border-neutral-200 bg-surface py-1 shadow-lg">
                  <div className="px-3 py-2 text-xs font-semibold text-neutral-500 uppercase tracking-wider">
                    Chuyển vai trò
                  </div>
                  {roles.map((role) => (
                    <button
                      key={role}
                      onClick={() => handleRoleSwitch(role)}
                      className={cn(
                        "flex w-full items-center justify-between px-4 py-2 text-sm transition-colors hover:bg-neutral-50",
                        currentActiveRole === role ? "text-primary font-medium bg-primary/5" : "text-neutral-700"
                      )}
                    >
                      {ROLE_LABELS[role] || role}
                      {currentActiveRole === role && (
                        <div className="h-2 w-2 rounded-full bg-primary" />
                      )}
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        )}

        {/* User Menu */}
        <div className="relative">
          <button
            onClick={() => setUserMenuOpen((o) => !o)}
            className="flex items-center gap-2 rounded-xl p-1.5 text-sm transition-colors hover:bg-neutral-100"
            aria-haspopup="true"
            aria-expanded={userMenuOpen}
          >
            <Avatar src={user?.avatarUrl} name={user?.fullName} size="sm" />
            <span className="hidden sm:block max-w-32 truncate font-medium text-neutral-700">
              {user?.fullName || user?.email || 'Người dùng'}
            </span>
            <ChevronDown size={16} className={cn('text-neutral-400 transition-transform', userMenuOpen && 'rotate-180')} />
          </button>

          {/* Dropdown */}
          {userMenuOpen && (
            <>
              <div
                className="fixed inset-0 z-40"
                onClick={() => setUserMenuOpen(false)}
                aria-hidden="true"
              />
              <div className="absolute right-0 top-full z-50 mt-1 w-52 rounded-xl border border-neutral-200 bg-surface py-1 shadow-lg">
                <div className="border-b border-neutral-100 px-4 py-3">
                  <p className="text-sm font-semibold text-neutral-900 truncate">
                    {user?.fullName || 'Người dùng'}
                  </p>
                  <p className="text-xs text-neutral-500 truncate">{user?.email}</p>
                </div>

                <Link
                  to={ROUTES.PROFILE}
                  onClick={() => setUserMenuOpen(false)}
                  className="flex items-center gap-2 px-4 py-2.5 text-sm text-neutral-700 transition-colors hover:bg-neutral-50"
                >
                  <User size={16} className="text-neutral-400" />
                  Hồ sơ của tôi
                </Link>
                <Link
                  to={ROUTES.SETTINGS}
                  onClick={() => setUserMenuOpen(false)}
                  className="flex items-center gap-2 px-4 py-2.5 text-sm text-neutral-700 transition-colors hover:bg-neutral-50"
                >
                  <Settings size={16} className="text-neutral-400" />
                  Cài đặt
                </Link>

                <hr className="my-1 border-neutral-100" />

                <button
                  onClick={handleLogout}
                  className="flex w-full items-center gap-2 px-4 py-2.5 text-sm text-red-600 transition-colors hover:bg-red-50"
                >
                  <LogOut size={16} />
                  Đăng xuất
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
