import { useState } from 'react';
import { Button } from '@/components/ui';
import { useCourses, useCancelCourseApproval, useDiscardDraft, useDeleteCourse } from '@/hooks/useCourse';
import type { Course } from '@/types/course';
import { Plus, Search, Image as ImageIcon, ChevronLeft, ChevronRight, GraduationCap } from 'lucide-react';
import CourseFormModal from './CourseFormModal';
import DeactivateCourseModal from './DeactivateCourseModal';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';

const getStatusColor = (status?: string) => {
  switch (status) {
    case 'PUBLISHED': return 'bg-green-100 text-green-800';
    case 'PENDING_APPROVAL': return 'bg-yellow-100 text-yellow-800';
    case 'REJECTED': return 'bg-red-100 text-red-800';
    case 'DEACTIVATED': return 'bg-gray-200 text-gray-700';
    default: return 'bg-background text-on-surface';
  }
};

const getStatusText = (status?: string) => {
  switch (status) {
    case 'PUBLISHED': return 'Đã duyệt';
    case 'PENDING_APPROVAL': return 'Chờ duyệt';
    case 'REJECTED': return 'Từ chối';
    case 'DEACTIVATED': return 'Đã dừng HĐ';
    default: return 'Bản nháp';
  }
};

const getEditStatusColor = (editStatus?: string, shadowDraftStatus?: string) => {
  if (shadowDraftStatus === 'REJECTED' && editStatus === 'EDITING_DRAFT') {
    return 'bg-red-100 text-red-800';
  }
  switch (editStatus) {
    case 'PENDING_UPDATE': return 'bg-blue-100 text-blue-800';
    case 'EDITING_DRAFT': return 'bg-blue-100 text-blue-800';
    case 'PENDING_DEACTIVATE': return 'bg-orange-100 text-orange-800';
    default: return 'bg-background text-on-surface';
  }
};

const getEditStatusText = (editStatus?: string, shadowDraftStatus?: string) => {
  if (shadowDraftStatus === 'REJECTED' && editStatus === 'EDITING_DRAFT') {
    return 'Bị từ chối';
  }
  switch (editStatus) {
    case 'PENDING_UPDATE': return 'Chờ duyệt cập nhật';
    case 'EDITING_DRAFT': return 'Đang cập nhật';
    case 'PENDING_DEACTIVATE': return 'Chờ duyệt ngừng h.động';
    default: return editStatus;
  }
};

