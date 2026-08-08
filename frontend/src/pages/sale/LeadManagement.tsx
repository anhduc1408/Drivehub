import React, { useState } from 'react';
import { useForm, Controller } from 'react-hook-form';
import { useToast } from '@/hooks';
import {
  useLeads,
  useLead,
  useUpdateLeadStatus,
  useActiveCourses
} from '@/hooks/useLead';
import {
  Table,
  Button,
  Modal,
  Badge,
  Pagination,
  LoadingSpinner,
  EmptyState
} from '@/components/ui';
import type { Lead, LeadStatus } from '@/types/lead';
import type { TableColumn } from '@/types';
import {
  Search,
  Filter,
  Eye,
  Calendar,
  User,
  Phone,
  Mail,
  MessageSquare,
  FileText,
  Clock,
  CheckCircle2,
  AlertCircle
} from 'lucide-react';
import { format } from 'date-fns';

const STATUS_LABELS: Record<LeadStatus, { label: string; variant: 'warning' | 'info' | 'primary' | 'success' | 'secondary' }> = {
  NEW: { label: 'Mới', variant: 'warning' },
  CONTACTED: { label: 'Đã xem', variant: 'info' },
  INTERESTED: { label: 'Đã liên hệ', variant: 'primary' },
  CONVERTED: { label: 'Đã chốt', variant: 'success' },
  DEAD: { label: 'Không có nhu cầu', variant: 'secondary' }
};

interface StatusUpdateFormInput {
  status: LeadStatus;
  note: string;
}

