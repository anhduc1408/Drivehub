import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAssignedProfiles } from '@/services/profileManagement.service';
import { ProfileStatus } from '@/types';
import { format } from 'date-fns';
import { Search, ChevronLeft, ChevronRight, Eye } from 'lucide-react';

export default function ProfileVerification() {
  const navigate = useNavigate();
  const [page, setPage] = useState(0);
  const size = 10;
  
  const { data, isLoading } = useAssignedProfiles(['PENDING_SALE_REVIEW' as ProfileStatus], page, size);

  const formatStatus = (status: string) => {
    switch (status) {
      case 'PENDING_SALE_REVIEW': return { text: 'Cần xác thực', color: 'bg-secondary-50 text-secondary-600 border-secondary-200' };
      case 'APPROVED_IDENTITY': return { text: 'Đã xác thực', color: 'bg-green-50 text-green-600 border-green-200' };
      default: return { text: status, color: 'bg-gray-50 text-gray-600 border-gray-200' };
    }
  };

  return (
    <div className="flex-1 bg-background p-margin-mobile md:p-margin-desktop">
      <header className="mb-8">
        <h1 className="text-2xl font-bold text-on-surface mb-2">Hồ sơ cần xác thực</h1>
        <p className="text-on-surface-variant text-sm">Quản lý và xác minh danh tính học viên đăng ký khóa học.</p>
      </header>

      <div className="flex flex-col md:flex-row gap-3 mb-6">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
          <input
            className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-primary-500 focus:ring-1 focus:ring-primary-500 transition-all"
            placeholder="Tìm kiếm học viên..."
            type="text"
          />
        </div>
      </div>

      <div className="bg-surface rounded-xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[800px]">
            <thead>
              <tr className="bg-surface-variant">
                <th className="p-4 text-sm font-semibold text-gray-600 whitespace-nowrap">Email</th>
                <th className="p-4 text-sm font-semibold text-gray-600">Học Viên</th>
                <th className="p-4 text-sm font-semibold text-gray-600">Khóa Học</th>
                <th className="p-4 text-sm font-semibold text-gray-600 whitespace-nowrap">Ngày Nộp</th>
                <th className="p-4 text-sm font-semibold text-gray-600 text-center">Trạng Thái</th>
                <th className="p-4 text-sm font-semibold text-gray-600 text-center">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-gray-500">Đang tải dữ liệu...</td>
                </tr>
              ) : data?.data && data.data.length > 0 ? (
                data.data.map((profile) => (
                  <tr key={profile.learnerProfileId} className="border-b border-gray-100 hover:bg-surface-variant/50 transition-colors">
                    <td className="p-4 font-medium text-gray-900">{profile.learnerEmail}</td>
                    <td className="p-4">
                      <div className="font-medium text-gray-900">{profile.learnerName}</div>
                    </td>
                    <td className="p-4">
                      <div className="font-medium text-gray-900">{profile.courseName}</div>
                      <div className="text-sm text-gray-500">{profile.classType}</div>
                    </td>
                    <td className="p-4 text-gray-600">
                      {profile.submittedAt ? format(new Date(profile.submittedAt), 'dd/MM/yyyy') : '-'}
                    </td>
                    <td className="p-4 text-center">
                      <span className={`px-2.5 py-1 rounded-full text-xs font-medium border ${formatStatus(profile.profileStatus).color}`}>
                        {formatStatus(profile.profileStatus).text}
                      </span>
                    </td>
                    <td className="p-4 text-center">
                      <button
                        onClick={() => navigate(`/sale/verification/${profile.learnerProfileId}`)}
                        className="px-4 py-1.5 bg-primary text-on-primary rounded text-sm font-medium hover:bg-primary-800 transition-colors"
                      >
                        Xác thực
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={6} className="p-8 text-center text-gray-500">Không có hồ sơ nào cần xác thực.</td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {data && data.totalPages > 1 && (
          <div className="p-4 flex items-center justify-between bg-white">
            <span className="text-sm text-gray-600">
              Hiển thị {page * size + 1} - {Math.min((page + 1) * size, data.totalElements)} trên tổng số {data.totalElements} hồ sơ
            </span>
            <div className="flex gap-2">
              <button
                onClick={() => setPage(p => Math.max(0, p - 1))}
                disabled={page === 0}
                className="p-2 border rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <ChevronLeft size={18} />
              </button>
              <div className="flex items-center gap-1">
                {Array.from({ length: data.totalPages }).map((_, i) => (
                  <button
                    key={i}
                    onClick={() => setPage(i)}
                    className={`w-8 h-8 rounded-lg text-sm font-medium ${
                      page === i 
                        ? 'bg-primary text-white' 
                        : 'hover:bg-gray-50 text-gray-600'
                    }`}
                  >
                    {i + 1}
                  </button>
                ))}
              </div>
              <button
                onClick={() => setPage(p => Math.min(data.totalPages - 1, p + 1))}
                disabled={page >= data.totalPages - 1}
                className="p-2 border rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <ChevronRight size={18} />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
