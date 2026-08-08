// c:/Code/DoAn/frontend/src/pages/instructor/DatManagement.tsx
import React, { useState, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  Search,
  CheckCircle,
  AlertCircle,
  XCircle,
  Loader2,
  User,
  Calendar,
  Send,
  FileText,
  Mail,
  Phone,
  BookOpen,
  History,
  CheckSquare,
  Square
} from 'lucide-react';
import {
  useSearchLearner,
  useCreateDatRequest,
  useInstructorDatRequests,
  usePagination
} from '@/hooks';
import {
  Button,
  Pagination as UIPagination,
  Badge,
} from '@/components/ui';

// ============================================================
// VALIDATION SCHEMAS
// ============================================================

const searchSchema = z.object({
  query: z
    .string()
    .min(1, 'Vui lòng nhập ID, email hoặc số điện thoại học viên'),
});

type SearchFormValues = z.infer<typeof searchSchema>;

const submitRequestSchema = z.object({
  note: z
    .string()
    .max(500, 'Ghi chú không được vượt quá 500 ký tự')
    .optional(),
  isConfirmed: z
    .boolean()
    .refine((val) => val === true, {
      message: 'Bạn phải xác nhận thông tin hoàn thành DAT',
    }),
});

type SubmitFormValues = z.infer<typeof submitRequestSchema>;

