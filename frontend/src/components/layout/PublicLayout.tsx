// src/components/layout/PublicLayout.tsx
import { Outlet } from 'react-router-dom';
import PublicHeader from '@/components/public/PublicHeader';
import PublicFooter from '@/components/public/PublicFooter';

/**
 * Layout dùng chung cho các trang public (Khóa học, Blog, Liên hệ).
 * Bao gồm Header và Footer giống Homepage.
 */
export function PublicLayout() {
  return (
    <div className="bg-background text-on-background font-body-md min-h-screen flex flex-col antialiased">
      <PublicHeader />
      {/* pt-20 để không bị che bởi fixed header */}
      <div className="flex-grow pt-20 flex flex-col">
        <Outlet />
      </div>
      <PublicFooter />
    </div>
  );
}
