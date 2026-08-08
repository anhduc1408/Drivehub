import { Link } from 'react-router-dom';
import { ShieldOff, Home, ArrowLeft, ServerCrash } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { ROUTES } from '@/constants';

// ============================================================
// ERROR PAGES
// ============================================================

export function NotFoundPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-surface-variant p-4 text-center">
      <span className="text-8xl font-black text-on-surface-variant/30">404</span>
      <h1 className="mt-2 text-xl font-bold text-on-surface">Trang không tồn tại</h1>
      <p className="mt-2 text-sm text-on-surface-variant">
        Rất tiếc, trang bạn đang tìm kiếm không tồn tại hoặc đã bị gỡ bỏ.
      </p>
      <div className="mt-6 flex gap-3">
        <Button variant="outline" onClick={() => window.history.back()} leftIcon={<ArrowLeft size={16} />}>
          Quay lại
        </Button>
        <Link to={ROUTES.DASHBOARD}>
          <Button leftIcon={<Home size={16} />}>Về trang chủ</Button>
        </Link>
      </div>
    </div>
  );
}

export function ForbiddenPage() {
  const searchParams = new URLSearchParams(window.location.search);
  const customMessage = searchParams.get('message');

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-surface-variant p-4 text-center">
      <ShieldOff size={64} className="text-on-surface-variant/50" strokeWidth={1.5} />
      <h1 className="mt-4 text-xl font-bold text-on-surface">Không có quyền truy cập</h1>
      <p className="mt-2 text-sm text-on-surface-variant max-w-md">
        {customMessage || 'Bạn không có quyền truy cập vào trang này. Vui lòng liên hệ quản trị viên.'}
      </p>
      <div className="mt-6">
        <Link to={ROUTES.DASHBOARD}>
          <Button leftIcon={<Home size={16} />}>Về trang chủ</Button>
        </Link>
      </div>
    </div>
  );
}

export function ServerErrorPage() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-surface-variant p-4 text-center">
      <ServerCrash size={64} className="text-on-surface-variant/50" strokeWidth={1.5} />
      <h1 className="mt-4 text-xl font-bold text-on-surface">Lỗi máy chủ</h1>
      <p className="mt-2 text-sm text-on-surface-variant">
        Đã có lỗi xảy ra từ phía máy chủ. Vui lòng thử lại sau.
      </p>
      <div className="mt-6">
        <Button onClick={() => window.location.reload()} variant="outline">
          Tải lại trang
        </Button>
      </div>
    </div>
  );
}
