import { useState, useEffect, useCallback, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, Clock } from 'lucide-react';
import { notificationService } from '@/services';
import type { UserNotification } from '@/types';
import { formatDateTime, getErrorMessage } from '@/lib/utils';
import { useToast } from '@/hooks';
import { ACCESS_TOKEN_KEY, ROUTES } from '@/constants';
import { useAuthStore } from '@/store';

export function NotificationDropdown() {
  const [open, setOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notifications, setNotifications] = useState<UserNotification[]>([]);
  const [loading, setLoading] = useState(false);
  const { user, currentActiveRole } = useAuthStore();
  const { error: toastError } = useToast();
  const navigate = useNavigate();

  // Dùng ref để đọc currentActiveRole mà không cần đưa vào deps của callback
  const roleRef = useRef(currentActiveRole);
  useEffect(() => {
    roleRef.current = currentActiveRole;
  }, [currentActiveRole]);

  // Callback ổn định — không phụ thuộc currentActiveRole trực tiếp
  const fetchNotifications = useCallback(async (showLoading = false) => {
    try {
      if (showLoading) setLoading(true);
      const res = await notificationService.getMyNotifications({
        page: 1,
        size: 20,
        viewRole: roleRef.current ?? undefined,
      });
      setNotifications(res.data);
    } catch (err) {
      toastError('Không thể tải thông báo', getErrorMessage(err));
    } finally {
      if (showLoading) setLoading(false);
    }
  }, [toastError]); // stable — không đổi khi đổi role

  // Gọi lại khi đổi role (không trigger các effect khác)
  useEffect(() => {
    if (!user) return;
    fetchNotifications(false);
  }, [currentActiveRole, user, fetchNotifications]);

  // Polling unread count
  useEffect(() => {
    const token = localStorage.getItem(ACCESS_TOKEN_KEY);
    if (!user || !token) return;

    let mounted = true;
    let intervalId: ReturnType<typeof setInterval> | null = null;

    const fetchUnread = async () => {
      try {
        if (document.hidden) return;
        const currentToken = localStorage.getItem(ACCESS_TOKEN_KEY);
        if (!currentToken || !mounted) return;

        const count = await notificationService.getUnreadCount(roleRef.current ?? undefined);
        if (mounted) {
          setUnreadCount((prev) => {
            if (count > prev) {
              fetchNotifications(false);
            }
            return count;
          });
        }
      } catch {
        if (intervalId) {
          clearInterval(intervalId);
          intervalId = null;
        }
      }
    };

    // Initial fetch
    fetchUnread();
    intervalId = setInterval(fetchUnread, 60000);

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        fetchUnread();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      mounted = false;
      if (intervalId) clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [user, fetchNotifications]);

  // Mở dropdown → fetch mới nhất (chỉ 1 lần khi open thay đổi)
  const hasOpenedRef = useRef(false);
  useEffect(() => {
    if (open) {
      fetchNotifications(notifications.length === 0 && !hasOpenedRef.current);
      hasOpenedRef.current = true;
    } else {
      hasOpenedRef.current = false;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, fetchNotifications]); // ← bỏ notifications.length khỏi deps

  const handleNotificationClick = async (notification: UserNotification) => {
    setOpen(false);

    if (!notification.isRead) {
      try {
        await notificationService.markAsRead(notification.id);
        setNotifications((prev) =>
          prev.map((n) => (n.id === notification.id ? { ...n, isRead: true } : n))
        );
        setUnreadCount((prev) => Math.max(0, prev - 1));
      } catch (err) {
        toastError('Lỗi cập nhật', getErrorMessage(err));
      }
    }

    navigate(`${ROUTES.NOTIFICATIONS}/${notification.id}`);
  };

  return (
    <div className="relative">
      <button
        onClick={() => setOpen((prev) => !prev)}
        className="relative rounded-lg p-1.5 text-neutral-500 transition-colors hover:bg-neutral-100"
        aria-label="Thông báo"
      >
        <Bell size={20} />
        {unreadCount > 0 && (
          <span className="absolute right-1 top-1 h-3 w-3 rounded-full bg-red-500 border-2 border-white flex items-center justify-center">
            <span className="text-[8px] font-bold text-white">{unreadCount > 9 ? '9+' : unreadCount}</span>
          </span>
        )}
      </button>

      {open && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setOpen(false)}
            aria-hidden="true"
          />
          <div className="absolute right-0 top-full z-50 mt-1 w-[400px] max-w-[90vw] rounded-xl border border-neutral-200 bg-surface shadow-xl flex flex-col overflow-hidden">
            <div className="p-4 border-b border-neutral-100 bg-neutral-50/50 flex justify-between items-center">
              <h3 className="font-semibold text-neutral-800 text-base">Thông báo</h3>
            </div>

            <div className="overflow-y-auto max-h-[400px] bg-surface">
              {loading && notifications.length === 0 ? (
                <div className="p-8 text-center text-neutral-500 text-sm">Đang tải thông báo...</div>
              ) : notifications.length === 0 ? (
                <div className="p-10 flex flex-col items-center justify-center text-center">
                  <Bell size={40} className="text-neutral-300 mb-3" />
                  <p className="text-neutral-500 text-sm">Không có thông báo nào khả dụng.</p>
                </div>
              ) : (
                <div className="divide-y divide-neutral-100">
                  {notifications.map((notification) => (
                    <div
                      key={notification.id}
                      className={`p-4 transition-colors flex gap-3 cursor-pointer hover:bg-neutral-50 ${
                        notification.isRead ? 'bg-surface opacity-80' : 'bg-primary-50/40'
                      }`}
                      onClick={() => handleNotificationClick(notification)}
                    >
                      <div className="mt-0.5 shrink-0">
                        {notification.isRead ? (
                          <div className="w-2.5 h-2.5 rounded-full mt-1.5 bg-transparent" />
                        ) : (
                          <div className="w-2.5 h-2.5 bg-primary-500 rounded-full mt-1.5" />
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex justify-between items-start mb-1 gap-2">
                          <h4 className={`text-sm font-semibold truncate ${
                            notification.isRead ? 'text-neutral-600' : 'text-neutral-900'
                          }`}>
                            {notification.title}
                          </h4>
                          <span className="text-[11px] text-neutral-400 whitespace-nowrap shrink-0 flex items-center gap-0.5">
                            <Clock size={10} />
                            {formatDateTime(notification.createdAt).split(' ')[0]}
                          </span>
                        </div>
                        <p className="text-neutral-500 text-xs line-clamp-2 leading-relaxed">
                          {notification.content}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