export default function LeadManagement() {
  const { success: toastSuccess, error: toastError } = useToast();

  // Search & Filters State
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<LeadStatus | ''>('');
  const [courseFilter, setCourseFilter] = useState<number | ''>('');

  // Detail Modal State
  const [selectedLeadId, setSelectedLeadId] = useState<number | null>(null);

  // Queries
  const queryParams = {
    page,
    size: 10,
    search: search || undefined,
    status: statusFilter || undefined,
    courseId: courseFilter || undefined
  };

  const { data: leadsRes, isLoading: isLeadsLoading, refetch: refetchLeads } = useLeads(queryParams);
  const { data: courses } = useActiveCourses();
  const { data: leadDetail, isLoading: isDetailLoading, refetch: refetchDetail } = useLead(selectedLeadId || 0);

  // Mutations
  const updateStatusMutation = useUpdateLeadStatus();

  // Status Form
  const {
    control,
    handleSubmit,
    setValue,
    reset,
    watch,
    formState: { isSubmitting }
  } = useForm<StatusUpdateFormInput>({
    defaultValues: {
      status: 'NEW',
      note: ''
    }
  });

  const selectedStatus = watch('status');

  // Open lead detail modal
  const handleViewDetail = (lead: Lead) => {
    setSelectedLeadId(lead.leadId);
    reset({
      status: lead.status,
      note: ''
    });
  };

  const handleCloseDetail = () => {
    setSelectedLeadId(null);
  };

  // Submit Status Update
  const onSubmitStatusUpdate = async (formData: StatusUpdateFormInput) => {
    if (!selectedLeadId || !leadDetail) return;

    // Client validation: Enforce BR-35 (reversion constraint)
    if (leadDetail.status !== 'NEW' && formData.status === 'NEW') {
      toastError('Lỗi cập nhật', 'Không thể chuyển trạng thái khách hàng về Mới sau khi đã được xử lý.');
      return;
    }

    // Client validation: Exception E1 (care note must not be blank for Converted or Dead)
    if ((formData.status === 'CONVERTED' || formData.status === 'DEAD') && !formData.note.trim()) {
      toastError('Lỗi cập nhật', 'Vui lòng nhập lý do hoặc nội dung ghi chú tư vấn.');
      return;
    }

    try {
      await updateStatusMutation.mutateAsync({
        id: selectedLeadId,
        status: formData.status,
        note: formData.note
      });
      toastSuccess('Thành công', 'Cập nhật trạng thái khách hàng thành công!');
      setValue('note', '');
      refetchDetail();
      refetchLeads();
    } catch (err: any) {
      toastError('Thao tác thất bại', err?.response?.data?.message || 'Không thể cập nhật trạng thái');
    }
  };

  // Table Columns Definition
  const columns: TableColumn<Lead>[] = [
    {
      key: 'name',
      header: 'Họ và tên',
      render: (_, row) => (
        <div className={row.status === 'NEW' ? 'font-bold text-neutral-900' : 'text-neutral-700'}>
          {row.name}
        </div>
      )
    },
    {
      key: 'phone',
      header: 'Số điện thoại',
      render: (_, row) => (
        <div className={`font-mono ${row.status === 'NEW' ? 'font-bold text-neutral-900' : 'text-neutral-600'}`}>
          {row.phone}
        </div>
      )
    },
    {
      key: 'courseName',
      header: 'Khóa học quan tâm',
      render: (_, row) => <span className="text-neutral-700 font-medium">{row.courseName}</span>
    },
    {
      key: 'createdAt',
      header: 'Ngày đăng ký',
      width: '160px',
      render: (_, row) => (
        <div className="text-xs text-neutral-500">
          {row.createdAt ? format(new Date(row.createdAt), 'dd/MM/yyyy HH:mm') : '—'}
        </div>
      )
    },
    {
      key: 'status',
      header: 'Trạng thái',
      width: '180px',
      render: (_, row) => {
        const config = STATUS_LABELS[row.status] || { label: row.status, variant: 'secondary' };
        return (
          <Badge
            variant={config.variant}
            label={config.label}
            className={row.status === 'NEW' ? 'ring-2 ring-amber-300 animate-pulse font-extrabold' : 'font-medium'}
          />
        );
      }
    },
    {
      key: 'actions',
      header: 'Thao tác',
      width: '120px',
      align: 'center',
      render: (_, row) => (
        <Button
          variant="outline"
          size="sm"
          onClick={() => handleViewDetail(row)}
          className="flex items-center gap-1.5 border-blue-200 text-blue-600 hover:bg-blue-50"
        >
          <Eye size={14} />
          <span>Chi tiết</span>
        </Button>
      )
    }
  ];

  return (
    <div className="p-6 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold text-neutral-900">Quản lý khách hàng tiềm năng</h1>
        <p className="text-sm text-neutral-500 mt-1">
          Theo dõi thông tin và chăm sóc danh sách khách hàng tiềm năng được phân công.
        </p>
      </div>

      {/* Filter Controls */}
      <div className="flex flex-col md:flex-row items-center gap-3 bg-neutral-50 border border-neutral-200 rounded-xl p-4">
        <div className="relative flex-1 w-full">
          <Search className="absolute left-3 top-2.5 text-neutral-400" size={16} />
          <input
            type="text"
            placeholder="Tìm theo tên hoặc số điện thoại..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(1);
            }}
            className="w-full pl-9 pr-4 py-2 border border-neutral-300 rounded-lg bg-white text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 text-neutral-800"
          />
        </div>
        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          <div className="flex items-center gap-1.5 shrink-0">
            <Filter size={15} className="text-neutral-400" />
            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as LeadStatus | '');
                setPage(1);
              }}
              className="px-3 py-2 border border-neutral-300 rounded-lg bg-white text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 text-neutral-700 min-w-[140px]"
            >
              <option value="">Tất cả trạng thái</option>
              {Object.entries(STATUS_LABELS).map(([key, value]) => (
                <option key={key} value={key}>
                  {value.label}
                </option>
              ))}
            </select>
          </div>
          <select
            value={courseFilter}
            onChange={(e) => {
              setCourseFilter(e.target.value ? Number(e.target.value) : '');
              setPage(1);
            }}
            className="w-full md:w-56 px-3 py-2 border border-neutral-300 rounded-lg bg-white text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 text-neutral-700"
          >
            <option value="">Tất cả khóa học</option>
            {courses?.map((c) => (
              <option key={c.courseId} value={c.courseId}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Grid List Table */}
      <div className="bg-white rounded-xl shadow-sm overflow-hidden border border-neutral-200">
        <Table<any>
          columns={columns}
          data={leadsRes?.data ?? []}
          loading={isLeadsLoading}
          emptyMessage="Không tìm thấy khách hàng nào phù hợp"
          rowKey="leadId"
        />
        {leadsRes && leadsRes.totalPages > 1 && (
          <div className="p-4 border-t border-neutral-200 flex justify-end">
            <Pagination
              page={page - 1}
              totalPages={leadsRes.totalPages}
              totalElements={leadsRes.totalElements}
              size={10}
              onPageChange={(p) => setPage(p + 1)}
            />
          </div>
        )}
      </div>

      {/* Lead Detail Modal Overlay */}
      {selectedLeadId && (
        <Modal
          open={!!selectedLeadId}
          onClose={handleCloseDetail}
          title="Chi tiết khách hàng tiềm năng"
          size="full"
        >
          {isDetailLoading || !leadDetail ? (
            <div className="flex items-center justify-center py-20">
              <LoadingSpinner size="md" />
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 max-h-[80vh] overflow-y-auto pr-2">
              {/* Profile Card & Customer Notes */}
              <div className="lg:col-span-3 space-y-5">
                <div className="bg-neutral-50 rounded-2xl p-5 border border-neutral-200 space-y-4">
                  <div className="flex items-center gap-3 border-b border-neutral-200 pb-3">
                    <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center text-blue-600 font-bold text-lg">
                      {leadDetail.name.charAt(0)}
                    </div>
                    <div>
                      <h3 className="font-bold text-neutral-900 text-base">{leadDetail.name}</h3>
                      <div className="flex items-center gap-1.5 mt-0.5">
                        <Badge
                          variant={STATUS_LABELS[leadDetail.status]?.variant || 'secondary'}
                          label={STATUS_LABELS[leadDetail.status]?.label || leadDetail.status}
                          className="text-xs"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
                    <div className="space-y-1">
                      <span className="text-xs text-neutral-400 font-semibold uppercase">Số điện thoại</span>
                      <div className="flex items-center gap-1.5 text-neutral-800 font-mono font-medium">
                        <Phone size={14} className="text-neutral-400 shrink-0" />
                        {leadDetail.phone}
                      </div>
                    </div>
                    <div className="space-y-1">
                      <span className="text-xs text-neutral-400 font-semibold uppercase">Email</span>
                      <div className="flex items-center gap-1.5 text-neutral-800 font-medium">
                        <Mail size={14} className="text-neutral-400 shrink-0" />
                        {leadDetail.email || 'Chưa cung cấp'}
                      </div>
                    </div>
                    <div className="space-y-1">
                      <span className="text-xs text-neutral-400 font-semibold uppercase">Khóa học đăng ký</span>
                      <div className="text-neutral-800 font-medium">{leadDetail.courseName}</div>
                    </div>
                    <div className="space-y-1">
                      <span className="text-xs text-neutral-400 font-semibold uppercase">Ngày hẹn tư vấn</span>
                      <div className="flex items-center gap-1.5 text-neutral-800 font-medium">
                        <Calendar size={14} className="text-neutral-400 shrink-0" />
                        {leadDetail.timeToCall || 'Bất kỳ lúc nào'}
                      </div>
                    </div>
                  </div>
                </div>

                {/* Highlighted Customer Notes Section */}
                <div className="space-y-2">
                  <h4 className="text-xs font-bold text-neutral-400 uppercase tracking-wider">Ghi chú từ khách hàng</h4>
                  <div className="p-4 rounded-xl bg-blue-50 border-l-4 border-blue-500 text-neutral-800 text-sm leading-relaxed shadow-sm">
                    {leadDetail.note?.trim() ? leadDetail.note : 'Không có ghi chú bổ sung từ khách hàng.'}
                  </div>
                </div>

                {/* Interaction Status Controller Form */}
                <div className="bg-neutral-50 rounded-2xl p-5 border border-neutral-200 space-y-4">
                  <h4 className="font-bold text-neutral-900 text-sm border-b border-neutral-200 pb-2">Cập nhật tiến trình chăm sóc</h4>
                  <form onSubmit={handleSubmit(onSubmitStatusUpdate)} className="space-y-4">
                    <div className="grid grid-cols-1 gap-4">
                      <div>
                        <label className="block text-xs font-semibold text-neutral-500 uppercase mb-1">Trạng thái chăm sóc</label>
                        <Controller
                          name="status"
                          control={control}
                          render={({ field }) => (
                            <select
                              {...field}
                              className="w-full px-3.5 py-2 border border-neutral-300 rounded-lg bg-white text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 text-neutral-800 font-medium"
                            >
                              {Object.entries(STATUS_LABELS).map(([key, val]) => (
                                <option key={key} value={key} disabled={leadDetail.status !== 'NEW' && key === 'NEW'}>
                                  {val.label}
                                </option>
                              ))}
                            </select>
                          )}
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-semibold text-neutral-500 uppercase mb-1">
                          Nội dung trao đổi / Ghi chú tư vấn
                          {(selectedStatus === 'CONVERTED' || selectedStatus === 'DEAD') && (
                            <span className="text-rose-500 ml-1 font-bold">*</span>
                          )}
                        </label>
                        <Controller
                          name="note"
                          control={control}
                          render={({ field }) => (
                            <textarea
                              {...field}
                              rows={3}
                              placeholder="Nhập nội dung tư vấn, phản hồi của khách hàng, lý do chốt/hủy..."
                              className="w-full px-3.5 py-2 border border-neutral-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 text-neutral-800"
                            />
                          )}
                        />
                      </div>
                    </div>
                    <div className="flex justify-end">
                      <Button
                        type="submit"
                        disabled={isSubmitting}
                        className="bg-blue-600 text-white font-semibold flex items-center justify-center gap-1.5"
                      >
                        {isSubmitting ? <LoadingSpinner size="sm" /> : 'Lưu cập nhật'}
                      </Button>
                    </div>
                  </form>
                </div>
              </div>

              {/* Care Timeline Logs */}
              <div className="lg:col-span-2 space-y-4 flex flex-col">
                <h4 className="text-xs font-bold text-neutral-400 uppercase tracking-wider flex items-center gap-1.5 shrink-0">
                  <Clock size={14} />
                  <span>Lịch sử chăm sóc</span>
                </h4>
                <div className="flex-1 border border-neutral-200 rounded-2xl bg-white p-4 max-h-[500px] overflow-y-auto space-y-5">
                  {leadDetail.histories && leadDetail.histories.length > 0 ? (
                    <div className="relative border-l-2 border-neutral-100 pl-4 space-y-6 ml-2">
                      {leadDetail.histories.map((h, i) => {
                        const statusConfig = STATUS_LABELS[h.status as LeadStatus] || { label: h.status, variant: 'secondary' };
                        return (
                          <div key={i} className="relative">
                            {/* Bullet icon */}
                            <span className="absolute -left-[25px] top-0 bg-white border-2 border-blue-500 rounded-full w-4 h-4 flex items-center justify-center" />
                            <div className="space-y-1">
                              <div className="flex items-center justify-between gap-2">
                                <Badge variant={statusConfig.variant} label={statusConfig.label} className="text-[10px] py-0 px-1.5 font-semibold" />
                                <span className="text-[10px] text-neutral-400 font-mono">
                                  {h.createdAt ? format(new Date(h.createdAt), 'dd/MM HH:mm') : ''}
                                </span>
                              </div>
                              <p className="text-xs text-neutral-700 bg-neutral-50 border border-neutral-100 rounded-lg p-2 mt-1 whitespace-pre-line leading-relaxed">
                                {h.note || 'Không có nội dung tư vấn'}
                              </p>
                              <div className="text-[9px] text-neutral-400 flex items-center gap-1 justify-end font-medium">
                                <User size={10} />
                                <span>{h.creatorName} ({h.createdBy})</span>
                              </div>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="flex flex-col items-center justify-center py-20 text-neutral-400 text-center">
                      <MessageSquare size={24} className="opacity-40 mb-2" />
                      <p className="text-xs">Chưa có lịch sử chăm sóc.</p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </Modal>
      )}
    </div>
  );
}
