import { Link, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  Users,
  BookOpen,
  Calendar,
  CalendarCheck,
  CalendarOff,
  UserCheck,
  TrendingUp,
  CreditCard,
  FileText,
  ClipboardList,
  Bell,
  Settings,
  ChevronLeft,
  ChevronRight,
  Car,
  Megaphone,
  HelpCircle,
  BarChart3,
  GraduationCap,
  Star,
  ClipboardCheck,
  BookMarked,
  ScrollText,
  AlertTriangle,
  DollarSign,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useAuthStore } from "@/store";
import { ROUTES } from "@/constants";
import { useGetPendingCancelCount } from "@/hooks";

// ============================================================
// SIDEBAR NAVIGATION
// ============================================================

interface NavItem {
  label: string;
  href: string;
  icon: React.ReactNode;
  roles?: string[];
  badge?: string | number;
}

interface NavGroup {
  label: string;
  items: NavItem[];
  roles?: string[];
}

const NAV_GROUPS: NavGroup[] = [
  {
    label: "Tổng quan",
    items: [
      {
        label: "Dashboard",
        href: ROUTES.DASHBOARD,
        icon: <LayoutDashboard size={20} />,
      },
    ],
  },
  // LEARNER
  {
    label: "Học tập",
    roles: ["LEARNER"],
    items: [
      {
        label: "Hồ sơ & Giấy tờ",
        href: "/learner/profile",
        icon: <FileText size={20} />,
      },
      {
        label: "Lịch sử học",
        href: ROUTES.LEARNER_HISTORY,
        icon: <BookOpen size={20} />,
      },
      {
        label: "Đặt lịch thực hành",
        href: ROUTES.LEARNER_PRACTICAL,
        icon: <CalendarCheck size={20} />,
      },
      {
        label: "Học lý thuyết",
        href: ROUTES.LEARNER_THEORY_STUDY,
        icon: <BookOpen size={20} />,
      },
      {
        label: "Thi thử lý thuyết",
        href: ROUTES.LEARNER_THEORY_TEST,
        icon: <ClipboardCheck size={20} />,
      },
      {
        label: "Đánh giá GV",
        href: ROUTES.LEARNER_FEEDBACK,
        icon: <Star size={20} />,
      },
      {
        label: "Thanh toán & Học phí",
        href: ROUTES.LEARNER_TUITION,
        icon: <CreditCard size={20} />,
      },
      {
        label: "Đơn từ & Yêu cầu",
        href: ROUTES.LEARNER_REQUESTS,
        icon: <FileText size={20} />,
      },
      {
        label: "Góc học viên",
        href: ROUTES.BLOG_LIST,
        icon: <BookOpen size={20} />,
      },
    ],
  },
  // INSTRUCTOR
  {
    label: "Giảng dạy",
    roles: ["INSTRUCTOR"],
    items: [
      {
        label: "Lịch dạy",
        href: ROUTES.INSTRUCTOR_SCHEDULE,
        icon: <Calendar size={20} />,
      },
      {
        label: "Lớp học",
        href: ROUTES.INSTRUCTOR_CLASSES,
        icon: <Users size={20} />,
      },
      {
        label: "Lịch sử DAT",
        href: ROUTES.INSTRUCTOR_DAT,
        icon: <Calendar size={20} />,
      },
      {
        label: "Quản lý Bài viết",
        href: ROUTES.INSTRUCTOR_BLOGS,
        icon: <Megaphone size={20} />,
      },
      // badge được inject động bên dưới qua InstructorNavItems
      {
        label: "Duyệt đơn",
        href: ROUTES.INSTRUCTOR_CANCELLATIONS,
        icon: <ClipboardCheck size={20} />,
      },
      {
        label: "Lịch sử nghỉ khẩn cấp",
        href: ROUTES.INSTRUCTOR_EMERGENCY_HISTORY,
        icon: <AlertTriangle size={20} />,
      },
      {
        label: "Lương của tôi",
        href: ROUTES.INSTRUCTOR_SALARY,
        icon: <DollarSign size={20} />,
      },
    ],
  },
  // SALE
  {
    label: "Kinh doanh",
    roles: ["SALE"],
    items: [
      {
        label: "Khách hàng tiềm năng",
        href: ROUTES.SALE_LEADS,
        icon: <TrendingUp size={20} />,
      },
      {
        label: "Xác thực hồ sơ",
        href: ROUTES.SALE_VERIFICATION,
        icon: <UserCheck size={20} />,
      },
      {
        label: "Quản lý Bài viết",
        href: ROUTES.INSTRUCTOR_BLOGS,
        icon: <Megaphone size={20} />,
      },
      {
        label: "Lương của tôi",
        href: ROUTES.SALE_SALARY,
        icon: <DollarSign size={20} />,
      },
    ],
  },

  {
    label: "Quản lý Đào tạo",
    roles: ["MANAGER"],
    items: [
      {
        label: "Giám sát Hồ sơ",
        href: ROUTES.MANAGER_PROFILES,
        icon: <ClipboardCheck size={20} />,
      },
      {
        label: "Khóa học",
        href: ROUTES.MANAGER_COURSES,
        icon: <BookOpen size={20} />,
      },
      {
        label: "Lớp học",
        href: ROUTES.MANAGER_CLASSES,
        icon: <Users size={20} />,
      },
      {
        label: "Tiến độ đào tạo",
        href: ROUTES.MANAGER_PROGRESS,
        icon: <GraduationCap size={20} />,
      },
      {
        label: "Khám Sức Khỏe",
        href: '/manager/health-checkup',
        icon: <ClipboardCheck size={20} />,
      },
    ],
  },
  {
    label: "Vận hành",
    roles: ["MANAGER"],
    items: [
      {
        label: "Đơn từ/Khiếu nại",
        href: ROUTES.MANAGER_REQUESTS,
        icon: <ClipboardList size={20} />,
      },
      {
        label: "Tài chính",
        href: ROUTES.MANAGER_FINANCE,
        icon: <CreditCard size={20} />,
      },
      {
        label: "Chính sách Lương",
        href: ROUTES.MANAGER_SALARY,
        icon: <DollarSign size={20} />,
      },
      {
        label: "Sân tập & CSVC",
        href: ROUTES.MANAGER_FACILITIES,
        icon: <Car size={20} />,
      },
      {
        label: "Gửi thông báo",
        href: ROUTES.MANAGER_NOTIFICATIONS,
        icon: <Bell size={20} />,
      },
      {
        label: "Lịch nghỉ",
        href: ROUTES.MANAGER_HOLIDAYS,
        icon: <CalendarOff size={20} />,
      },
      {
        label: "Quản lý Bài viết",
        href: ROUTES.INSTRUCTOR_BLOGS,
        icon: <Megaphone size={20} />,
      },
    ],
  },
  {
    label: "Quản trị Trung tâm",
    roles: ["OWNER"],
    items: [
      {
        label: "Báo cáo Doanh thu",
        href: ROUTES.OWNER_REPORTS,
        icon: <BarChart3 size={20} />,
      },
      {
        label: "Hành chính NS",
        href: ROUTES.OWNER_HR,
        icon: <Users size={20} />,
      },
      {
        label: "Quản lý yêu cầu",
        href: ROUTES.MANAGER_REQUESTS,
        icon: <Megaphone size={20} />,
      },
      {
        label: "Cấu hình Luật lệ",
        href: ROUTES.OWNER_RULES,
        icon: <BookMarked size={20} />,
      },
      {
        label: "Cấu hình Chính sách",
        href: ROUTES.OWNER_POLICIES,
        icon: <ScrollText size={20} />,
      },
      {
        label: "Truyền thông nội bộ",
        href: ROUTES.OWNER_COMMS,
        icon: <Megaphone size={20} />,
      },
      {
        label: "Cài đặt hệ thống",
        href: ROUTES.OWNER_SETTINGS,
        icon: <Settings size={20} />,
      },
      { label: 'Duyệt khóa học', href: ROUTES.OWNER_COURSES, icon: <BookOpen size={20} /> },
      { label: 'Duyệt lớp học', href: ROUTES.OWNER_CLASSES, icon: <Users size={20} /> },
      {
        label: "Xác nhận Loại xe",
        href: ROUTES.OWNER_VEHICLE_TYPE_REQUESTS,
        icon: <Car size={20} />,
      },
      {
        label: "Quản lý Bài viết",
        href: ROUTES.INSTRUCTOR_BLOGS,
        icon: <Megaphone size={20} />,
      },
    ],
  },
  // SHARED
  {
    label: "Cá nhân",
    items: [
      {
        label: "Đổi mật khẩu",
        href: ROUTES.CHANGE_PASSWORD,
        icon: <Settings size={20} />,
      },
    ],
  },
];