export default function DatManagement() {
  // Pagination State for History Log
  const {
    page,
    size,
    onPageChange,
    onSizeChange
  } = usePagination({
    initialPage: 0,
    initialSize: 10,
  });

  // Local Search trigger states
  const [searchQuery, setSearchQuery] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Queries
  const {
    data: learnerData,
    isLoading: isSearching,
    error: searchError,
    refetch: refetchSearch
  } = useSearchLearner(searchQuery);

  const {
    data: historyData,
    isLoading: isHistoryLoading,
    refetch: refetchHistory
  } = useInstructorDatRequests({
    page: page + 1, // API is 1-indexed
    size,
  });

  // Mutations
  const createRequestMutation = useCreateDatRequest();

  // Search Form
  const {
    register: searchRegister,
    handleSubmit: handleSearchSubmit,
    formState: { errors: searchErrors },
  } = useForm<SearchFormValues>({
    resolver: zodResolver(searchSchema),
    defaultValues: {
      query: '',
    },
  });

  // Submit Request Form
  const {
    register: submitRegister,
    handleSubmit: handleSubmitRequest,
    setValue: setSubmitValue,
    watch: watchSubmit,
    reset: resetSubmitForm,
    formState: { errors: submitErrors },
  } = useForm<SubmitFormValues>({
    resolver: zodResolver(submitRequestSchema),
    defaultValues: {
      note: '',
      isConfirmed: false,
    },
  });

  const isConfirmed = watchSubmit('isConfirmed');

  // Trigger search execution
  const onSearchSubmit = (values: SearchFormValues) => {
    setErrorMsg(null);
    setSearchQuery(values.query);
    // React Query handles automatic fetching when state changes
  };

  // Submit request execution
  const onSubmitRequest = async (values: SubmitFormValues) => {
    if (!learnerData) return;

    try {
      await createRequestMutation.mutateAsync({
        learnerId: learnerData.userId,
        registrationId: learnerData.registrationId,
        note: values.note || '',
      });

      // Reset page states on success
      setSearchQuery(null);
      resetSubmitForm();
    } catch (err) {
      // toast notifications already handled by mutation hook
    }
  };

  // Format Date helper
  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('vi-VN', {
      year: 'numeric',
      month: '2-digit',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto p-4 md:p-6">
      {/* Header */}
      <header className="space-y-1">
        <h1 className="text-2xl font-bold text-on-surface">Yêu Cầu Xác Nhận DAT Đường Trường</h1>
        <p className="text-sm text-on-surface-variant max-w-3xl">
          Tìm kiếm học viên bằng ID, email hoặc số điện thoại, kiểm tra hồ sơ đào tạo và gửi yêu cầu phê duyệt hoàn thành phiên DAT Đường Trường tới Quản lý.
        </p>
      </header>

      {/* Main Grid: Left is Search/Action, Right is Instruction cards */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Search & Actions Panel */}
        <section className="lg:col-span-2 space-y-6">
          <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 shadow-md space-y-5">
            <h2 className="text-base font-bold text-on-surface flex items-center gap-2">
              <Search size={18} className="text-primary" />
              Tra cứu học viên cần nộp DAT
            </h2>

            {/* Search Input Box */}
            <form onSubmit={handleSearchSubmit(onSearchSubmit)} className="flex gap-2 items-start">
              <div className="flex-1">
                <input
                  type="text"
                  placeholder="Nhập ID, email hoặc số điện thoại học viên..."
                  className={`w-full bg-surface border rounded-xl px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all ${searchErrors.query ? 'border-error-500' : 'border-outline-variant'
                    }`}
                  {...searchRegister('query')}
                />
                {searchErrors.query && (
                  <p className="text-xs text-error-500 mt-1 font-medium">{searchErrors.query.message}</p>
                )}
              </div>
              <Button type="submit" disabled={isSearching} className="shrink-0 flex items-center gap-1">
                Tìm kiếm
              </Button>
            </form>

            {/* Error or Not Found messages */}
            {searchError && (
              <div className="bg-error-50 border border-error-200 text-error-700 p-4 rounded-xl text-sm flex items-start gap-2.5">
                <AlertCircle size={18} className="shrink-0 mt-0.5 text-error-700" />
                <div>
                  <p className="font-semibold">Không tìm thấy thông tin</p>
                  <p className="text-xs mt-0.5">Không tồn tại học viên hoặc hồ sơ đăng ký hợp lệ ứng với thông tin tìm kiếm đã nhập. Vui lòng kiểm tra lại!</p>
                </div>
              </div>
            )}
          </div>

          {/* Searched Learner Profile Card & Submit Action */}
          {learnerData && !searchError && (
            <div className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 shadow-md space-y-6 animate-in slide-in-from-top-3 duration-300">
              <h3 className="text-sm font-bold text-on-surface-variant uppercase tracking-wider border-b border-outline-variant pb-2">
                Hồ sơ thông tin học viên tìm thấy
              </h3>

              {/* Learner Detail Card Layout */}
              <div className="bg-surface-container-low border border-outline-variant rounded-xl p-4 flex flex-col md:flex-row gap-5 items-center">
                <div className="w-20 h-20 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-3xl shrink-0 border border-primary/20 shadow-md overflow-hidden">
                  {learnerData.avatarUrl ? (
                    <img src={learnerData.avatarUrl} alt={learnerData.fullName || ''} className="w-full h-full object-cover" />
                  ) : (
                    learnerData.fullName ? learnerData.fullName.charAt(0).toUpperCase() : '?'
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 flex-1 w-full text-sm">
                  <div className="space-y-2">
                    <p className="flex items-center gap-2">
                      <User size={16} className="text-on-surface-variant shrink-0" />
                      <span className="font-bold text-on-surface">{learnerData.fullName || 'Học viên chưa cập nhật tên'}</span>
                    </p>
                    <p className="flex items-center gap-2 text-on-surface-variant">
                      <Mail size={16} className="shrink-0" />
                      <span>{learnerData.email}</span>
                    </p>
                  </div>

                  <div className="space-y-2">
                    <p className="flex items-center gap-2 text-on-surface-variant">
                      <Phone size={16} className="shrink-0" />
                      <span>{learnerData.phone || 'Chưa cập nhật sđt'}</span>
                    </p>
                    <p className="flex items-center gap-2 text-primary">
                      <BookOpen size={16} className="shrink-0" />
                      <span className="font-semibold">{learnerData.courseName}</span>
                    </p>
                  </div>
                </div>
              </div>

              {/* Submit DAT Verification Request */}
              <form onSubmit={handleSubmitRequest(onSubmitRequest)} className="space-y-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-sm font-semibold text-on-surface flex items-center gap-1.5">
                    <FileText size={16} className="text-primary" />
                    Ghi chú nộp DAT
                  </label>
                  <textarea
                    rows={3}
                    placeholder="Nhập thông tin DAT (ví dụ: Đã hoàn thành 820km đường trường, thời gian học ca ngày và đêm...)"
                    className={`w-full bg-surface border rounded-xl px-3 py-2 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all resize-none ${submitErrors.note ? 'border-error-500' : 'border-outline-variant'
                      }`}
                    {...submitRegister('note')}
                  />
                  {submitErrors.note && (
                    <p className="text-xs text-error-500 font-medium">{submitErrors.note.message}</p>
                  )}
                </div>

                {/* Confirm checkbox */}
                <div
                  onClick={() => setSubmitValue('isConfirmed', !isConfirmed, { shouldValidate: true })}
                  className={`flex items-start gap-3 p-3 border rounded-xl cursor-pointer transition-colors ${isConfirmed
                    ? 'bg-primary-50/50 border-primary text-primary-900'
                    : 'bg-surface-container-low border-outline-variant text-on-surface hover:bg-surface-container'
                    }`}
                >
                  <div className="mt-0.5 shrink-0">
                    {isConfirmed ? (
                      <CheckSquare size={18} className="text-primary" />
                    ) : (
                      <Square size={18} className="text-on-surface-variant" />
                    )}
                  </div>
                  <div className="text-xs">
                    <p className="font-semibold">Xác nhận đúng thông tin học viên</p>
                    <p className="text-on-surface-variant mt-0.5">
                      Tôi xác nhận học viên <strong>{learnerData.fullName}</strong> đã hoàn tất đầy đủ số km/số giờ DAT thực hành Đường trường hợp lệ và đủ điều kiện phê duyệt.
                    </p>
                  </div>
                </div>
                {submitErrors.isConfirmed && (
                  <p className="text-xs text-error-500 font-medium">{submitErrors.isConfirmed.message}</p>
                )}

                {/* Submit Actions */}
                <div className="flex justify-end gap-3 pt-3 border-t border-outline-variant">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setSearchQuery(null);
                      resetSubmitForm();
                    }}
                  >
                    Hủy bỏ
                  </Button>
                  <Button
                    type="submit"
                    loading={createRequestMutation.isPending}
                    className="flex items-center gap-1.5"
                  >
                    Gửi yêu cầu duyệt
                  </Button>
                </div>
              </form>
            </div>
          )}
        </section>

        {/* Side Panel: Guidelines */}
        <aside className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 shadow-md h-fit space-y-4">
          <h3 className="text-sm font-bold text-on-surface flex items-center gap-2 border-b border-outline-variant pb-2">
            <CheckCircle size={18} className="text-success-700" />
            Quy định nộp DAT
          </h3>

          <ul className="space-y-3 text-xs text-on-surface-variant list-disc pl-4 leading-relaxed">
            <li>
              Giảng viên chỉ nộp yêu cầu khi học viên đã hoàn thành tối thiểu <strong>800 km</strong> thực hành thiết bị giám sát hành trình (DAT) đường trường.
            </li>
            <li>
              Nhập chính xác <strong>ID, email hoặc số điện thoại</strong> của học viên (được ghi trên thẻ học viên hoặc hồ sơ).
            </li>
            <li>
              Sau khi giảng viên gửi yêu cầu, trạng thái sẽ được chuyển thành <span className="text-warning-700 font-semibold">PENDING (Chờ duyệt)</span> và hệ thống sẽ gửi thông báo đến các Managers.
            </li>
            <li>
              Sau khi Manager phê duyệt, học viên sẽ đủ điều kiện được ghi nhận hoàn thành DAT Đường trường trên hệ thống.
            </li>
          </ul>
        </aside>
      </div>

      {/* Historical Logs List */}
      <section className="bg-surface-container-lowest border border-outline-variant rounded-xl p-5 shadow-md space-y-5">
        <h2 className="text-base font-bold text-on-surface flex items-center gap-2">
          <History size={18} className="text-primary" />
          Lịch sử gửi yêu cầu xác nhận DAT
        </h2>

        {isHistoryLoading ? (
          <div className="flex flex-col items-center justify-center py-12 gap-3">
            <Loader2 className="animate-spin text-primary" size={28} />
            <p className="text-xs text-on-surface-variant">Đang tải lịch sử gửi yêu cầu...</p>
          </div>
        ) : !historyData?.data || historyData.data.length === 0 ? (
          <div className="text-center py-12 border border-dashed border-outline-variant rounded-xl bg-surface-container-low">
            <FileText size={40} className="mx-auto text-on-surface-variant mb-2 opacity-50" />
            <h3 className="text-sm font-semibold text-on-surface">Không có yêu cầu nào</h3>
            <p className="text-xs text-on-surface-variant mt-1">
              Bạn chưa gửi yêu cầu xác nhận DAT nào trên hệ thống.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Table */}
            <div className="w-full overflow-x-auto rounded-xl border border-outline-variant bg-surface shadow-md">
              <table className="w-full text-sm text-left border-collapse">
                <thead className="bg-surface-variant border-b border-outline-variant">
                  <tr>
                    <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-on-surface-variant whitespace-nowrap">Học viên</th>
                    <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-on-surface-variant whitespace-nowrap">Khóa đào tạo</th>
                    <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-on-surface-variant whitespace-nowrap">Ghi chú gửi</th>
                    <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-on-surface-variant whitespace-nowrap">Ngày gửi</th>
                    <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-on-surface-variant whitespace-nowrap">Trạng thái</th>
                    <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-on-surface-variant whitespace-nowrap">Người duyệt</th>
                    <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-on-surface-variant whitespace-nowrap">Ngày duyệt</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-outline-variant">
                  {historyData.data.map((req) => {
                    let statusBadge = <Badge variant="warning" dot label="Chờ duyệt" />;
                    if (req.status === 'APPROVED') {
                      statusBadge = <Badge variant="success" dot label="Đã duyệt" />;
                    } else if (req.status === 'REJECTED') {
                      statusBadge = <Badge variant="error" dot label="Từ chối" />;
                    }

                    return (
                      <tr key={req.datCompletionRequestId} className="hover:bg-surface-container-low transition-colors">
                        <td className="px-4 py-3">
                          <div className="space-y-0.5">
                            <p className="font-semibold text-on-surface">{req.learnerName || 'Ẩn danh'}</p>
                            <p className="text-xs text-on-surface-variant">{req.learnerEmail}</p>
                          </div>
                        </td>
                        <td className="px-4 py-3 font-medium text-on-surface whitespace-nowrap">
                          {req.courseName}
                        </td>
                        <td className="px-4 py-3 max-w-xs truncate" title={req.note || ''}>
                          {req.note || <span className="text-on-surface-variant italic">Không ghi chú</span>}
                        </td>
                        <td className="px-4 py-3 text-xs text-on-surface-variant whitespace-nowrap">
                          <div className="flex items-center gap-1">
                            <Calendar size={13} />
                            {formatDate(req.createdAt)}
                          </div>
                        </td>
                        <td className="px-4 py-3">
                          {statusBadge}
                        </td>
                        <td className="px-4 py-3 text-on-surface whitespace-nowrap">
                          {req.reviewedByName || <span className="text-on-surface-variant italic">—</span>}
                        </td>
                        <td className="px-4 py-3 text-xs text-on-surface-variant whitespace-nowrap">
                          {req.approvedAt ? (
                            <div className="flex items-center gap-1">
                              <Calendar size={13} />
                              {formatDate(req.approvedAt)}
                            </div>
                          ) : (
                            <span className="text-on-surface-variant italic">—</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {historyData.totalPages > 1 && (
              <UIPagination
                page={page}
                totalPages={historyData.totalPages}
                totalElements={historyData.totalElements}
                size={size}
                onPageChange={onPageChange}
                onSizeChange={onSizeChange}
              />
            )}
          </div>
        )}
      </section>
    </div>
  );
}
