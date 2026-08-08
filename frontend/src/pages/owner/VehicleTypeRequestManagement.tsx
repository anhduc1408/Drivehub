import { useState } from 'react';
import { Table, Badge, Button, Select, Pagination, Modal } from '@/components/ui';
import { useToast } from '@/hooks';
import {
  useAllVehicleTypeRequests,
  useApproveVehicleTypeRequest,
  useRejectVehicleTypeRequest,
} from '@/hooks/useVehicleTypeRequest';
import type { VehicleTypeRequestResponse, VehicleTypeRequestStatus } from '@/types/vehicleTypeRequest';
import { getErrorMessage } from '@/lib/utils';
import { Car, CheckCircle, XCircle, Filter } from 'lucide-react';

const STATUS_OPTIONS = [
  { label: 'Tất cả trạng thái', value: '' },
  { label: '⏳ Chờ duyệt', value: 'PENDING' },
  { label: '✅ Đã duyệt', value: 'APPROVED' },
  { label: '❌ Đã từ chối', value: 'REJECTED' },
];

export default function VehicleTypeRequestManagement() {
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);
  const { error: toastError } = useToast();

  const [statusFilter, setStatusFilter] = useState<VehicleTypeRequestStatus | ''>('');
  const [rejectModalOpen, setRejectModalOpen] = useState(false);
  const [selectedRequest, setSelectedRequest] = useState<VehicleTypeRequestResponse | null>(null);
  const [rejectReason, setRejectReason] = useState('');

  const { data, isLoading } = useAllVehicleTypeRequests(
    statusFilter as VehicleTypeRequestStatus | undefined,
    page,
    size
  );

  const approveMutation = useApproveVehicleTypeRequest();
  const rejectMutation = useRejectVehicleTypeRequest();

  const requests = data?.data || [];
  const totalPages = data?.totalPages || 0;
  const totalElements = data?.totalElements || 0;

  const handleApprove = async (req: VehicleTypeRequestResponse) => {
    try {
      await approveMutation.mutateAsync(req.vehicleTypeRequestId);
    } catch (err) {
      toastError('Phê duyệt thất bại', getErrorMessage(err));
    }
  };

  const handleOpenReject = (req: VehicleTypeRequestResponse) => {
    setSelectedRequest(req);
    setRejectReason('');
    setRejectModalOpen(true);
  };

  const handleReject = async () => {
    if (!selectedRequest || !rejectReason.trim()) return;
    try {
      await rejectMutation.mutateAsync({
        id: selectedRequest.vehicleTypeRequestId,
        rejectReason: rejectReason.trim(),
      });
      setRejectModalOpen(false);
    } catch (err) {
      toastError('Từ chối thất bại', getErrorMessage(err));
    }
  };

  const statusBadge = (status: VehicleTypeRequestStatus) => {
    if (status === 'PENDING') return <Badge variant="warning" label="Chờ duyệt" />;
    if (status === 'APPROVED') return <Badge variant="success" label="Đã duyệt" />;
    return <Badge variant="error" label="Từ chối" />;
  };

  const columns = [
    {
      key: 'instructor',
      header: 'Giảng viên',
      render: (_: any, row: any) => {
        const r = row as VehicleTypeRequestResponse;
        return (
          <div>
            <div className="font-semibold text-sm text-on-surface">{r.instructorName ?? '—'}</div>
            <div className="text-xs text-on-surface-variant">{r.instructorEmail}</div>
          </div>
        );
      },
    },
    {
      key: 'booking',
      header: 'Buổi dạy',
      render: (_: any, row: any) => {
        const r = row as VehicleTypeRequestResponse;
        return (
          <div>
            <div className="font-semibold text-sm">{r.bookingDate?.split('-').reverse().join('/')}</div>
            <div className="text-xs text-on-surface-variant">Ca {r.timeSlot} · {r.learnerName}</div>
          </div>
        );
      },
    },
    {
      key: 'requestedType',
      header: 'Loại xe xin',
      render: (_: any, row: any) => {
        const r = row as VehicleTypeRequestResponse;
        return (
          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold ${
            r.requestedType === 'PRIVATE_VEHICLE'
              ? 'bg-violet-100 text-violet-800'
              : 'bg-sky-100 text-sky-800'
          }`}>
            {r.requestedType === 'PRIVATE_VEHICLE' ? '🚗' : '🏢'} {r.requestedTypeLabel}
          </span>
        );
      },
    },
    {
      key: 'note',
      header: 'Ghi chú',
      render: (_: any, row: any) => {
        const r = row as VehicleTypeRequestResponse;
        return <span className="text-xs text-neutral-600">{r.note || '—'}</span>;
      },
    },
    {
      key: 'status',
      header: 'Trạng thái',
      render: (_: any, row: any) => statusBadge((row as VehicleTypeRequestResponse).status),
    },
    {
      key: 'actions',
      header: 'Thao tác',
      render: (_: any, row: any) => {
        const r = row as VehicleTypeRequestResponse;
        if (r.status !== 'PENDING') {
          return (
            <span className="text-xs text-neutral-400">
              {r.reviewedByName ? `Đã xử lý bởi ${r.reviewedByName}` : '—'}
            </span>
          );
        }
        return (
          <div className="flex items-center gap-1.5">
            <Button
              variant="outline"
              size="xs"
              className="text-emerald-700 border-emerald-200 hover:bg-emerald-50"
              loading={approveMutation.isPending}
              onClick={() => handleApprove(r)}
            >
              <CheckCircle size={13} className="mr-1" /> Duyệt
            </Button>
            <Button
              variant="outline"
              size="xs"
              className="text-rose-700 border-rose-200 hover:bg-rose-50"
              onClick={() => handleOpenReject(r)}
            >
              <XCircle size={13} className="mr-1" /> Từ chối
            </Button>
          </div>
        );
      },
    },
  ];

  return (
    <div className="flex-1 overflow-y-auto p-4 md:p-8">
      <div className="max-w-[1440px] mx-auto space-y-6">

        {/* Header */}
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4 border-b border-outline-variant pb-5">
          <div>
            <h1 className="text-3xl font-extrabold text-on-surface tracking-tight flex items-center gap-3">
              <Car size={28} className="text-indigo-600" />
              Yêu cầu xác nhận loại xe
            </h1>
            <p className="text-base text-on-surface-variant mt-1">
              Quản lý và phê duyệt yêu cầu xác nhận loại xe từ giảng viên.
            </p>
          </div>
        </div>

        {/* Filter */}
        <div className="flex gap-3 bg-surface p-4 rounded-xl border border-outline-variant shadow-md">
          <Filter size={18} className="text-on-surface-variant self-center" />
          <div className="w-56">
            <Select
              options={STATUS_OPTIONS}
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value as VehicleTypeRequestStatus | '');
                setPage(0);
              }}
              className="w-full"
            />
          </div>
        </div>

        {/* Table */}
        <div className="bg-surface border border-outline-variant rounded-2xl shadow-md overflow-hidden flex flex-col">
          <div className="flex-1 overflow-x-auto">
            <Table
              columns={columns}
              data={requests as unknown as Record<string, unknown>[]}
              loading={isLoading}
              emptyMessage="Không có yêu cầu nào khớp với điều kiện tìm kiếm."
              rowKey="vehicleTypeRequestId"
            />
          </div>
          {totalPages > 1 && (
            <div className="p-4 border-t border-outline-variant bg-surface-variant/10">
              <Pagination
                page={page}
                totalPages={totalPages}
                totalElements={totalElements}
                size={size}
                onPageChange={setPage}
                onSizeChange={setSize}
              />
            </div>
          )}
        </div>
      </div>

      {/* Reject Reason Modal */}
      <Modal
        open={rejectModalOpen}
        onClose={() => setRejectModalOpen(false)}
        title="Từ chối yêu cầu loại xe"
        size="md"
      >
        <div className="py-4 space-y-4">
          {selectedRequest && (
            <div className="bg-rose-50 border border-rose-100 rounded-xl p-3 text-sm">
              <p className="font-semibold text-rose-900">
                Giảng viên: <span>{selectedRequest.instructorName}</span>
              </p>
              <p className="text-rose-700 text-xs mt-1">
                Yêu cầu: <span className="font-bold">{selectedRequest.requestedTypeLabel}</span>
                {' · '}{selectedRequest.bookingDate?.split('-').reverse().join('/')} Ca {selectedRequest.timeSlot}
              </p>
            </div>
          )}
          <div className="space-y-1.5">
            <label className="text-xs font-bold text-slate-700 uppercase tracking-wider block">
              Lý do từ chối <span className="text-rose-500">*</span>
            </label>
            <textarea
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Nhập lý do từ chối..."
              rows={3}
              className="w-full rounded-xl border border-strong bg-surface px-3 py-2 text-sm focus:border-primary focus:ring-primary shadow-md"
            />
          </div>
          <div className="flex gap-2">
            <Button
              variant="primary"
              className="w-full font-bold bg-rose-600 hover:bg-rose-700 text-white border-none"
              loading={rejectMutation.isPending}
              disabled={!rejectReason.trim()}
              onClick={handleReject}
            >
              Xác nhận từ chối
            </Button>
            <Button
              variant="outline"
              className="w-full font-bold"
              onClick={() => setRejectModalOpen(false)}
            >
              Hủy bỏ
            </Button>
          </div>
        </div>
      </Modal>
    </div>
  );
}