interface SidebarProps {
  open: boolean;
  collapsed: boolean;
  onClose: () => void;
  onToggleCollapse: () => void;
}

export function Sidebar({
  open,
  collapsed,
  onClose,
  onToggleCollapse,
}: SidebarProps) {
  const location = useLocation();
  const { currentActiveRole } = useAuthStore();

  // Badge realtime cho "Duyệt đơn" (instructor only)
  const isInstructor = currentActiveRole === 'INSTRUCTOR';
  const { data: pendingCountRes } = useGetPendingCancelCount();
  const pendingCount = isInstructor ? (pendingCountRes?.result ?? 0) : 0;

  function canSee(itemRoles?: string[]): boolean {
    if (!itemRoles || itemRoles.length === 0) return true;
    if (!currentActiveRole) return false;
    return itemRoles.includes(currentActiveRole);
  }

  return (
    <aside
      className={cn(
        "flex h-full flex-col bg-surface border-r border-neutral-200 transition-all duration-300 z-40",
        // Desktop: always visible, collapsible
        "hidden lg:flex",
        collapsed ? "w-[72px]" : "w-[260px]",
        // Mobile: fixed drawer
        open &&
        "fixed inset-y-0 left-0 flex w-[260px] shadow-xl lg:relative lg:shadow-none",
      )}
    >
      {/* Logo */}
      <Link
        to={ROUTES.HOME}
        className="flex h-16 items-center gap-3 border-b border-neutral-200 px-4 shrink-0 hover:bg-neutral-50 transition-colors"
        title="Về trang chủ"
      >
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary-600 text-white">
          <Car size={20} />
        </span>
        {!collapsed && (
          <span className="text-base font-bold text-neutral-900 truncate">
            DriveHub
          </span>
        )}
      </Link>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto px-3 py-4">
        {NAV_GROUPS.map((group) => {
          if (
            group.roles &&
            (!currentActiveRole || !group.roles.includes(currentActiveRole))
          )
            return null;
          const visibleItems = group.items.filter((item) => canSee(item.roles));
          if (visibleItems.length === 0) return null;

          return (
            <div key={group.label} className="mb-4">
              {!collapsed && (
                <p className="mb-1.5 px-3 text-xs font-semibold uppercase tracking-wider text-neutral-400">
                  {group.label}
                </p>
              )}
              <ul className="space-y-0.5">
                {visibleItems.map((item) => {
                  const isActive =
                    location.pathname === item.href ||
                    (item.href !== "/" &&
                      location.pathname.startsWith(item.href));

                  // Inject pending badge dynamically for "Duyệt đơn"
                  const dynamicBadge =
                    item.href === ROUTES.INSTRUCTOR_CANCELLATIONS && pendingCount > 0
                      ? pendingCount
                      : item.badge;

                  return (
                    <li key={item.href}>
                      <Link
                        to={item.href}
                        onClick={onClose}
                        title={collapsed ? item.label : undefined}
                        className={cn(
                          "flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors",
                          isActive
                            ? "bg-blue-50 text-blue-700"
                            : "text-neutral-600 hover:bg-neutral-100 hover:text-neutral-900",
                          collapsed && "justify-center px-2",
                        )}
                      >
                        <span
                          className={cn(
                            "shrink-0 relative",
                            isActive ? "text-primary" : "text-neutral-400",
                          )}
                        >
                          {item.icon}
                          {/* Collapsed mode: dot indicator */}
                          {collapsed && dynamicBadge ? (
                            <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-rose-500" />
                          ) : null}
                        </span>
                        {!collapsed && <span>{item.label}</span>}
                        {!collapsed && dynamicBadge ? (
                          <span className="ml-auto rounded-full bg-rose-500 px-1.5 py-0.5 text-xs font-bold text-white animate-pulse">
                            {dynamicBadge}
                          </span>
                        ) : null}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          );
        })}
      </nav>

      {/* Collapse toggle - Desktop only */}
      <button
        onClick={onToggleCollapse}
        className="hidden lg:flex items-center justify-center h-10 border-t border-neutral-200 text-neutral-400 transition-colors hover:bg-neutral-50 hover:text-neutral-600"
        aria-label={collapsed ? "Mở rộng menu" : "Thu gọn menu"}
      >
        {collapsed ? <ChevronRight size={18} /> : <ChevronLeft size={18} />}
      </button>
    </aside>

  );
}
