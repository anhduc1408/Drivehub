// Manager Request Management Page - Đơn từ/Khiếu nại
import { useState } from 'react';
import {
  useAllLatePayments,
  useApproveLatePayment,
  useRejectLatePayment
} from '@/hooks/useLatePayments';
import {
  useAllDatRequests,
  useApproveDatRequest,
  useRejectDatRequest
} from '@/hooks/useDatCompletion';
import { useAllComplaints, useApproveComplaint, useRejectComplaint } from '@/hooks/useComplaints';
import { LatePaymentResponseDto, DatCompletionResponseDto, ComplaintResponseDto, TableColumn } from '@/types';
import { Button, ConfirmDialog, Modal, Table, Pagination, Badge, Avatar } from '@/components/ui';
import { usePagination } from '@/hooks';
import {
  Calendar,
  FileText,
  AlertCircle,
  Clock,
  CheckCircle,
  XCircle,
  Search,
  ArrowRight,
  User,
  Eye,
  Image,
  MessageSquare
} from 'lucide-react';

const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
};

const formatDate = (dateString: string | null) => {
  if (!dateString) return 'N/A';
  return new Intl.DateTimeFormat('vi-VN').format(new Date(dateString));
};

const formatDateTime = (dateString: string | null) => {
  if (!dateString) return 'N/A';
  return new Intl.DateTimeFormat('vi-VN', {
    day: '2-digit', month: '2-digit', year: 'numeric',
    hour: '2-digit', minute: '2-digit'
  }).format(new Date(dateString));
};

const getDaysDifference = (date1Str: string | null, date2Str: string) => {
  if (!date1Str) return null;
  const d1 = new Date(date1Str);
  const d2 = new Date(date2Str);
  const diffTime = Math.abs(d2.getTime() - d1.getTime());
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return diffDays;
};

const LatePaymentDetailsCard = ({ req }: { req: LatePaymentResponseDto }) => {
  const daysDiff = getDaysDifference(req.originalDueDate, req.expectedPayDate);
  return (
    <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-left my-4 space-y-3">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-x-4 gap-y-2.5 text-sm">
        <div>
          <span className="block text-xs font-semibold text-slate-400 uppercase tracking-wider">Học viên</span>
          <span className="font-semibold text-slate-800">{req.learnerName}</span>
        </div>
        <div>
          <span className="block text-xs font-semibold text-slate-400 uppercase tracking-wider">Đợt học phí</span>
          <span className="font-semibold text-slate-800">{req.feePlanName}</span>
        </div>
        <div>
          <span className="block text-xs font-semibold text-slate-400 uppercase tracking-wider">Mức phí gia hạn</span>
          <span className="font-bold text-slate-900">{formatCurrency(req.feePlanAmount)}</span>
        </div>
        <div>
          <span className="block text-xs font-semibold text-slate-400 uppercase tracking-wider">Thời hạn cũ</span>
          <span className="font-medium text-slate-600">{formatDate(req.originalDueDate)}</span>
        </div>
        <div className="md:col-span-2">
          <span className="block text-xs font-semibold text-slate-400 uppercase tracking-wider">Hạn nộp mới đề xuất</span>
          <div className="flex items-center gap-2 mt-0.5">
            <span className="font-bold text-primary">{formatDate(req.expectedPayDate)}</span>
            {daysDiff !== null && (
              <span className="inline-block px-1.5 py-0.5 rounded text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-100">
                Gia hạn {daysDiff} ngày
              </span>
            )}
          </div>
        </div>
        <div className="md:col-span-2 border-t border-slate-200 pt-2 mt-1">
          <span className="block text-xs font-semibold text-slate-400 uppercase tracking-wider">Lý do xin gia hạn</span>
          <p className="text-slate-650 text-xs leading-relaxed whitespace-pre-wrap mt-0.5 font-medium">{req.reason}</p>
        </div>
      </div>
    </div>
  );
};