export default function CourseManagement() {
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [deactivateModalOpen, setDeactivateModalOpen] = useState(false);
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [selectedCourseIdForDeactivate, setSelectedCourseIdForDeactivate] = useState<number | null>(null);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [editStatus, setEditStatus] = useState('');
  const [category, setCategory] = useState('');

  const [confirmState, setConfirmState] = useState<{
    open: boolean;
    action?: 'CANCEL_DEACTIVATE' | 'CANCEL_APPROVAL' | 'DISCARD_DRAFT' | 'DELETE_DRAFT';
    courseId?: number;
  }>({ open: false });

  const { data, isLoading } = useCourses({ page, size: 6, search: search || undefined, status: status || undefined, editStatus: editStatus || undefined, category: category || undefined });
  const cancelApprovalMutation = useCancelCourseApproval();
  const discardDraftMutation = useDiscardDraft();
  const deleteCourseMutation = useDeleteCourse();

  const closeConfirm = () => setConfirmState({ open: false });

  const handleConfirmAction = async () => {
    if (!confirmState.courseId || !confirmState.action) return;
    try {
      if (confirmState.action === 'CANCEL_DEACTIVATE') {
        await cancelApprovalMutation.mutateAsync(confirmState.courseId);
      } else if (confirmState.action === 'CANCEL_APPROVAL') {
        await cancelApprovalMutation.mutateAsync(confirmState.courseId);
      } else if (confirmState.action === 'DISCARD_DRAFT') {
        await discardDraftMutation.mutateAsync(confirmState.courseId);
      } else if (confirmState.action === 'DELETE_DRAFT') {
        await deleteCourseMutation.mutateAsync(confirmState.courseId);
      }
      closeConfirm();
    } catch (e) {
      console.error(e);
    }
  };

  const handleOpenModal = async (course?: Course) => {
    if (course) {
      if (course.shadowDraftId) {
        try {
          const { courseService } = await import('@/services/course.service');
          const res = await courseService.getCourseById(course.shadowDraftId);
          setSelectedCourse(res);
        } catch (e) {
          console.error("Failed to load draft course", e);
          alert("Không thể tải dữ liệu bản cập nhật. Vui lòng thử lại.");
          return;
        }
      } else {
        setSelectedCourse(course);
      }
    } else {
      setSelectedCourse(null);
    }
    setIsModalOpen(true);
  };

  const handleCloseModal = () => {
    setIsModalOpen(false);
    setSelectedCourse(null);
  };

  return (
    <main className="w-full max-w-[1600px] mx-auto p-4 md:p-6">
      {/* Header Actions & Filters */}
      <div className="flex flex-col gap-6 mb-6">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
          <div>
            <h1 className="text-2xl font-bold text-on-surface">Danh sách khóa học</h1>
            <p className="text-sm text-on-surface-variant mt-1">Quản lý và theo dõi trạng thái các khóa học trong hệ thống.</p>
          </div>
          <Button onClick={() => handleOpenModal()} leftIcon={<Plus size={18} />}>
            Tạo khóa học mới
          </Button>
        </div>

        <div className="flex flex-col md:flex-row gap-4 bg-surface p-4 rounded-xl border border-gray-200 shadow-md">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-disabled" size={20} />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full h-10 pl-10 pr-4 bg-surface border border-gray-300 rounded-lg text-on-surface text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none transition-all placeholder:text-disabled"
              maxLength={100}
              placeholder="Tìm kiếm khóa học..."
              type="text"
            />
          </div>
          <div className="flex flex-col md:flex-row gap-4">
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="h-10 px-3 py-2 bg-surface border border-gray-300 rounded-lg text-gray-700 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none"
            >
              <option value="">Tất cả hạng xe</option>
              <option value="A1">Hạng A1</option>
              <option value="A">Hạng A</option>
              <option value="B">Hạng B</option>
            </select>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="h-10 px-3 py-2 bg-surface border border-gray-300 rounded-lg text-gray-700 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none"
            >
              <option value="">Trạng thái chính</option>
              <option value="DRAFT">Bản nháp</option>
              <option value="PENDING_APPROVAL">Chờ duyệt</option>
              <option value="PUBLISHED">Đã duyệt</option>
              <option value="REJECTED">Từ chối</option>
              <option value="DEACTIVATED">Đã dừng HĐ</option>
            </select>
            <select
              value={editStatus}
              onChange={(e) => setEditStatus(e.target.value)}
              className="h-10 px-3 py-2 bg-surface border border-gray-300 rounded-lg text-gray-700 text-sm focus:border-blue-500 focus:ring-1 focus:ring-blue-500 outline-none"
            >
              <option value="">Trạng thái chỉnh sửa</option>
              <option value="NONE">Không có thay đổi</option>
              <option value="PENDING_UPDATE">Chờ duyệt cập nhật</option>
              <option value="PENDING_DEACTIVATE">Chờ duyệt dừng HĐ</option>
              <option value="EDITING_DRAFT">Đang cập nhật</option>
            </select>
          </div>
        </div>
      </div>

      {/* Main Data Table */}
      {isLoading ? (
        <div className="mt-6 bg-surface rounded-xl border border-gray-200 overflow-hidden shadow-md">
          <div className="p-4 border-b border-gray-200 bg-background">
            <div className="h-4 bg-gray-200 rounded w-1/4 animate-pulse"></div>
          </div>
          <div className="divide-y divide-gray-200">
            {[1, 2, 3].map((i) => (
              <div key={i} className="p-4 flex items-center gap-4">
                <div className="w-16 h-12 bg-gray-200 rounded animate-pulse"></div>
                <div className="flex-1 space-y-2">
                  <div className="h-4 bg-gray-200 rounded w-1/3 animate-pulse"></div>
                  <div className="h-3 bg-gray-200 rounded w-1/4 animate-pulse"></div>
                </div>
                <div className="h-4 bg-gray-200 rounded w-24 animate-pulse"></div>
                <div className="h-6 w-20 bg-gray-200 rounded-full animate-pulse"></div>
              </div>
            ))}
          </div>
        </div>
      ) : data?.data && data.data.length > 0 ? (
        <div className="bg-surface rounded-xl border border-gray-200 overflow-hidden shadow-md">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[600px]">
              <thead>
                <tr className="bg-background border-b border-gray-200">
                  <th className="px-4 py-3 text-sm font-medium text-on-surface-variant">Hình ảnh</th>
                  <th className="px-4 py-3 text-sm font-medium text-on-surface-variant">Tên khóa học</th>
                  <th className="px-4 py-3 text-sm font-medium text-on-surface-variant">Tổng chi phí</th>
                  <th className="px-4 py-3 text-sm font-medium text-on-surface-variant">Trạng thái chính</th>
                  <th className="px-4 py-3 text-sm font-medium text-on-surface-variant">Trạng thái chỉnh sửa</th>
                  <th className="px-4 py-3 text-sm font-medium text-on-surface-variant w-24">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200 bg-surface">
                {data.data.map((course) => (
                  <tr key={course.courseId} className="hover:bg-background transition-colors duration-150 group">
                    <td className="px-4 py-3">
                      <div className="w-16 h-12 bg-background rounded border border-gray-200 overflow-hidden flex items-center justify-center text-disabled">
                        {course.image ? (
                          <img src={course.image} alt={course.name} className="w-full h-full object-cover" />
                        ) : (
                          <ImageIcon size={20} />
                        )}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <div className="text-sm font-medium text-on-surface">{course.name}</div>
                    </td>
                    <td className="px-4 py-3 text-sm text-on-surface">
                      {new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(course.totalCost)}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${getStatusColor(course.status)}`}>
                        {getStatusText(course.status)}
                      </span>
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {course.editStatus && course.editStatus !== 'NONE' ? (
                        <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${getEditStatusColor(course.editStatus, course.shadowDraftStatus)}`}>
                          {getEditStatusText(course.editStatus, course.shadowDraftStatus)}
                        </span>
                      ) : (
                        <span className="text-disabled text-sm">-</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex justify-start gap-2">
                        {course.editStatus === 'PENDING_DEACTIVATE' && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setConfirmState({ open: true, action: 'CANCEL_DEACTIVATE', courseId: course.courseId });
                            }}
                            disabled={cancelApprovalMutation.isPending}
                            className="px-2 py-1 text-xs text-orange-600 bg-orange-50 hover:bg-orange-100 rounded border border-orange-200 transition-colors whitespace-nowrap"
                          >
                            Hủy yêu cầu ngừng
                          </button>
                        )}
                        {(course.status === 'PENDING_APPROVAL' || course.editStatus === 'PENDING_UPDATE') && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setConfirmState({ open: true, action: 'CANCEL_APPROVAL', courseId: course.editStatus === 'PENDING_UPDATE' ? course.shadowDraftId! : course.courseId });
                            }}
                            disabled={cancelApprovalMutation.isPending}
                            className="px-2 py-1 text-xs text-orange-600 bg-orange-50 hover:bg-orange-100 rounded border border-orange-200 transition-colors whitespace-nowrap"
                          >
                            Hủy duyệt
                          </button>
                        )}
                        {course.editStatus === 'EDITING_DRAFT' && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setConfirmState({ open: true, action: 'DISCARD_DRAFT', courseId: course.courseId });
                            }}
                            disabled={discardDraftMutation.isPending}
                            className="px-2 py-1 text-xs text-red-600 bg-red-50 hover:bg-red-100 rounded border border-red-200 transition-colors whitespace-nowrap"
                          >
                            Hủy bản nháp
                          </button>
                        )}
                        {(course.status === 'DRAFT' || course.status === 'REJECTED') && (!course.editStatus || course.editStatus === 'NONE') && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setConfirmState({ open: true, action: 'DELETE_DRAFT', courseId: course.courseId });
                            }}
                            disabled={deleteCourseMutation.isPending}
                            className="px-2 py-1 text-xs text-red-600 bg-red-50 hover:bg-red-100 rounded border border-red-200 transition-colors whitespace-nowrap"
                            title="Xóa khóa học"
                          >
                            Xóa
                          </button>
                        )}
                        {course.status === 'PUBLISHED' && (!course.editStatus || course.editStatus === 'NONE') && (
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedCourseIdForDeactivate(course.courseId);
                              setDeactivateModalOpen(true);
                            }}
                            className="px-2 py-1 text-xs text-orange-600 bg-orange-50 hover:bg-orange-100 rounded border border-orange-200 transition-colors whitespace-nowrap"
                            title="Yêu cầu ngừng hoạt động"
                          >
                            Ngừng HĐ
                          </button>
                        )}
                        <button
                          onClick={(e) => { e.stopPropagation(); handleOpenModal(course); }}
                          className="px-2 py-1 text-xs text-blue-600 bg-blue-50 hover:bg-blue-100 rounded border border-blue-200 transition-colors whitespace-nowrap"
                          title={(course.editStatus === 'PENDING_UPDATE' || course.status === 'PENDING_APPROVAL' || course.status === 'DEACTIVATED') ? "Xem" : "Chỉnh sửa"}
                        >
                          {(course.editStatus === 'PENDING_UPDATE' || course.status === 'PENDING_APPROVAL' || course.status === 'DEACTIVATED') ? "Xem" : "Sửa"}
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer */}
          <div className="px-4 py-3 border-t border-gray-200 flex items-center justify-between bg-surface">
            <span className="text-sm text-on-surface-variant">
              Hiển thị {(page - 1) * 6 + 1}-{Math.min(page * 6, data.totalElements)} trên tổng {data.totalElements} khóa học
            </span>
            <div className="flex gap-2">
              <button
                onClick={() => setPage(p => Math.max(1, p - 1))}
                disabled={page <= 1}
                className="w-8 h-8 flex items-center justify-center rounded border border-gray-300 text-on-surface-variant hover:bg-background disabled:opacity-50 disabled:hover:bg-surface"
              >
                <ChevronLeft size={16} />
              </button>
              <button
                onClick={() => setPage(p => p + 1)}
                disabled={page >= data.totalPages}
                className="w-8 h-8 flex items-center justify-center rounded border border-gray-300 text-on-surface-variant hover:bg-background disabled:opacity-50 disabled:hover:bg-surface"
              >
                <ChevronRight size={16} />
              </button>
            </div>
          </div>
        </div>
      ) : (
        <div className="mt-6 flex flex-col items-center justify-center p-12 border-2 border-dashed border-gray-200 rounded-xl bg-surface min-h-[300px]">
          <div className="w-16 h-16 bg-background rounded-full flex items-center justify-center mb-4">
            <GraduationCap className="text-disabled" size={32} />
          </div>
          <h3 className="text-lg font-medium text-on-surface mb-1">Chưa có khóa học nào</h3>
          <p className="text-sm text-on-surface-variant mb-6 text-center max-w-md">Hiện tại chưa có dữ liệu khóa học trong hệ thống. Hãy bắt đầu bằng cách tạo một khóa học mới.</p>
          <Button onClick={() => handleOpenModal()} leftIcon={<Plus size={18} />}>
            Tạo khóa học mới
          </Button>
        </div>
      )}

      {/* Modals */}
      <CourseFormModal
        open={isModalOpen}
        onClose={handleCloseModal}
        course={selectedCourse}
      />

      {selectedCourseIdForDeactivate && (
        <DeactivateCourseModal
          isOpen={deactivateModalOpen}
          onClose={() => {
            setDeactivateModalOpen(false);
            setSelectedCourseIdForDeactivate(null);
          }}
          courseId={selectedCourseIdForDeactivate}
        />
      )}

      <ConfirmDialog
        open={confirmState.open}
        onClose={closeConfirm}
        onConfirm={handleConfirmAction}
        title={
          confirmState.action === 'CANCEL_DEACTIVATE' ? 'Hủy yêu cầu ngừng hoạt động' :
          confirmState.action === 'CANCEL_APPROVAL' ? 'Hủy yêu cầu duyệt' :
          confirmState.action === 'DISCARD_DRAFT' ? 'Hủy bản nháp cập nhật' :
          'Xóa khóa học'
        }
        message={
          confirmState.action === 'CANCEL_DEACTIVATE' ? 'Bạn có chắc chắn muốn hủy yêu cầu ngừng hoạt động không?' :
          confirmState.action === 'CANCEL_APPROVAL' ? 'Bạn có chắc chắn muốn hủy yêu cầu duyệt không?' :
          confirmState.action === 'DISCARD_DRAFT' ? 'Bạn có chắc chắn muốn hủy bỏ bản nháp cập nhật này không? Các thay đổi chưa được duyệt sẽ bị xóa.' :
          'Bạn có chắc chắn muốn xóa khóa học này vĩnh viễn không?'
        }
        variant={confirmState.action === 'DELETE_DRAFT' || confirmState.action === 'DISCARD_DRAFT' ? 'danger' : 'warning'}
        confirmLabel={confirmState.action === 'DELETE_DRAFT' ? 'Xóa' : 'Đồng ý'}
        loading={cancelApprovalMutation.isPending || discardDraftMutation.isPending || deleteCourseMutation.isPending}
      />
    </main>
  );
}
