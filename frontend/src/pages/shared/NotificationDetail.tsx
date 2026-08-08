import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { notificationService } from '@/services';
import type { UserNotification } from '@/types';
import { getErrorMessage, formatDateTime } from '@/lib/utils';
import { useToast } from '@/hooks';
import { Bell, ArrowLeft, Clock, CheckCircle } from 'lucide-react';
import { ROUTES } from '@/constants';
import { useAuthStore } from '@/store';

export default function NotificationDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { error: toastError } = useToast();
  const { currentActiveRole } = useAuthStore();

  const [notification, setNotification] = useState<UserNotification | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!id) return;

    const load = async () => {
      try {
        setLoading(true);
        // Lấy thông báo từ danh sách (lọc theo id)
        const res = await notificationService.getMyNotifications({
          page: 1,
          size: 200,
          viewRole: currentActiveRole ?? undefined,
        });
        const found = res.data.find((n) => String(n.id) === id);
        if (!found) {
          toastError('Không tìm thấy', 'Thông báo không tồn tại hoặc đã bị xóa.');
          navigate(ROUTES.NOTIFICATIONS);
          return;
        }
        setNotification(found);

        // Đánh dấu đã đọc nếu chưa đọc
        if (!found.isRead) {
          await notificationService.markAsRead(found.id);
          setNotification((prev) => prev ? { ...prev, isRead: true } : prev);
        }
      } catch (err) {
        toastError('Lỗi', getErrorMessage(err));
        navigate(ROUTES.NOTIFICATIONS);
      } finally {
        setLoading(false);
      }
    };

    load();
  }, [id, currentActiveRole]);

  return (
    <div className="max-w-2xl mx-auto p-6 space-y-4">
      {/* Back button */}
      <button
        onClick={() => navigate(ROUTES.NOTIFICATIONS)}
        className="flex items-center gap-2 text-sm text-on-surface-variant hover:text-on-surface transition-colors group"
      >
        <ArrowLeft size={16} className="group-hover:-translate-x-1 transition-transform" />
        Quay lại
      </button>

      {loading ? (
        <div className="bg-surface rounded-2xl shadow-md border border-outline-variant p-12 flex flex-col items-center gap-3">
          <div className="w-8 h-8 border-2 border-primary border-t-transparent rounded-full animate-spin" />
          <p className="text-on-surface-variant text-sm">Đang tải thông báo...</p>
        </div>
      ) : notification ? (
        <div className="bg-surface rounded-2xl shadow-md border border-outline-variant overflow-hidden">
          {/* Header */}
          <div className="p-6 border-b border-outline-variant bg-primary-50/30">
            <div className="flex items-start gap-4">
              <div className="w-11 h-11 rounded-full bg-primary-100 flex items-center justify-center shrink-0 mt-0.5">
                <Bell size={20} className="text-primary-600" />
              </div>
              <div className="flex-1 min-w-0">
                <h1 className="text-lg font-bold text-on-surface leading-snug">
                  {notification.title}
                </h1>
                <div className="flex items-center gap-3 mt-2 flex-wrap">
                  <span className="flex items-center gap-1 text-xs text-on-surface-variant">
                    <Clock size={12} />
                    {formatDateTime(notification.createdAt)}
                  </span>
                  {notification.isRead && (
                    <span className="flex items-center gap-1 text-xs text-emerald-600">
                      <CheckCircle size={12} />
                      Đã đọc
                    </span>
                  )}
                  {!notification.isRead && (
                    <span className="inline-block w-2 h-2 rounded-full bg-primary-500" title="Chưa đọc" />
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Content */}
          <div className="p-6">
            <p className="text-on-surface text-base leading-relaxed whitespace-pre-wrap">
              {notification.content}
            </p>
          </div>
        </div>
      ) : null}
    </div>
  );
}
