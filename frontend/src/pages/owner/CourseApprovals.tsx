import { useState } from 'react';
import { usePendingApprovals, useReviewCourse, useCourse } from '@/hooks/useCourse';
import { Button, Modal, Input } from '@/components/ui';
import { useToast } from '@/hooks/useToast';
import type { Course } from '@/types/course';
import { ChevronLeft, ChevronRight, Image as ImageIcon, X } from 'lucide-react';
import { CourseDetailCard } from './CourseDetailCard';

type RequestType = 'NEW' | 'UPDATE' | 'DEACTIVATION';

export default function CourseApprovals() {
  const [activeTab, setActiveTab] = useState<RequestType>('NEW');
  const [page, setPage] = useState(1);
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [isReviewModalOpen, setIsReviewModalOpen] = useState(false);
  const [isRejectModalOpen, setIsRejectModalOpen] = useState(false);
  const [rejectionNote, setRejectionNote] = useState('');
  
  const { success, error } = useToast();
  
  const { data, isLoading } = usePendingApprovals({ page, size: 10, type: activeTab });
  const reviewMutation = useReviewCourse();
  
  const { data: originalCourse } = useCourse(selectedCourse?.liveCourseId || 0);

  const handleOpenReview = (course: Course) => {
    setSelectedCourse(course);
    setIsReviewModalOpen(true);
  };

  const handleCloseModals = () => {
    setIsReviewModalOpen(false);
    setIsRejectModalOpen(false);
    setSelectedCourse(null);
    setRejectionNote('');
  };

  const handleApprove = () => {
    if (!selectedCourse) return;
    reviewMutation.mutate(
      { id: selectedCourse.courseId, data: { action: 'APPROVE', version: selectedCourse.version } },
      {
        onSuccess: () => {
          success('Đã phê duyệt khóa học');
          handleCloseModals();
        },
        onError: (err: any) => {
          error('Lỗi khi phê duyệt', err.response?.data?.message || 'Không thể phê duyệt');
        }
      }
    );
  };

  const handleReject = () => {
    if (!selectedCourse || !rejectionNote.trim()) {
      error('Vui lòng nhập lý do từ chối');
      return;
    }
    reviewMutation.mutate(
      { id: selectedCourse.courseId, data: { action: 'REJECT', rejectionNote, version: selectedCourse.version } },
      {
        onSuccess: () => {
          success('Đã từ chối khóa học');
          handleCloseModals();
        },
        onError: (err: any) => {
          error('Lỗi khi từ chối', err.response?.data?.message || 'Không thể từ chối');
        }
      }
    );
  };

  return (
    <main className="w-full max-w-7xl mx-auto p-4 md:p-6">
      <div className="flex flex-col gap-6 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-on-surface">Duyệt khóa học</h1>
          <p className="text-sm text-on-surface-variant mt-1">Xem xét và phê duyệt các yêu cầu tạo mới, cập nhật hoặc đóng khóa học từ quản lý.</p>
        </div>
        
        {/* Tabs */}
        <div className="flex space-x-6 border-b border-gray-200">
          <button 
            className={`pb-2 border-b-2 font-semibold text-lg ${activeTab === 'NEW' ? 'border-blue-600 text-primary' : 'border-transparent text-on-surface-variant hover:text-on-surface'}`}
            onClick={() => { setActiveTab('NEW'); setPage(1); }}
          >
            Yêu cầu mới
          </button>
          <button 
            className={`pb-2 border-b-2 font-semibold text-lg ${activeTab === 'UPDATE' ? 'border-blue-600 text-primary' : 'border-transparent text-on-surface-variant hover:text-on-surface'}`}
            onClick={() => { setActiveTab('UPDATE'); setPage(1); }}
          >
            Cập nhật
          </button>
          <button 
            className={`pb-2 border-b-2 font-semibold text-lg ${activeTab === 'DEACTIVATION' ? 'border-blue-600 text-primary' : 'border-transparent text-on-surface-variant hover:text-on-surface'}`}
            onClick={() => { setActiveTab('DEACTIVATION'); setPage(1); }}
          >
            Yêu cầu đóng
          </button>
        </div>
      </div>

        {/* Data Table */}
        {isLoading ? (
          <div className="flex items-center justify-center min-h-[300px]">
            <p className="text-on-surface-variant">Đang tải dữ liệu...</p>
          </div>
        ) : data?.data && data.data.length > 0 ? (
        <div className="bg-surface rounded-xl border border-gray-200 shadow-md overflow-hidden flex-1 flex flex-col min-h-0">
          <div className="overflow-x-auto flex-1">
            <table className="w-full text-left border-collapse">
              <thead className="bg-background border-b border-gray-200">
                <tr className="bg-background border-b border-gray-200">
                  <th className="px-4 py-3 text-sm font-medium text-on-surface-variant">Hình ảnh</th>
                  <th className="px-4 py-3 text-sm font-medium text-on-surface-variant">Tên khóa học</th>
                  <th className="px-4 py-3 text-sm font-medium text-on-surface-variant">Ngày yêu cầu</th>
                  <th className="px-4 py-3 text-sm font-medium text-on-surface-variant">Người yêu cầu</th>
                  <th className="px-4 py-3 text-sm font-medium text-on-surface-variant text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {data.data.map(course => (
                  <tr key={course.courseId} className="hover:bg-background transition-colors duration-150 group">
                    <td className="px-4 py-3 w-20">
                      <div className="w-16 h-12 bg-background rounded border border-gray-200 overflow-hidden flex items-center justify-center text-disabled">
                        {course.image ? (
                          <img src={course.image} alt={course.name} className="w-full h-full object-cover" />
                        ) : (
                          <ImageIcon size={20} />
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <p className="text-sm font-medium text-on-surface">{course.name}</p>
                      <span className="inline-block mt-1 px-2 py-0.5 rounded bg-blue-100 text-blue-700 text-xs font-medium">
                        {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(course.totalCost)}
                      </span>
                    </td>
                    <td className="px-4 py-3 text-sm text-on-surface-variant">
                      {new Date(course.updatedAt || course.createdAt).toLocaleDateString('vi-VN')}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center">
                        <div className="w-8 h-8 rounded-full bg-blue-50 mr-2 flex items-center justify-center text-blue-700 font-bold text-xs uppercase">
                          {(course.updatedByName || course.updatedBy || 'AD').substring(0, 2)}
                        </div>
                        <span className="text-sm text-on-surface">{course.updatedByName || course.updatedBy || 'System'}</span>
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <Button variant="outline" size="sm" onClick={() => handleOpenReview(course)}>
                        Xem chi tiết
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          
          {/* Pagination */}
          {data && data.data && data.data.length > 0 && (
            <div className="px-4 py-3 border-t border-gray-200 flex items-center justify-between bg-surface">
              <span className="text-sm text-on-surface-variant">
                Hiển thị {(page - 1) * 10 + 1}-{Math.min(page * 10, data.totalElements)} trên tổng {data.totalElements} yêu cầu
              </span>
              <div className="flex gap-2">
                <button 
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  disabled={page <= 1}
                  className="w-8 h-8 flex items-center justify-center rounded border border-gray-200 text-on-surface-variant hover:bg-background disabled:opacity-50 disabled:hover:bg-surface"
                >
                  <ChevronLeft size={16} />
                </button>
                <button 
                  onClick={() => setPage(p => p + 1)}
                  disabled={page >= data.totalPages}
                  className="w-8 h-8 flex items-center justify-center rounded border border-gray-200 text-on-surface-variant hover:bg-background disabled:opacity-50 disabled:hover:bg-surface"
                >
                  <ChevronRight size={16} />
                </button>
              </div>
            </div>
          )}
        </div>
        ) : (
          <div className="mt-6 flex flex-col items-center justify-center p-12 border-2 border-dashed border-gray-200 rounded-xl bg-surface min-h-[300px]">
            <div className="w-16 h-16 bg-background rounded-full flex items-center justify-center mb-4">
              <ImageIcon className="text-disabled" size={32} />
            </div>
            <h3 className="text-lg font-medium text-on-surface mb-1">Chưa có yêu cầu nào</h3>
            <p className="text-sm text-on-surface-variant text-center max-w-md">Hiện tại không có yêu cầu nào cần bạn phê duyệt trong mục này.</p>
          </div>
        )}


      {/* Review Modal */}
        <Modal 
          open={isReviewModalOpen} 
          onClose={handleCloseModals}
          title={`Chi tiết yêu cầu: ${activeTab === 'NEW' ? 'Khóa học mới' : activeTab === 'UPDATE' ? 'Cập nhật khóa học' : 'Đóng khóa học'}`}
          size="full"
          footer={
            <div className="flex justify-end space-x-3 w-full">
              <Button variant="error" onClick={() => setIsRejectModalOpen(true)}>
                Từ chối
              </Button>
              <Button variant="primary" onClick={handleApprove} disabled={reviewMutation.isPending}>
                {reviewMutation.isPending ? 'Đang xử lý...' : 'Phê duyệt'}
              </Button>
            </div>
          }
        >
          {selectedCourse && (
            <div className="max-h-[70vh] overflow-y-auto -mx-2 px-2">
              <div className="grid gap-6 grid-cols-1 max-w-4xl mx-auto">
                
                <CourseDetailCard 
                  course={selectedCourse} 
                  originalCourse={activeTab === 'UPDATE' ? originalCourse : null}
                  title={activeTab === 'UPDATE' ? 'Bản cập nhật đề xuất' : 'Chi tiết khóa học'} 
                />
  
              </div>
            </div>
          )}
        </Modal>

      {/* Reject Modal */}
      <Modal
        open={isRejectModalOpen}
        onClose={() => setIsRejectModalOpen(false)}
        title="Lý do từ chối"
        size="md"
        footer={
          <div className="flex justify-end space-x-3 w-full">
            <Button variant="outline" onClick={() => setIsRejectModalOpen(false)}>
              Hủy
            </Button>
            <Button variant="error" onClick={handleReject} disabled={reviewMutation.isPending || !rejectionNote.trim()}>
              {reviewMutation.isPending ? 'Đang xử lý...' : 'Xác nhận Từ chối'}
            </Button>
          </div>
        }
      >
        <div className="py-2">
          <p className="text-sm text-on-surface-variant mb-4">
            Vui lòng cung cấp lý do từ chối yêu cầu này. Thông tin này sẽ được gửi đến người yêu cầu.
          </p>
          <textarea
            className="w-full border border-gray-200 rounded-lg p-3 text-sm focus:ring-2 focus:ring-blue-500 focus:border-blue-500 outline-none"
            rows={5}
            placeholder="Nhập lý do chi tiết..."
            value={rejectionNote}
            onChange={(e) => setRejectionNote(e.target.value)}
          />
        </div>
      </Modal>

    </main>
  );
}
