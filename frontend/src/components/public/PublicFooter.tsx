// src/components/public/PublicFooter.tsx
import { Send } from 'lucide-react';
import { Link } from 'react-router-dom';
import { ROUTES } from '@/constants';

export default function PublicFooter() {
  return (
    <footer className="bg-primary-950 text-white w-full mt-auto border-t border-primary-900">
      <div className="grid grid-cols-1 md:grid-cols-4 gap-8 px-4 md:px-8 py-12 max-w-7xl mx-auto">
        {/* Brand */}
        <div className="col-span-1 md:col-span-1">
          <Link to={ROUTES.HOME} className="text-xl font-bold text-primary-400 mb-4 block hover:text-primary-300 transition-colors">
            Trần Long DriveHub
          </Link>
          <p className="text-sm text-neutral-400 mb-4">
            © 2024 Trung tâm Đào tạo Lái xe Trần Long. Vững vàng tay lái.
          </p>
        </div>

        {/* Info links */}
        <div className="col-span-1 flex flex-col gap-3">
          <h4 className="text-sm font-bold text-neutral-100 mb-2">Thông tin</h4>
          <a className="text-sm text-neutral-400 hover:text-primary-400 transition-all" href="#">Chính sách bảo mật</a>
          <a className="text-sm text-neutral-400 hover:text-primary-400 transition-all" href="#">Điều khoản sử dụng</a>
          <a className="text-sm text-neutral-400 hover:text-primary-400 transition-all" href="#">Tiêu chuẩn an toàn</a>
        </div>

        {/* Center links */}
        <div className="col-span-1 flex flex-col gap-3">
          <h4 className="text-sm font-bold text-neutral-100 mb-2">Trung tâm</h4>
          <Link className="text-sm text-neutral-400 hover:text-primary-400 transition-all" to={ROUTES.COURSE_LIST}>Khóa học</Link>
          <Link className="text-sm text-neutral-400 hover:text-primary-400 transition-all" to={ROUTES.BLOG_LIST}>Góc học viên</Link>
          <Link className="text-sm text-neutral-400 hover:text-primary-400 transition-all" to={ROUTES.CONTACT}>Liên hệ</Link>
        </div>

        {/* Newsletter */}
        <div className="col-span-1">
          <h4 className="text-sm font-bold text-neutral-100 mb-4">Đăng ký nhận tin</h4>
          <div className="flex">
            <input
              className="w-full bg-primary-900 border-0 rounded-l-md px-3 py-2 text-white placeholder:text-neutral-400 focus:outline-none focus:ring-1 focus:ring-white"
              placeholder="Email của bạn"
              type="email"
              aria-label="Email nhận tin"
            />
            <button
              className="bg-surface text-primary-950 px-4 py-2 rounded-r-md hover:bg-neutral-100 transition-colors flex items-center justify-center"
              aria-label="Đăng ký"
            >
              <Send size={18} />
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
