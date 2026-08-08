import { useEffect, useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import { notificationService } from '@/services';
import type { UserNotification } from '@/types';
import { usePagination, useToast } from '@/hooks';
import { getErrorMessage, formatDateTime } from '@/lib/utils';
import { Bell, Clock, ChevronRight } from 'lucide-react';
import { Pagination } from '@/components/ui/Pagination';
import { useAuthStore } from '@/store';
import { ROUTES } from '@/constants';

export default function Notifications() {
  const [notifications, setNotifications] = useState<UserNotification[]>([]);
  const [loading, setLoading] = useState(false);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);
  const { page, size, onPageChange, onSizeChange } = usePagination();
  const { error: toastError } = useToast();
  const { currentActiveRole } = useAuthStore();
  const navigate = useNavigate();

  const fetchNotifications = useCallback(async () => {
    try {
      setLoading(true);
      const res = await notificationService.getMyNotifications({
        page: page + 1,
        size,
        viewRole: currentActiveRole ?? undefined,
      });
      setNotifications(res.data);
      setTotalPages(res.totalPages);
      setTotalElements(res.totalElements);
    } catch (err) {
      toastError('Không thể tải thông báo', getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page, size, toastError, currentActiveRole]);

  useEffect(() => {
    fetchNotifications();
  }, [fetchNotifications]);

  const handleClick = (notification: UserNotification) => {
    navigate(`${ROUTES.NOTIFICATIONS}/${notification.id}`);
  };

  return (
    <div className="p-6 max-w-4xl mx-auto space-y-6">
      <div className="flex items-center gap-3 mb-6">
        <div className="p-3 bg-primary-100 text-primary-600 rounded-xl">
          <Bell size={24} />
        </div>
        <div>
          <h1 className="text-2xl font-bold text-on-surface">Thông báo của bạn</h1>
          <p className="text-on-surface-variant">Cập nhật các thông tin mới nhất từ hệ thống</p>
        </div>
      </div>

      <div className="bg-surface rounded-2xl shadow-md border border-outline-variant overflow-hidden">
        {loading ? (
          <div className="p-8 text-center text-on-surface-variant">Đang tải thông báo...</div>
        ) : notifications.length === 0 ? (
          <div className="p-12 flex flex-col items-center justify-center text-center">
            <Bell size={48} className="text-on-surface-variant/30 mb-4" />
            <h3 className="text-lg font-medium text-on-surface">Không có thông báo nào</h3>
            <p className="text-on-surface-variant">Bạn đã đọc tất cả thông báo hiện có.</p>
          </div>
        ) : (
          <div className="divide-y divide-outline-variant">
            {notifications.map((notification) => (
              <div
                key={notification.id}
                className={`p-5 transition-colors flex gap-4 cursor-pointer hover:bg-surface-variant/30 group ${
                  notification.isRead ? 'bg-surface opacity-80' : 'bg-primary-50/30'
                }`}
                onClick={() => handleClick(notification)}
              >
                {/* Unread dot */}
                <div className="mt-1 shrink-0">
                  {notification.isRead ? (
                    <div className="w-2.5 h-2.5 rounded-full mt-1.5 bg-transparent" />
                  ) : (
                    <div className="w-2.5 h-2.5 bg-primary-500 rounded-full mt-1.5" />
                  )}
                </div>

                {/* Content */}
                <div className="flex-1 min-w-0">
                  <div className="flex justify-between items-start mb-1">
                    <h4 className={`text-base font-semibold ${notification.isRead ? 'text-on-surface-variant' : 'text-on-surface'}`}>
                      {notification.title}
                    </h4>
                    <div className="flex items-center text-xs text-on-surface-variant whitespace-nowrap ml-4 gap-1 shrink-0">
                      <Clock size={12} />
                      {formatDateTime(notification.createdAt)}
                    </div>
                  </div>
                  {/* Tóm tắt 2 dòng */}
                  <p className="text-on-surface-variant text-sm leading-relaxed line-clamp-2">
                    {notification.content}
                  </p>
                </div>

                {/* Arrow icon */}
                <div className="flex items-center shrink-0 text-on-surface-variant/40 group-hover:text-primary-500 transition-colors">
                  <ChevronRight size={18} />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {totalElements > 0 && (
        <div className="flex justify-end">
          <Pagination
            page={page}
            totalPages={totalPages}
            totalElements={totalElements}
            size={size}
            onPageChange={onPageChange}
            onSizeChange={onSizeChange}
          />
        </div>
      )}
    </div>
  );
}
