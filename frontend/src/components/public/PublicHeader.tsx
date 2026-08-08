// src/components/public/PublicHeader.tsx
import { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { ROUTES, ROLE_LABELS, ACCESS_TOKEN_KEY, REFRESH_TOKEN_KEY } from '@/constants';
import { Button } from '@/components/ui';
import { Avatar } from '@/components/ui/Badge';
import { useAuthStore } from '@/store';
import { authService } from '@/services';
import { cn } from '@/lib/utils';
import { Menu, X, Bell, ChevronDown, User, Settings, LogOut, LayoutDashboard } from 'lucide-react';

const NAV_LINKS = [
  { to: ROUTES.COURSE_LIST, label: 'Khóa học' },
  { to: ROUTES.BLOG_LIST, label: 'Góc chia sẻ' },
  { to: ROUTES.CONTACT, label: 'Liên hệ' },
];

export default function PublicHeader() {
  const { isAuthenticated, user, currentActiveRole, roles, clearAuth } = useAuthStore();
  const location = useLocation();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);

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
    <header className="bg-surface/80 backdrop-blur-md fixed top-0 w-full z-50 shadow-sm">
      <div className="flex justify-between items-center px-4 md:px-8 h-20 max-w-7xl mx-auto">
        {/* Logo */}
        <Link to={ROUTES.HOME} className="text-xl font-bold text-primary hover:opacity-80 transition-opacity">
          Trần Long DriveHub
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex gap-8" aria-label="Menu chính">
          {NAV_LINKS.map(({ to, label }) => (
            <Link
              key={to}
              to={to}
              className={`text-sm font-medium transition-colors duration-200 ${location.pathname === to
                  ? 'text-primary font-semibold border-b-2 border-primary pb-0.5'
                  : 'text-on-surface-variant hover:text-secondary'
                }`}
            >
              {label}
            </Link>
          ))}
        </nav>

        {/* Desktop Auth */}
        <div className="hidden md:flex items-center gap-4">
          {isAuthenticated ? (
            <>
              {/* Notifications */}
              <button
                className="relative rounded-lg p-1.5 text-on-surface-variant transition-colors hover:bg-surface-variant"
                aria-label="Thông báo"
              >
                <Bell size={20} />
                <span className="absolute right-1 top-1 h-2 w-2 rounded-full bg-red-500" />
              </button>

              {/* User Menu */}
              <div className="relative">
                <button
                  onClick={() => setUserMenuOpen((o) => !o)}
                  className="flex items-center gap-2 rounded-xl p-1.5 text-sm transition-colors hover:bg-surface-variant"
                  aria-haspopup="true"
                  aria-expanded={userMenuOpen}
                >
                  <Avatar src={user?.avatarUrl} name={user?.fullName || 'N'} size="sm" />
                  <span className="hidden sm:block max-w-32 truncate font-medium text-on-surface-variant">
                    {user?.fullName || user?.email || 'Người dùng'}
                  </span>
                  <ChevronDown size={16} className={cn('text-on-surface-variant transition-transform', userMenuOpen && 'rotate-180')} />
                </button>

                {/* Dropdown */}
                {userMenuOpen && (
                  <>
                    <div
                      className="fixed inset-0 z-40"
                      onClick={() => setUserMenuOpen(false)}
                      aria-hidden="true"
                    />
                    <div className="absolute right-0 top-full z-50 mt-1 w-52 rounded-xl border border-outline-variant/30 bg-surface py-1 shadow-lg">
                      <div className="border-b border-outline-variant/20 px-4 py-3">
                        <p className="text-sm font-semibold text-on-surface truncate">
                          {user?.fullName || 'Người dùng'}
                        </p>
                        <p className="text-xs text-on-surface-variant truncate">{user?.email}</p>
                      </div>

                      <Link
                        to={ROUTES.PROFILE}
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-2 px-4 py-2.5 text-sm text-on-surface transition-colors hover:bg-surface-variant"
                      >
                        <User size={16} className="text-on-surface-variant" />
                        Hồ sơ của tôi
                      </Link>
                      <Link
                        to={ROUTES.SETTINGS}
                        onClick={() => setUserMenuOpen(false)}
                        className="flex items-center gap-2 px-4 py-2.5 text-sm text-on-surface transition-colors hover:bg-surface-variant"
                      >
                        <Settings size={16} className="text-on-surface-variant" />
                        Cài đặt
                      </Link>

                      {roles.some((r) => r !== 'USER') && (
                        <Link
                          to={ROUTES.DASHBOARD}
                          onClick={() => setUserMenuOpen(false)}
                          className="flex items-center gap-2 px-4 py-2.5 text-sm text-on-surface transition-colors hover:bg-surface-variant"
                        >
                          <LayoutDashboard size={16} className="text-on-surface-variant" />
                          Vào Bảng điều khiển
                        </Link>
                      )}

                      <hr className="my-1 border-outline-variant/20" />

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
            </>
          ) : (
            <>
              <Link
                to={ROUTES.LOGIN}
                className="text-sm font-medium text-on-surface-variant hover:text-primary transition-colors duration-200"
              >
                Đăng nhập
              </Link>
              <Link to={ROUTES.REGISTER}>
                <Button variant="primary">Đăng ký ngay</Button>
              </Link>
            </>
          )}
        </div>

        {/* Mobile hamburger */}
        <button
          className="md:hidden p-2 text-on-surface-variant"
          onClick={() => setMobileOpen((v) => !v)}
          aria-label="Mở menu"
          aria-expanded={mobileOpen}
        >
          {mobileOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {/* Mobile menu */}
      {mobileOpen && (
        <div className="md:hidden bg-surface/95 backdrop-blur-md border-t border-outline-variant/30 px-4 py-4 flex flex-col gap-4">
          {NAV_LINKS.map(({ to, label }) => (
            <Link
              key={to}
              to={to}
              onClick={() => setMobileOpen(false)}
              className={`text-sm font-medium py-2 ${location.pathname === to
                  ? 'text-primary font-semibold'
                  : 'text-on-surface-variant'
                }`}
            >
              {label}
            </Link>
          ))}
          <div className="border-t border-outline-variant/30 pt-4 flex flex-col gap-3">
            {isAuthenticated ? (
              <>
                <Link to={ROUTES.PROFILE} onClick={() => setMobileOpen(false)} className="text-sm font-medium text-on-surface-variant py-2">
                  Hồ sơ của tôi
                </Link>
                <Link to={ROUTES.SETTINGS} onClick={() => setMobileOpen(false)} className="text-sm font-medium text-on-surface-variant py-2">
                  Cài đặt
                </Link>
                <button onClick={() => { setMobileOpen(false); handleLogout(); }} className="text-sm font-medium text-red-600 py-2 text-left">
                  Đăng xuất
                </button>
                {roles.some((r) => r !== 'USER') && (
                  <Link to={ROUTES.DASHBOARD} onClick={() => setMobileOpen(false)}>
                    <Button variant="primary" fullWidth>Vào Bảng điều khiển</Button>
                  </Link>
                )}
              </>
            ) : (
              <>
                <Link
                  to={ROUTES.LOGIN}
                  onClick={() => setMobileOpen(false)}
                  className="text-sm font-medium text-on-surface-variant text-center"
                >
                  Đăng nhập
                </Link>
                <Link to={ROUTES.REGISTER} onClick={() => setMobileOpen(false)}>
                  <Button variant="primary" fullWidth>Đăng ký ngay</Button>
                </Link>
              </>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