export default function RequestManagement() {
  const { page, size, onPageChange, onSizeChange } = usePagination({ initialSize: 10 });
  const [activeTab, setActiveTab] = useState<'LATE_PAYMENT' | 'DAT_COMPLETION' | 'COMPLAINT'>('LATE_PAYMENT');
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PENDING' | 'APPROVED' | 'REJECTED'>('ALL');

  // Dialog & Modal states (Late Payment)
  const [approveTarget, setApproveTarget] = useState<LatePaymentResponseDto | null>(null);
  const [rejectTarget, setRejectTarget] = useState<LatePaymentResponseDto | null>(null);
  const [rejectReasonInput, setRejectReasonInput] = useState('');
  const [rejectError, setRejectError] = useState('');

  // Dialog & Modal states (DAT Completion)
  const [approveDatTarget, setApproveDatTarget] = useState<DatCompletionResponseDto | null>(null);
  const [rejectDatTarget, setRejectDatTarget] = useState<DatCompletionResponseDto | null>(null);
  const [rejectDatReasonInput, setRejectDatReasonInput] = useState('');
  const [rejectDatError, setRejectDatError] = useState('');

  // Complaint detail modal state
  const [complaintDetail, setComplaintDetail] = useState<ComplaintResponseDto | null>(null);
  const [approveComplaintTarget, setApproveComplaintTarget] = useState<ComplaintResponseDto | null>(null);
  const [rejectComplaintTarget, setRejectComplaintTarget] = useState<ComplaintResponseDto | null>(null);
  const [complaintNotes, setComplaintNotes] = useState('');
  const [complaintNotesError, setComplaintNotesError] = useState('');

  // Queries & Mutations (Late Payment)
  const { data: requestData, isLoading: isLatePaymentsLoading, refetch: refetchLatePayments } = useAllLatePayments(page + 1, size);
  const approveMutation = useApproveLatePayment();
  const rejectMutation = useRejectLatePayment();

  // Queries & Mutations (DAT Completion)
  const { data: datData, isLoading: isDatLoading, refetch: refetchDat } = useAllDatRequests({
    page: page + 1,
    size,
    status: statusFilter === 'ALL' ? undefined : statusFilter,
    search: searchQuery || undefined,
  });
  const approveDatMutation = useApproveDatRequest();
  const rejectDatMutation = useRejectDatRequest();

  // Queries & Mutations (Complaint)
  const { data: complaintData, isLoading: isComplaintsLoading, refetch: refetchComplaints } = useAllComplaints(
    page + 1,
    size,
    statusFilter === 'ALL' ? undefined : statusFilter
  );
  const approveComplaintMutation = useApproveComplaint();
  const rejectComplaintMutation = useRejectComplaint();

  const handleTabChange = (tab: 'LATE_PAYMENT' | 'DAT_COMPLETION' | 'COMPLAINT') => {
    setActiveTab(tab);
    setSearchQuery('');
    setStatusFilter('ALL');
    onPageChange(0); // reset page
  };

  const handleApprove = () => {
    if (!approveTarget) return;
    approveMutation.mutate(approveTarget.latePaymentRequestId, {
      onSuccess: () => {
        setApproveTarget(null);
        refetchLatePayments();
      }
    });
  };

  const handleReject = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectTarget) return;

    if (!rejectReasonInput.trim()) {
      setRejectError('Vui lòng nhập lý do từ chối');
      return;
    }
    if (rejectReasonInput.trim().length < 5) {
      setRejectError('Lý do từ chối phải có ít nhất 5 ký tự');
      return;
    }
    if (rejectReasonInput.trim().length > 500) {
      setRejectError('Lý do từ chối không được vượt quá 500 ký tự');
      return;
    }

    setRejectError('');
    rejectMutation.mutate({
      id: rejectTarget.latePaymentRequestId,
      rejectReason: rejectReasonInput.trim()
    }, {
      onSuccess: () => {
        setRejectTarget(null);
        setRejectReasonInput('');
        refetchLatePayments();
      }
    });
  };

  const handleApproveDat = () => {
    if (!approveDatTarget) return;
    approveDatMutation.mutate(approveDatTarget.datCompletionRequestId, {
      onSuccess: () => {
        setApproveDatTarget(null);
        refetchDat();
      }
    });
  };

  const handleRejectDat = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectDatTarget) return;

    if (!rejectDatReasonInput.trim()) {
      setRejectDatError('Vui lòng nhập lý do từ chối');
      return;
    }
    if (rejectDatReasonInput.trim().length < 5) {
      setRejectDatError('Lý do từ chối phải có ít nhất 5 ký tự');
      return;
    }
    if (rejectDatReasonInput.trim().length > 500) {
      setRejectDatError('Lý do từ chối không được vượt quá 500 ký tự');
      return;
    }

    setRejectDatError('');
    rejectDatMutation.mutate({
      id: rejectDatTarget.datCompletionRequestId,
      rejectReason: rejectDatReasonInput.trim()
    }, {
      onSuccess: () => {
        setRejectDatTarget(null);
        setRejectDatReasonInput('');
        refetchDat();
      }
    });
  };

  const handleApproveComplaintSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!approveComplaintTarget) return;

    if (complaintNotes.trim().length > 200) {
      setComplaintNotesError('Ghi chú không được vượt quá 200 ký tự');
      return;
    }

    setComplaintNotesError('');
    approveComplaintMutation.mutate({
      id: approveComplaintTarget.complaintRequestId,
      data: {
        notes: complaintNotes.trim(),
        version: approveComplaintTarget.version
      }
    }, {
      onSuccess: () => {
        setApproveComplaintTarget(null);
        setComplaintDetail(null);
        setComplaintNotes('');
        refetchComplaints();
      }
    });
  };

  const handleRejectComplaintSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectComplaintTarget) return;

    if (complaintNotes.trim().length > 200) {
      setComplaintNotesError('Ghi chú không được vượt quá 200 ký tự');
      return;
    }

    setComplaintNotesError('');
    rejectComplaintMutation.mutate({
      id: rejectComplaintTarget.complaintRequestId,
      data: {
        notes: complaintNotes.trim(),
        version: rejectComplaintTarget.version
      }
    }, {
      onSuccess: () => {
        setRejectComplaintTarget(null);
        setComplaintDetail(null);
        setComplaintNotes('');
        refetchComplaints();
      }
    });
  };

  const getStatusBadgeComponent = (status: 'PENDING' | 'APPROVED' | 'REJECTED' | string) => {
    switch (status) {
      case 'PENDING':
        return <Badge label="Chờ duyệt" variant="warning" dot={true} />;
      case 'APPROVED':
        return <Badge label="Đã duyệt" variant="success" dot={true} />;
      case 'REJECTED':
        return <Badge label="Đã từ chối" variant="error" dot={true} />;
      default:
        return <Badge label={status} variant="ghost" />;
    }
  };

  const allRequests = requestData?.result?.data || [];

  // Client-side filtering for smooth user experience (Late Payment)
  const filteredRequests = allRequests.filter((req) => {
    const matchesSearch = req.learnerName.toLowerCase().includes(searchQuery.toLowerCase()) ||
      req.feePlanName.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === 'ALL' || req.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  // Complaint data
  const complaintRequests = complaintData?.result?.data || [];
  const filteredComplaints = complaintRequests.filter((c) => {
    const matchesSearch = !searchQuery ||
      (c.submitterName?.toLowerCase() || '').includes(searchQuery.toLowerCase()) ||
      c.title.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesSearch;
  });

  const totalElements = activeTab === 'LATE_PAYMENT'
    ? (requestData?.result?.totalElements || 0)
    : activeTab === 'DAT_COMPLETION'
      ? (datData?.totalElements || 0)
      : (complaintData?.result?.totalElements || 0);

  const totalPages = activeTab === 'LATE_PAYMENT'
    ? (requestData?.result?.totalPages || 1)
    : activeTab === 'DAT_COMPLETION'
      ? (datData?.totalPages || 1)
      : (complaintData?.result?.totalPages || 1);

  const isDataLoading = activeTab === 'LATE_PAYMENT'
    ? isLatePaymentsLoading
    : activeTab === 'DAT_COMPLETION'
      ? isDatLoading
      : isComplaintsLoading;

  const datRequests = datData?.data || [];

  const columns: TableColumn<LatePaymentResponseDto>[] = [
    {
      key: 'learnerName',
      header: 'Học viên',
      render: (_, req) => (
        <div className="flex items-center gap-3">
          <Avatar name={req.learnerName} size="sm" />
          <div>
            <div className="font-semibold text-on-surface">{req.learnerName}</div>
            <div className="text-xs text-disabled font-medium">Học viên</div>
          </div>
        </div>
      )
    },
    {
      key: 'feePlanName',
      header: 'Đợt học phí',
      render: (_, req) => <span className="font-medium text-on-surface">{req.feePlanName}</span>
    },
    {
      key: 'feePlanAmount',
      header: 'Mức phí gia hạn',
      render: (_, req) => <span className="font-semibold text-slate-905">{formatCurrency(req.feePlanAmount)}</span>
    },
    {
      key: 'expectedPayDate',
      header: 'Thời gian xin gia hạn',
      render: (_, req) => {
        const daysDiff = getDaysDifference(req.originalDueDate, req.expectedPayDate);
        return (
          <div className="space-y-1">
            <div className="flex items-center gap-1.5 text-xs text-on-surface-variant">
              <Calendar size={13} className="shrink-0" />
              <span>Cũ: {formatDate(req.originalDueDate)}</span>
            </div>
            <div className="flex items-center gap-1.5 font-bold text-on-surface">
              <ArrowRight size={13} className="text-disabled shrink-0" />
              <span>Mới: {formatDate(req.expectedPayDate)}</span>
            </div>
            {daysDiff !== null && (
              <span className="inline-block px-1.5 py-0.5 rounded text-[10px] font-bold bg-blue-50 text-blue-700 border border-blue-100">
                Gia hạn {daysDiff} ngày
              </span>
            )}
          </div>
        );
      }
    },
    {
      key: 'reason',
      header: 'Lý do xin gia hạn',
      render: (_, req) => (
        <div className="max-w-[280px]">
          <p className="text-slate-650 text-xs line-clamp-3 leading-relaxed" title={req.reason}>
            {req.reason}
          </p>
          {req.status === 'REJECTED' && req.rejectReason && (
            <div className="mt-2 bg-rose-50 border border-rose-100 rounded-xl p-2 text-rose-700 text-xs">
              <span className="font-bold">Lý do từ chối:</span> {req.rejectReason}
            </div>
          )}
        </div>
      )
    },
    {
      key: 'status',
      header: 'Trạng thái',
      render: (_, req) => getStatusBadgeComponent(req.status)
    },
    {
      key: 'actions',
      header: 'Thao tác',
      align: 'right',
      render: (_, req) => (
        <div className="text-right">
          {req.status === 'PENDING' ? (
            <div className="flex gap-2 justify-end">
              <Button
                size="sm"
                variant="outline"
                className="text-red-650 border-red-200 hover:bg-red-50 hover:text-red-700 h-8 font-semibold text-xs"
                onClick={() => {
                  setRejectTarget(req);
                  setRejectReasonInput('');
                  setRejectError('');
                }}
              >
                Từ chối
              </Button>
              <Button
                size="sm"
                variant="primary"
                className="h-8 font-semibold text-xs"
                onClick={() => setApproveTarget(req)}
              >
                Duyệt
              </Button>
            </div>
          ) : (
            <span className="text-disabled text-xs italic font-medium">
              Đã xử lý lúc {formatDate(req.createdAt)}
            </span>
          )}
        </div>
      )
    }
  ];

  const datColumns: TableColumn<DatCompletionResponseDto>[] = [
    {
      key: 'learnerName',
      header: 'Học viên',
      render: (_, req) => (
        <div className="flex items-center gap-3">
          <Avatar name={req.learnerName || 'HV'} size="sm" />
          <div>
            <div className="font-semibold text-on-surface">{req.learnerName || 'N/A'}</div>
            <div className="text-xs text-disabled font-medium">SĐT: {req.learnerPhone || 'N/A'}</div>
          </div>
        </div>
      )
    },
    {
      key: 'instructorName',
      header: 'Giảng viên yêu cầu',
      render: (_, req) => (
        <div>
          <div className="font-semibold text-on-surface">{req.instructorName || 'N/A'}</div>
          <div className="text-xs text-disabled font-medium">Giáo viên</div>
        </div>
      )
    },
    {
      key: 'courseName',
      header: 'Khóa đào tạo',
      render: (_, req) => <span className="font-medium text-on-surface">{req.courseName || 'N/A'}</span>
    },
    {
      key: 'note',
      header: 'Ghi chú gửi',
      render: (_, req) => (
        <div className="max-w-[280px]">
          <p className="text-on-surface-variant text-xs line-clamp-3 leading-relaxed" title={req.note || ''}>
            {req.note || <span className="italic text-disabled">Không có ghi chú</span>}
          </p>
          {req.status === 'REJECTED' && req.rejectReason && (
            <div className="mt-2 bg-rose-50 border border-rose-100 rounded-xl p-2 text-rose-700 text-xs">
              <span className="font-bold">Lý do từ chối:</span> {req.rejectReason}
            </div>
          )}
        </div>
      )
    },
    {
      key: 'createdAt',
      header: 'Ngày gửi',
      render: (_, req) => (
        <span className="text-on-surface-variant text-xs whitespace-nowrap">
          {formatDate(req.createdAt)}
        </span>
      )
    },
    {
      key: 'status',
      header: 'Trạng thái',
      render: (_, req) => getStatusBadgeComponent(req.status)
    },
    {
      key: 'actions',
      header: 'Thao tác',
      align: 'right',
      render: (_, req) => (
        <div className="text-right">
          {req.status === 'PENDING' ? (
            <div className="flex gap-2 justify-end">
              <Button
                size="sm"
                variant="outline"
                className="text-red-650 border-red-200 hover:bg-red-50 hover:text-red-700 h-8 font-semibold text-xs"
                onClick={() => {
                  setRejectDatTarget(req);
                  setRejectDatReasonInput('');
                  setRejectDatError('');
                }}
              >
                Từ chối
              </Button>
              <Button
                size="sm"
                variant="primary"
                className="h-8 font-semibold text-xs"
                onClick={() => setApproveDatTarget(req)}
              >
                Duyệt
              </Button>
            </div>
          ) : (
            <div className="text-disabled text-xs italic font-medium space-y-0.5">
              <div>Đã xử lý</div>
              {req.reviewedByName && <div className="text-[10px]">Bởi: {req.reviewedByName}</div>}
            </div>
          )}
        </div>
      )
    }
  ];

  // Complaint columns (read-only, no approve/reject)
  const complaintColumns: TableColumn<ComplaintResponseDto>[] = [
    {
      key: 'submitterName',
      header: 'Người gửi',
      render: (_, req) => (
        <div className="flex items-center gap-3">
          <Avatar name={req.submitterName || 'N/A'} size="sm" />
          <div>
            <div className="font-semibold text-slate-900">{req.submitterName || 'N/A'}</div>
            <div className="text-xs text-slate-400 font-medium">{req.submitterRole || 'Người dùng'}</div>
          </div>
        </div>
      )
    },
    {
      key: 'title',
      header: 'Tiêu đề',
      render: (_, req) => (
        <div className="max-w-[240px]">
          <p className="font-semibold text-slate-800 text-sm line-clamp-1" title={req.title}>
            {req.title}
          </p>
        </div>
      )
    },
    {
      key: 'content',
      header: 'Nội dung',
      render: (_, req) => (
        <div className="max-w-[300px]">
          <p className="text-slate-600 text-xs line-clamp-2 leading-relaxed" title={req.content}>
            {req.content}
          </p>
        </div>
      )
    },
    {
      key: 'evidenceImage',
      header: 'Minh chứng',
      align: 'center',
      render: (_, req) => req.evidenceImage ? (
        <a href={req.evidenceImage} target="_blank" rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-xs text-blue-600 hover:text-blue-700 font-medium">
          <Image size={13} />
          Xem ảnh
        </a>
      ) : (
        <span className="text-xs text-slate-400 italic">Không có</span>
      )
    },
    {
      key: 'createdAt',
      header: 'Ngày gửi',
      render: (_, req) => (
        <span className="text-slate-500 text-xs whitespace-nowrap">
          {formatDate(req.createdAt)}
        </span>
      )
    },
    {
      key: 'status',
      header: 'Trạng thái',
      render: (_, req) => getStatusBadgeComponent(req.status)
    },
    {
      key: 'actions',
      header: 'Chi tiết',
      align: 'center',
      render: (_, req) => (
        <Button
          size="sm"
          variant="outline"
          className="h-8 font-semibold text-xs"
          onClick={() => setComplaintDetail(req)}
        >
          <Eye size={14} className="mr-1" />
          Xem
        </Button>
      )
    }
  ];

  return (
    <div className="max-w-7xl mx-auto p-6 md:p-8 animate-in fade-in duration-300">
      {/* Header */}
      <header className="mb-8 flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-on-surface flex items-center gap-2.5">
            <FileText className="text-primary" />
            {activeTab === 'LATE_PAYMENT'
              ? 'Duyệt đơn xin gia hạn học phí'
              : activeTab === 'DAT_COMPLETION'
                ? 'Phê duyệt hoàn thành DAT'
                : 'Quản lý đơn khiếu nại'}
          </h1>
          <p className="text-on-surface-variant mt-1">
            {activeTab === 'LATE_PAYMENT'
              ? 'Xem và xử lý các yêu cầu nộp tiền muộn từ học viên của trung tâm.'
              : activeTab === 'DAT_COMPLETION'
                ? 'Xem và xử lý các yêu cầu xác nhận hoàn thành DAT Đường Trường từ Giảng viên.'
                : 'Xem danh sách đơn khiếu nại từ học viên và giáo viên (chỉ đọc).'}
          </p>
        </div>

        {/* Quick statistics */}
        <div className="flex gap-4">
          <div className="bg-surface border border-slate-100 rounded-xl px-4 py-2.5 shadow-md flex items-center gap-3">
            <div className={`p-2 rounded-xl ${activeTab === 'COMPLAINT' ? 'bg-orange-50 text-orange-600' : 'bg-amber-50 text-amber-600'}`}>
              {activeTab === 'COMPLAINT' ? <MessageSquare size={18} /> : <Clock size={18} />}
            </div>
            <div>
              <div className="text-xs text-disabled font-medium">
                {activeTab === 'LATE_PAYMENT' ? 'Chờ duyệt' : activeTab === 'COMPLAINT' ? 'Tổng khiếu nại' : 'Tổng số yêu cầu'}
              </div>
              <div className="text-sm font-bold text-on-surface">
                {activeTab === 'LATE_PAYMENT'
                  ? allRequests.filter(r => r.status === 'PENDING').length
                  : totalElements}
              </div>
            </div>
          </div>
          {activeTab === 'LATE_PAYMENT' && (
            <div className="bg-surface border border-slate-100 rounded-xl px-4 py-2.5 shadow-md flex items-center gap-3">
              <div className="p-2 bg-emerald-50 text-emerald-600 rounded-xl">
                <CheckCircle size={18} />
              </div>
              <div>
                <div className="text-xs text-disabled font-medium">Đã duyệt</div>
                <div className="text-sm font-bold text-on-surface">
                  {allRequests.filter(r => r.status === 'APPROVED').length}
                </div>
              </div>
            </div>
          )}
        </div>
      </header>

      {/* Tab Switcher */}
      <div className="flex border-b border-default mb-6 gap-6">
        <button
          onClick={() => handleTabChange('LATE_PAYMENT')}
          className={`pb-3 font-semibold text-sm transition-all border-b-2 px-1 ${activeTab === 'LATE_PAYMENT'
            ? 'border-primary text-primary shadow-[0_2px_0_0_rgba(59,130,246,1)]'
            : 'border-transparent text-on-surface-variant hover:text-on-surface'
            }`}
        >
          Gia hạn học phí
        </button>
        <button
          onClick={() => handleTabChange('DAT_COMPLETION')}
          className={`pb-3 font-semibold text-sm transition-all border-b-2 px-1 ${activeTab === 'DAT_COMPLETION'
            ? 'border-primary text-primary shadow-[0_2px_0_0_rgba(59,130,246,1)]'
            : 'border-transparent text-on-surface-variant hover:text-on-surface'
            }`}
        >
          Hoàn thành DAT Đường Trường
        </button>
        <button
          onClick={() => handleTabChange('COMPLAINT')}
          className={`pb-3 font-semibold text-sm transition-all border-b-2 px-1 flex items-center gap-1.5 ${activeTab === 'COMPLAINT'
            ? 'border-orange-500 text-orange-600 shadow-[0_2px_0_0_rgba(249,115,22,1)]'
            : 'border-transparent text-slate-500 hover:text-slate-800'
            }`}
        >
          <MessageSquare size={15} />
          Đơn khiếu nại
        </button>
      </div>

      {/* Control Panel */}
      <div className="bg-surface border border-default rounded-2xl p-5 shadow-md mb-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">

          {/* Tabs Filter */}
          <div className="flex bg-background p-1 rounded-xl w-fit">
            {(['ALL', 'PENDING', 'APPROVED', 'REJECTED'] as const).map((status) => {
              const label =
                status === 'ALL'
                  ? 'Tất cả'
                  : status === 'PENDING'
                    ? activeTab === 'COMPLAINT' ? 'Đang chờ' : 'Chờ duyệt'
                    : status === 'APPROVED'
                      ? activeTab === 'COMPLAINT' ? 'Đã xem' : 'Đã duyệt'
                      : 'Đã từ chối';
              return (
                <button
                  key={status}
                  onClick={() => {
                    setStatusFilter(status);
                    onPageChange(0); // Reset page on filter change
                  }}
                  className={`px-4 py-2 rounded-xl text-sm font-semibold transition-all ${statusFilter === status
                    ? 'bg-surface text-on-surface shadow-md'
                    : 'text-on-surface-variant hover:text-on-surface'
                    }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          {/* Search bar */}
          <div className="relative w-full md:max-w-xs">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-disabled" size={16} />
            <input
              type="text"
              placeholder={
                activeTab === 'LATE_PAYMENT'
                  ? "Tìm theo tên học viên..."
                  : activeTab === 'DAT_COMPLETION'
                    ? "Tìm học viên/giảng viên..."
                    : "Tìm theo tên người gửi/tiêu đề..."
              }
              value={searchQuery}
              onChange={(e) => {
                setSearchQuery(e.target.value);
                onPageChange(0); // Reset page on search change
              }}
              className="w-full pl-10 pr-4 py-2 text-sm border border-strong rounded-xl focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary shadow-md"
            />
          </div>
        </div>
      </div>

      {/* Requests Table */}
      <div className="space-y-4">
        {activeTab === 'LATE_PAYMENT' ? (
          <Table
            data={filteredRequests as unknown as Record<string, unknown>[]}
            columns={columns as unknown as TableColumn<Record<string, unknown>>[]}
            loading={isDataLoading}
            emptyMessage="Không tìm thấy yêu cầu gia hạn học phí nào phù hợp."
            rowKey="latePaymentRequestId"
          />
        ) : activeTab === 'DAT_COMPLETION' ? (
          <Table
            data={datRequests as unknown as Record<string, unknown>[]}
            columns={datColumns as unknown as TableColumn<Record<string, unknown>>[]}
            loading={isDataLoading}
            emptyMessage="Không tìm thấy yêu cầu hoàn thành DAT nào phù hợp."
            rowKey="datCompletionRequestId"
          />
        ) : (
          <Table
            data={filteredComplaints as unknown as Record<string, unknown>[]}
            columns={complaintColumns as unknown as TableColumn<Record<string, unknown>>[]}
            loading={isDataLoading}
            emptyMessage="Không tìm thấy đơn khiếu nại nào."
            rowKey="complaintRequestId"
          />
        )}

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="bg-surface border border-default rounded-2xl p-4 shadow-md">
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

      {/* Double confirmation modal on Late Payment approval */}
      {approveTarget && (
        <ConfirmDialog
          open={approveTarget !== null}
          onClose={() => setApproveTarget(null)}
          onConfirm={handleApprove}
          title="Xác nhận duyệt gia hạn học phí"
          message={
            <div className="space-y-3">
              <p className="text-sm text-neutral-500">
                Bạn có chắc chắn muốn duyệt đơn xin gia hạn học phí này không? Hạn thanh toán mới sẽ tự động cập nhật vào hệ thống.
              </p>
              <LatePaymentDetailsCard req={approveTarget} />
            </div>
          }
          variant="info"
          confirmLabel="Duyệt yêu cầu"
          cancelLabel="Quay lại"
          loading={approveMutation.isPending}
        />
      )}

      {/* Reason Dialog on Late Payment Rejection */}
      {rejectTarget && (
        <Modal
          open={rejectTarget !== null}
          onClose={() => {
            setRejectTarget(null);
            setRejectReasonInput('');
            setRejectError('');
          }}
          title="Từ chối yêu cầu gia hạn học phí"
          size="md"
        >
          <form onSubmit={handleReject} className="space-y-4">
            <div>
              <p className="text-sm text-slate-500 mb-3">
                Bạn đang từ chối yêu cầu gia hạn học phí dưới đây. Vui lòng nhập lý do từ chối để ghi nhận vào hệ thống.
              </p>
              <p className="text-sm text-on-surface-variant mb-3">
                Nhập lý do từ chối yêu cầu gia hạn học phí của học viên{' '}
                <strong className="text-on-surface">{rejectTarget.learnerName}</strong>. Lý do này sẽ được ghi nhận vào hệ thống.
              </p>

              <LatePaymentDetailsCard req={rejectTarget} />

              <div className="mt-4">
                <label className="block text-xs font-bold uppercase tracking-wider text-disabled mb-2">
                  Lý do từ chối
                </label>
                <textarea
                  value={rejectReasonInput}
                  onChange={(e) => {
                    setRejectReasonInput(e.target.value);
                    if (e.target.value.trim().length >= 5) setRejectError('');
                  }}
                  rows={4}
                  placeholder="Ví dụ: Đợt học phí này đã quá hạn quá lâu hoặc học viên không cung cấp đủ bằng chứng xác thực..."
                  className={`w-full rounded-xl border p-3 text-sm focus:outline-none focus:ring-1 shadow-md ${rejectError
                    ? 'border-red-400 focus:border-red-400 focus:ring-red-400'
                    : 'border-strong focus:border-primary focus:ring-primary'
                    }`}
                />
                {rejectError && (
                  <p className="mt-1.5 text-xs font-semibold text-red-600 flex items-center gap-1">
                    <AlertCircle size={12} />
                    {rejectError}
                  </p>
                )}
              </div>
            </div>

            <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setRejectTarget(null);
                  setRejectReasonInput('');
                  setRejectError('');
                }}
                disabled={rejectMutation.isPending}
                className="font-semibold text-xs h-9"
              >
                Hủy bỏ
              </Button>
              <Button
                type="submit"
                variant="error"
                loading={rejectMutation.isPending}
                className="font-semibold text-xs h-9"
              >
                Xác nhận từ chối
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Double confirmation modal on DAT approval */}
      {approveDatTarget && (
        <ConfirmDialog
          open={approveDatTarget !== null}
          onClose={() => setApproveDatTarget(null)}
          onConfirm={handleApproveDat}
          title="Xác nhận duyệt hoàn thành DAT"
          message={`Bạn có chắc chắn muốn duyệt yêu cầu hoàn thành DAT Đường Trường của học viên ${approveDatTarget.learnerName} không?`}
          variant="info"
          confirmLabel="Duyệt yêu cầu"
          cancelLabel="Quay lại"
          loading={approveDatMutation.isPending}
        />
      )}

      {/* Reason Dialog on DAT Rejection */}
      {rejectDatTarget && (
        <Modal
          open={rejectDatTarget !== null}
          onClose={() => {
            setRejectDatTarget(null);
            setRejectDatReasonInput('');
            setRejectDatError('');
          }}
          title="Từ chối yêu cầu hoàn thành DAT"
          size="md"
        >
          <form onSubmit={handleRejectDat} className="space-y-4">
            <div>
              <p className="text-sm text-on-surface-variant mb-3">
                Nhập lý do từ chối yêu cầu hoàn thành DAT Đường Trường của học viên{' '}
                <strong className="text-on-surface">{rejectDatTarget.learnerName}</strong>. Lý do này sẽ được gửi email thông báo cho giảng viên {rejectDatTarget.instructorName}.
              </p>

              <label className="block text-xs font-bold uppercase tracking-wider text-disabled mb-2">
                Lý do từ chối
              </label>
              <textarea
                value={rejectDatReasonInput}
                onChange={(e) => {
                  setRejectDatReasonInput(e.target.value);
                  if (e.target.value.trim().length >= 5) setRejectDatError('');
                }}
                rows={4}
                placeholder="Ví dụ: Quãng đường hoặc số giờ học thực hành chưa đạt yêu cầu bắt buộc..."
                className={`w-full rounded-xl border p-3 text-sm focus:outline-none focus:ring-1 shadow-md ${rejectDatError
                  ? 'border-red-400 focus:border-red-400 focus:ring-red-400'
                  : 'border-strong focus:border-primary focus:ring-primary'
                  }`}
              />
              {rejectDatError && (
                <p className="mt-1.5 text-xs font-semibold text-red-600 flex items-center gap-1">
                  <AlertCircle size={12} />
                  {rejectDatError}
                </p>
              )}
            </div>

            <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setRejectDatTarget(null);
                  setRejectDatReasonInput('');
                  setRejectDatError('');
                }}
                disabled={rejectDatMutation.isPending}
                className="font-semibold text-xs h-9"
              >
                Hủy bỏ
              </Button>
              <Button
                type="submit"
                variant="error"
                loading={rejectDatMutation.isPending}
                className="font-semibold text-xs h-9"
              >
                Xác nhận từ chối
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Complaint Detail Modal (Read-Only) */}
      {complaintDetail && (
        <Modal
          open={complaintDetail !== null}
          onClose={() => setComplaintDetail(null)}
          title="Chi tiết đơn khiếu nại"
          size="lg"
        >
          <div className="space-y-5">
            {/* Submitter Info */}
            <div className="flex items-center gap-3 bg-slate-50 rounded-xl p-4">
              <Avatar name={complaintDetail.submitterName || 'N/A'} size="md" />
              <div>
                <div className="font-bold text-slate-900">{complaintDetail.submitterName || 'N/A'}</div>
                <div className="text-xs text-slate-500 font-medium">{complaintDetail.submitterRole || 'Người dùng'}</div>
              </div>
              <div className="ml-auto">
                {getStatusBadgeComponent(complaintDetail.status)}
              </div>
            </div>

            {/* Title */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                Tiêu đề
              </label>
              <p className="text-slate-800 font-semibold">{complaintDetail.title}</p>
            </div>

            {/* Content */}
            <div>
              <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                Nội dung khiếu nại
              </label>
              <div className="bg-slate-50 border border-slate-200 rounded-xl p-4">
                <p className="text-slate-700 text-sm whitespace-pre-wrap leading-relaxed">{complaintDetail.content}</p>
              </div>
            </div>

            {/* Evidence Image */}
            {complaintDetail.evidenceImage && (
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                  Ảnh minh chứng
                </label>
                <div className="border border-slate-200 rounded-xl overflow-hidden">
                  <img
                    src={complaintDetail.evidenceImage}
                    alt="Minh chứng khiếu nại"
                    className="w-full max-h-96 object-contain bg-slate-50"
                  />
                </div>
              </div>
            )}

            {/* Notes if processed */}
            {complaintDetail.status !== 'PENDING' && complaintDetail.notes && (
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                  {complaintDetail.status === 'APPROVED' ? 'Ghi chú phê duyệt' : 'Ghi chú/Lý do từ chối'}
                </label>
                <div className={`rounded-xl p-4 border ${
                  complaintDetail.status === 'APPROVED'
                    ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                    : 'bg-rose-50 border-rose-200 text-rose-800'
                }`}>
                  <p className="text-sm whitespace-pre-wrap leading-relaxed">{complaintDetail.notes}</p>
                </div>
              </div>
            )}

            {/* Timestamps */}
            <div className="flex gap-6 text-xs text-slate-500 pt-3 border-t border-slate-100">
              <div className="flex items-center gap-1.5">
                <Clock size={12} />
                <span>Ngày gửi: {formatDateTime(complaintDetail.createdAt)}</span>
              </div>
              {complaintDetail.updatedAt && complaintDetail.updatedAt !== complaintDetail.createdAt && (
                <div className="flex items-center gap-1.5">
                  <Clock size={12} />
                  <span>Cập nhật: {formatDateTime(complaintDetail.updatedAt)}</span>
                </div>
              )}
            </div>

            {/* Close & Action buttons */}
            <div className="flex justify-end gap-3 pt-2">
              {complaintDetail.status === 'PENDING' && (
                <>
                  <Button
                    variant="outline"
                    className="text-red-650 border-red-200 hover:bg-red-50 hover:text-red-700 font-semibold text-xs h-9"
                    onClick={() => {
                      setRejectComplaintTarget(complaintDetail);
                      setComplaintNotes('');
                      setComplaintNotesError('');
                    }}
                  >
                    Từ chối
                  </Button>
                  <Button
                    variant="primary"
                    className="font-semibold text-xs h-9"
                    onClick={() => {
                      setApproveComplaintTarget(complaintDetail);
                      setComplaintNotes('');
                      setComplaintNotesError('');
                    }}
                  >
                    Duyệt
                  </Button>
                </>
              )}
              <Button
                variant="outline"
                onClick={() => setComplaintDetail(null)}
                className="font-semibold text-xs h-9"
              >
                Đóng
              </Button>
            </div>
          </div>
        </Modal>
      )}

      {/* Approve Complaint Confirmation Modal */}
      {approveComplaintTarget && (
        <Modal
          open={approveComplaintTarget !== null}
          onClose={() => {
            setApproveComplaintTarget(null);
            setComplaintNotes('');
            setComplaintNotesError('');
          }}
          title="Xác nhận duyệt đơn khiếu nại"
          size="md"
        >
          <form onSubmit={handleApproveComplaintSubmit} className="space-y-4">
            <div>
              <p className="text-sm text-slate-500 mb-3">
                Bạn đang phê duyệt đơn khiếu nại của <strong>{approveComplaintTarget.submitterName}</strong>. Vui lòng nhập ghi chú thêm (nếu có).
              </p>

              <label className="block text-xs font-bold uppercase tracking-wider text-disabled mb-2">
                Ghi chú thêm (Tùy chọn)
              </label>
              <textarea
                value={complaintNotes}
                onChange={(e) => {
                  setComplaintNotes(e.target.value);
                  if (e.target.value.length <= 200) {
                    setComplaintNotesError('');
                  } else {
                    setComplaintNotesError('Ghi chú không được vượt quá 200 ký tự');
                  }
                }}
                rows={4}
                placeholder="Nhập ghi chú thêm nếu cần..."
                className={`w-full rounded-xl border p-3 text-sm focus:outline-none focus:ring-1 shadow-md ${complaintNotesError
                  ? 'border-red-400 focus:border-red-400 focus:ring-red-400'
                  : 'border-strong focus:border-primary focus:ring-primary'
                  }`}
              />
              {complaintNotesError && (
                <p className="mt-1.5 text-xs font-semibold text-red-600 flex items-center gap-1">
                  <AlertCircle size={12} />
                  {complaintNotesError}
                </p>
              )}
            </div>

            <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setApproveComplaintTarget(null);
                  setComplaintNotes('');
                  setComplaintNotesError('');
                }}
                disabled={approveComplaintMutation.isPending}
                className="font-semibold text-xs h-9"
              >
                Hủy bỏ
              </Button>
              <Button
                type="submit"
                variant="primary"
                loading={approveComplaintMutation.isPending}
                className="font-semibold text-xs h-9"
              >
                Xác nhận
              </Button>
            </div>
          </form>
        </Modal>
      )}

      {/* Reject Complaint Confirmation Modal */}
      {rejectComplaintTarget && (
        <Modal
          open={rejectComplaintTarget !== null}
          onClose={() => {
            setRejectComplaintTarget(null);
            setComplaintNotes('');
            setComplaintNotesError('');
          }}
          title="Từ chối đơn khiếu nại"
          size="md"
        >
          <form onSubmit={handleRejectComplaintSubmit} className="space-y-4">
            <div>
              <p className="text-sm text-slate-500 mb-3">
                Bạn đang từ chối đơn khiếu nại của <strong>{rejectComplaintTarget.submitterName}</strong>. Vui lòng nhập ghi chú/lý do từ chối (tùy chọn).
              </p>

              <label className="block text-xs font-bold uppercase tracking-wider text-disabled mb-2">
                Ghi chú/Lý do từ chối (Tùy chọn)
              </label>
              <textarea
                value={complaintNotes}
                onChange={(e) => {
                  setComplaintNotes(e.target.value);
                  if (e.target.value.length <= 200) {
                    setComplaintNotesError('');
                  } else {
                    setComplaintNotesError('Ghi chú không được vượt quá 200 ký tự');
                  }
                }}
                rows={4}
                placeholder="Nhập lý do từ chối..."
                className={`w-full rounded-xl border p-3 text-sm focus:outline-none focus:ring-1 shadow-md ${complaintNotesError
                  ? 'border-red-400 focus:border-red-400 focus:ring-red-400'
                  : 'border-strong focus:border-primary focus:ring-primary'
                  }`}
              />
              {complaintNotesError && (
                <p className="mt-1.5 text-xs font-semibold text-red-600 flex items-center gap-1">
                  <AlertCircle size={12} />
                  {complaintNotesError}
                </p>
              )}
            </div>

            <div className="flex justify-end gap-3 pt-3 border-t border-slate-100">
              <Button
                type="button"
                variant="outline"
                onClick={() => {
                  setRejectComplaintTarget(null);
                  setComplaintNotes('');
                  setComplaintNotesError('');
                }}
                disabled={rejectComplaintMutation.isPending}
                className="font-semibold text-xs h-9"
              >
                Hủy bỏ
              </Button>
              <Button
                type="submit"
                variant="error"
                loading={rejectComplaintMutation.isPending}
                className="font-semibold text-xs h-9"
              >
                Xác nhận
              </Button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
