// c:/Code/DoAn/frontend/src/pages/manager/FinancialManagement.tsx
import { useState, useMemo } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useQueryClient } from '@tanstack/react-query';
import {
  Search,
  CheckCircle2,
  XCircle,
  Loader2,
  Image as ImageIcon,
  DollarSign,
  User,
  Calendar,
  AlertCircle,
  Eye,
  Mail,
  Receipt,
  X,
  ChevronDown,
  ChevronUp,
  Phone,
  CreditCard,
  Link2,
  Filter
} from 'lucide-react';
import {
  usePendingOfflinePayments,
  useAllTransactions,
  useApproveOfflinePayment,
  useRejectOfflinePayment,
  useConfirm,
  usePagination
} from '@/hooks';
import {
  Button,
  Modal,
  ConfirmDialog,
  Pagination as UIPagination,
  Badge,
} from '@/components/ui';

// ============================================================
// VALIDATION SCHEMA FOR REJECTION
// ============================================================

const rejectSchema = z.object({
  reason: z
    .string()
    .min(10, 'Lý do từ chối phải có ít nhất 10 ký tự')
    .max(500, 'Lý do từ chối không được vượt quá 500 ký tự'),
});

type RejectFormValues = z.infer<typeof rejectSchema>;

const getTodayString = () => {
  const d = new Date();
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

const getDaysAgoString = (days: number) => {
  const d = new Date();
  d.setDate(d.getDate() - days);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
};

export default function FinancialManagement() {
  const [activeTab, setActiveTab] = useState<'pending' | 'history'>('pending');
  const queryClient = useQueryClient();
  const { confirmProps, confirm } = useConfirm();

  // ============================================================
  // TAB 1: PENDING OFFLINE PAYMENTS STATE & QUERIES
  // ============================================================
  const {
    page: pendingPage,
    size: pendingSize,
    onPageChange: onPendingPageChange,
    onSizeChange: onPendingSizeChange
  } = usePagination({
    initialPage: 0,
    initialSize: 10,
  });

  const [pendingSearch, setPendingSearch] = useState('');
  const [zoomImageUrl, setZoomImageUrl] = useState<string | null>(null);
  const [rejectingTransactionId, setRejectingTransactionId] = useState<number | null>(null);

  const { data: pendingData, isLoading: isPendingLoading } = usePendingOfflinePayments({
    page: pendingPage + 1,
    size: pendingSize,
  });

  const { data: allPendingForStats } = usePendingOfflinePayments({
    page: 1,
    size: 1000,
  });

  const stats = useMemo(() => {
    const list = allPendingForStats?.data || [];
    const totalCount = allPendingForStats?.totalElements || 0;
    const totalAmount = list.reduce((sum, item) => sum + item.amount, 0);
    return {
      count: totalCount,
      amount: totalAmount,
    };
  }, [allPendingForStats]);

  const approveMutation = useApproveOfflinePayment();
  const rejectMutation = useRejectOfflinePayment();

  const {
    register,
    handleSubmit,
    reset: resetRejectForm,
    formState: { errors },
  } = useForm<RejectFormValues>({
    resolver: zodResolver(rejectSchema),
    defaultValues: {
      reason: '',
    },
  });

  const filteredPendingTransactions = useMemo(() => {
    const list = pendingData?.data || [];
    if (!pendingSearch.trim()) return list;
    const term = pendingSearch.toLowerCase();
    return list.filter(
      (tx) =>
        (tx.learnerName?.toLowerCase() || '').includes(term) ||
        (tx.learnerEmail?.toLowerCase() || '').includes(term) ||
        (tx.orderCode?.toLowerCase() || '').includes(term) ||
        (tx.transferContent?.toLowerCase() || '').includes(term) ||
        (tx.feePlanName?.toLowerCase() || '').includes(term)
    );
  }, [pendingData, pendingSearch]);

  const handleApprove = (txId: number, orderCode: string) => {
    confirm({
      title: 'Duyệt giao dịch thanh toán?',
      message: `Bạn có chắc chắn muốn duyệt giao dịch "${orderCode}"? Hành động này sẽ chuyển trạng thái giao dịch thành THÀNH CÔNG và kích hoạt trạng thái ĐÃ THANH TOÁN cho kỳ hạn học phí tương ứng.`,
      variant: 'info',
      confirmLabel: 'Xác nhận duyệt',
      cancelLabel: 'Hủy bỏ',
      onConfirm: async () => {
        await approveMutation.mutateAsync(txId);
        queryClient.invalidateQueries({ queryKey: ['pendingOfflinePayments'] });
        queryClient.invalidateQueries({ queryKey: ['allTransactions'] });
      },
    });
  };

  const onRejectSubmit = async (values: RejectFormValues) => {
    if (rejectingTransactionId === null) return;
    try {
      await rejectMutation.mutateAsync({
        id: rejectingTransactionId,
        reason: values.reason,
      });
      setRejectingTransactionId(null);
      resetRejectForm();
      queryClient.invalidateQueries({ queryKey: ['pendingOfflinePayments'] });
      queryClient.invalidateQueries({ queryKey: ['allTransactions'] });
    } catch (err) {
      // handled by mutation error hooks
    }
  };

  // ============================================================
  // TAB 2: GENERAL TRANSACTION LEDGER STATE & QUERIES
  // ============================================================
  const {
    page: histPage,
    size: histSize,
    onPageChange: onHistPageChange,
    onSizeChange: onHistSizeChange
  } = usePagination({
    initialPage: 0,
    initialSize: 10,
  });

  const [histSearchInput, setHistSearchInput] = useState('');
  const [histSearch, setHistSearch] = useState('');
  const [histStatus, setHistStatus] = useState<string>('');
  const [histMethod, setHistMethod] = useState<string>('');
  const [histStartDate, setHistStartDate] = useState<string>(getDaysAgoString(7));
  const [histEndDate, setHistEndDate] = useState<string>(getTodayString());
  const [expandedTxId, setExpandedTxId] = useState<number | null>(null);

  const { data: historyData, isLoading: isHistoryLoading } = useAllTransactions({
    page: histPage + 1,
    size: histSize,
    search: histSearch || undefined,
    status: (histStatus as any) || undefined,
    paymentMethod: (histMethod as any) || undefined,
    startDate: histStartDate || undefined,
    endDate: histEndDate || undefined,
  });

  const handleHistSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setHistSearch(histSearchInput);
    onHistPageChange(0);
  };

  // Reset Filters
  const handleResetHistFilters = () => {
    setHistSearchInput('');
    setHistSearch('');
    setHistStatus('');
    setHistMethod('');
    setHistStartDate(getDaysAgoString(7));
    setHistEndDate(getTodayString());
    onHistPageChange(0);
  };

  const handleToggleExpand = (txId: number) => {
    setExpandedTxId((prev) => (prev === txId ? null : txId));
  };

  // Helpers
  const formatCurrency = (value: number) => {
    return new Intl.NumberFormat('vi-VN', {
      style: 'currency',
      currency: 'VND',
    }).format(value);
  };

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
    <div className="space-y-6">
      {/* Header */}
      <header className="space-y-1">
        <h1 className="text-2xl font-bold text-on-surface">Quản Lý Tài Chính & Giao Dịch</h1>
        <p className="text-sm text-on-surface-variant max-w-3xl">
          Giám sát dòng tiền, duyệt thanh toán học phí ngoại tuyến và truy xuất lịch sử giao dịch toàn hệ thống.
        </p>
      </header>

      {/* Tabs */}
      <div className="border-b border-outline-variant">
        <nav className="flex gap-6">
          <button
            onClick={() => setActiveTab('pending')}
            className={`pb-3 text-sm font-bold border-b-2 transition-all flex items-center gap-2 ${activeTab === 'pending'
                ? 'border-primary text-primary'
                : 'border-transparent text-neutral-500 hover:text-neutral-900'
              }`}
          >
            <AlertCircle size={16} />
            Duyệt đơn offline
            {stats.count > 0 && (
              <span className="bg-warning-500 text-white text-[10px] px-1.5 py-0.5 rounded-full font-bold">
                {stats.count}
              </span>
            )}
          </button>
          <button
            onClick={() => setActiveTab('history')}
            className={`pb-3 text-sm font-bold border-b-2 transition-all flex items-center gap-2 ${activeTab === 'history'
                ? 'border-primary text-primary'
                : 'border-transparent text-neutral-500 hover:text-neutral-900'
              }`}
          >
            <Receipt size={16} />
            Lịch sử giao dịch
          </button>
        </nav>
      </div>

      {/* TAB CONTENT */}
      {activeTab === 'pending' ? (
        <div className="space-y-6">
          {/* Bento Grid Stats */}
          <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="bg-surface-container-lowest border border-outline-variant p-5 rounded-xl flex items-center gap-4 shadow-md hover:shadow transition-shadow">
              <div className="w-12 h-12 rounded-full bg-warning-50 flex items-center justify-center text-warning-700">
                <AlertCircle size={24} />
              </div>
              <div>
                <p className="text-xs font-medium text-on-surface-variant">Yêu cầu đang chờ duyệt</p>
                <p className="text-xl font-bold text-on-surface">{stats.count} Đơn nộp</p>
              </div>
            </div>

            <div className="bg-surface-container-lowest border border-outline-variant p-5 rounded-xl flex items-center gap-4 shadow-md hover:shadow transition-shadow">
              <div className="w-12 h-12 rounded-full bg-primary/10 flex items-center justify-center text-primary">
                <DollarSign size={24} />
              </div>
              <div>
                <p className="text-xs font-medium text-on-surface-variant">Tổng số tiền đang chờ đối soát</p>
                <p className="text-xl font-bold text-primary">{formatCurrency(stats.amount)}</p>
              </div>
            </div>
          </section>

          {/* Filters & Actions */}
          <section className="bg-surface-container-low border border-outline-variant rounded-xl p-4 flex flex-col md:flex-row gap-4 items-center justify-between">
            <div className="relative w-full md:max-w-md">
              <span className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant">
                <Search size={18} />
              </span>
              <input
                type="text"
                value={pendingSearch}
                onChange={(e) => setPendingSearch(e.target.value)}
                placeholder="Tìm theo tên học viên, email, mã đơn..."
                className="w-full bg-surface-container-lowest border border-outline-variant rounded-xl pl-10 pr-4 py-2 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
              />
            </div>

            <div className="text-xs font-medium text-on-surface-variant self-end md:self-auto">
              Hiển thị {filteredPendingTransactions.length} trên tổng số {pendingData?.totalElements || 0} kết quả
            </div>
          </section>

          {/* Table content */}
          {isPendingLoading ? (
            <div className="flex flex-col items-center justify-center py-20 gap-3">
              <Loader2 className="animate-spin text-primary" size={32} />
              <p className="text-sm text-on-surface-variant">Đang tải danh sách giao dịch pending...</p>
            </div>
          ) : filteredPendingTransactions.length === 0 ? (
            <div className="text-center py-20 border border-dashed border-outline-variant rounded-xl bg-surface-container-lowest">
              <Receipt size={48} className="mx-auto text-on-surface-variant mb-3 opacity-55" />
              <h3 className="text-base font-semibold text-on-surface">Không có yêu cầu nộp tiền offline nào</h3>
              <p className="text-sm text-on-surface-variant mt-1 max-w-sm mx-auto">
                Hệ thống hiện tại không ghi nhận giao dịch offline pending nào cần duyệt.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="w-full overflow-x-auto rounded-xl border border-outline-variant bg-surface-container-lowest shadow-md">
                <table className="w-full min-w-full text-sm text-left border-collapse">
                  <thead className="bg-surface-variant border-b border-outline-variant">
                    <tr>
                      <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-on-surface-variant whitespace-nowrap">Học viên</th>
                      <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-on-surface-variant whitespace-nowrap">Đợt học phí</th>
                      <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-on-surface-variant whitespace-nowrap">Mã đơn & Ghi chú</th>
                      <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-on-surface-variant whitespace-nowrap">Số tiền</th>
                      <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-on-surface-variant whitespace-nowrap">Thời gian</th>
                      <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-on-surface-variant whitespace-nowrap">Minh chứng</th>
                      <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-on-surface-variant whitespace-nowrap text-center">Thao tác</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant">
                    {filteredPendingTransactions.map((tx) => (
                      <tr key={tx.transactionId} className="hover:bg-surface-container-low transition-colors">
                        <td className="px-4 py-3">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold text-xs shrink-0">
                              {tx.learnerName ? tx.learnerName.charAt(0).toUpperCase() : '?'}
                            </div>
                            <div className="space-y-0.5">
                              <div className="font-semibold text-on-surface line-clamp-1">{tx.learnerName || 'Học viên ẩn danh'}</div>
                              <div className="text-xs text-on-surface-variant flex items-center gap-1 line-clamp-1">
                                <Mail size={12} className="shrink-0" />
                                {tx.learnerEmail || '—'}
                              </div>
                            </div>
                          </div>
                        </td>

                        <td className="px-4 py-3 text-on-surface font-medium whitespace-nowrap">
                          {tx.feePlanName || 'Mặc định'}
                        </td>

                        <td className="px-4 py-3">
                          <div className="space-y-0.5">
                            <div className="font-mono text-xs text-on-surface font-medium">{tx.orderCode}</div>
                            {tx.transferContent && (
                              <div className="text-xs text-on-surface-variant italic truncate max-w-xs" title={tx.transferContent}>
                                Ghi chú: {tx.transferContent}
                              </div>
                            )}
                          </div>
                        </td>

                        <td className="px-4 py-3 font-semibold text-primary whitespace-nowrap">
                          {formatCurrency(tx.amount)}
                        </td>

                        <td className="px-4 py-3 text-xs text-on-surface-variant whitespace-nowrap">
                          <div className="flex items-center gap-1">
                            <Calendar size={13} className="shrink-0" />
                            {formatDate(tx.createdAt)}
                          </div>
                        </td>

                        <td className="px-4 py-3">
                          {tx.checkoutUrl ? (
                            <Button
                              type="button"
                              onClick={() => setZoomImageUrl(tx.checkoutUrl)}
                              variant="outline"
                              size="sm"
                              className="flex items-center gap-1 border-primary text-primary hover:bg-primary/5 px-2 py-1 text-xs h-auto font-medium"
                            >
                              <ImageIcon size={14} className="mr-1.5 inline-block" />
                              Xem minh chứng
                            </Button>
                          ) : (
                            <span className="text-xs text-on-surface-variant italic">Không có ảnh</span>
                          )}
                        </td>

                        <td className="px-4 py-3">
                          <div className="flex items-center justify-center gap-2">
                            <Button
                              onClick={() => handleApprove(tx.transactionId, tx.orderCode)}
                              className="text-xs px-2.5 py-1.5 h-auto font-semibold flex items-center gap-1"
                              disabled={approveMutation.isPending || rejectMutation.isPending}
                            >
                              <CheckCircle2 size={14} className="mr-1" />
                              Duyệt
                            </Button>
                            <Button
                              onClick={() => setRejectingTransactionId(tx.transactionId)}
                              variant="outline"
                              className="border-error text-error hover:bg-error-50 text-xs px-2.5 py-1.5 h-auto font-semibold flex items-center gap-1"
                              disabled={approveMutation.isPending || rejectMutation.isPending}
                            >
                              <XCircle size={14} className="mr-1" />
                              Từ chối
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {pendingData && pendingData.totalPages > 1 && (
                <UIPagination
                  page={pendingPage}
                  totalPages={pendingData.totalPages}
                  totalElements={pendingData.totalElements}
                  size={pendingSize}
                  onPageChange={onPendingPageChange}
                  onSizeChange={onPendingSizeChange}
                />
              )}
            </div>
          )}
        </div>
      ) : (
        // ============================================================
        // HISTORICAL TRANSACTION LOGS TAB
        // ============================================================
        <div className="space-y-6 animate-in fade-in duration-200">
          {/* Advanced Filtering Form */}
          <section className="bg-surface-container-low border border-outline-variant rounded-xl p-4">
            <form onSubmit={handleHistSearchSubmit} className="space-y-4">
              <div className="flex flex-col md:flex-row md:flex-wrap gap-4 items-end">
                {/* Search Term */}
                <div className="flex-1 min-w-[280px] space-y-1.5">
                  <label className="text-xs font-semibold text-on-surface-variant flex items-center gap-1.5">
                    <Search size={14} />
                    Từ khóa tìm kiếm
                  </label>
                  <div className="relative">
                    <input
                      type="text"
                      value={histSearchInput}
                      onChange={(e) => setHistSearchInput(e.target.value)}
                      placeholder="Tìm theo học viên, email, số điện thoại, mã đơn, nội dung..."
                      className="w-full bg-surface-container-lowest border border-outline-variant rounded-xl pl-3 pr-8 py-2 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
                    />
                    {histSearchInput && (
                      <button
                        type="button"
                        onClick={() => setHistSearchInput('')}
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface"
                      >
                        <X size={16} />
                      </button>
                    )}
                  </div>
                </div>

                {/* Start Date Filter */}
                <div className="w-full md:w-40 space-y-1.5">
                  <label className="text-xs font-semibold text-on-surface-variant flex items-center gap-1.5">
                    <Calendar size={14} />
                    Từ ngày
                  </label>
                  <input
                    type="date"
                    value={histStartDate}
                    onChange={(e) => {
                      setHistStartDate(e.target.value);
                      onHistPageChange(0);
                    }}
                    className="w-full bg-surface-container-lowest border border-outline-variant rounded-lg px-3 py-2 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
                  />
                </div>

                {/* End Date Filter */}
                <div className="w-full md:w-40 space-y-1.5">
                  <label className="text-xs font-semibold text-on-surface-variant flex items-center gap-1.5">
                    <Calendar size={14} />
                    Đến ngày
                  </label>
                  <input
                    type="date"
                    value={histEndDate}
                    onChange={(e) => {
                      setHistEndDate(e.target.value);
                      onHistPageChange(0);
                    }}
                    className="w-full bg-surface-container-lowest border border-outline-variant rounded-lg px-3 py-2 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
                  />
                </div>

                {/* Status Filter */}
                <div className="w-full md:w-40 space-y-1.5">
                  <label className="text-xs font-semibold text-on-surface-variant flex items-center gap-1.5">
                    <Filter size={14} />
                    Trạng thái
                  </label>
                  <select
                    value={histStatus}
                    onChange={(e) => {
                      setHistStatus(e.target.value);
                      onHistPageChange(0);
                    }}
                    className="w-full bg-surface-container-lowest border border-outline-variant rounded-xl px-3 py-2 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
                  >
                    <option value="">Tất cả trạng thái</option>
                    <option value="SUCCESS">Thành công</option>
                    <option value="FAILED">Thất bại</option>
                    <option value="PENDING">Chờ thanh toán / Chờ duyệt</option>
                  </select>
                </div>

                {/* Payment Method Filter */}
                <div className="w-full md:w-40 space-y-1.5">
                  <label className="text-xs font-semibold text-on-surface-variant flex items-center gap-1.5">
                    <CreditCard size={14} />
                    Phương thức
                  </label>
                  <select
                    value={histMethod}
                    onChange={(e) => {
                      setHistMethod(e.target.value);
                      onHistPageChange(0);
                    }}
                    className="w-full bg-surface-container-lowest border border-outline-variant rounded-xl px-3 py-2 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary focus:border-transparent transition-all"
                  >
                    <option value="">Tất cả phương thức</option>
                    <option value="CASH">Tiền mặt (Offline)</option>
                    <option value="PAYOS">PayOS (Online)</option>
                  </select>
                </div>

                {/* Buttons */}
                <div className="flex gap-2 w-full md:w-auto">
                  <Button type="submit" className="flex-1 md:flex-none">
                    Lọc dữ liệu
                  </Button>
                  <Button
                    type="button"
                    variant="outline"
                    onClick={handleResetHistFilters}
                    className="flex-1 md:flex-none"
                  >
                    Xóa lọc
                  </Button>
                </div>
              </div>
            </form>
          </section>

          {/* Historical Logs List */}
          {isHistoryLoading ? (
            <div className="flex flex-col items-center justify-center py-20 gap-3">
              <Loader2 className="animate-spin text-primary" size={32} />
              <p className="text-sm text-on-surface-variant">Đang tải lịch sử giao dịch...</p>
            </div>
          ) : !historyData?.data || historyData.data.length === 0 ? (
            <div className="text-center py-20 border border-dashed border-outline-variant rounded-xl bg-surface-container-lowest">
              <Receipt size={48} className="mx-auto text-on-surface-variant mb-3 opacity-55" />
              <h3 className="text-base font-semibold text-on-surface">Không tìm thấy giao dịch nào</h3>
              <p className="text-sm text-on-surface-variant mt-1">
                Không ghi nhận giao dịch nào phù hợp với bộ lọc tìm kiếm hiện tại.
              </p>
            </div>
          ) : (
            <div className="space-y-6">
              <div className="w-full overflow-x-auto rounded-xl border border-outline-variant bg-surface-container-lowest shadow-md">
                <table className="w-full min-w-full text-sm text-left border-collapse">
                  <thead className="bg-surface-variant border-b border-outline-variant">
                    <tr>
                      <th className="w-8 px-4 py-3"></th>
                      <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-on-surface-variant whitespace-nowrap">Mã giao dịch</th>
                      <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-on-surface-variant whitespace-nowrap">Học viên</th>
                      <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-on-surface-variant whitespace-nowrap">Số tiền</th>
                      <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-on-surface-variant whitespace-nowrap">Phương thức</th>
                      <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-on-surface-variant whitespace-nowrap">Thời gian tạo</th>
                      <th className="px-4 py-3 text-xs font-semibold uppercase tracking-wide text-on-surface-variant whitespace-nowrap">Trạng thái</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-outline-variant">
                    {historyData.data.map((tx) => {
                      const isExpanded = expandedTxId === tx.transactionId;

                      // Custom color coding based on transaction status
                      let statusBadge = (
                        <Badge variant="warning" dot label="Chờ xử lý" />
                      );
                      if (tx.status === 'SUCCESS' || tx.status === 'PAID' || tx.status === 'PAID_LATE' || tx.status === 'PAID_LATE_CONFLICT') {
                        statusBadge = (
                          <Badge variant="success" dot label="Thành công" />
                        );
                      } else if (tx.status === 'FAILED' || tx.status === 'CANCELED') {
                        statusBadge = (
                          <Badge variant="error" dot label="Thất bại" />
                        );
                      }

                      return (
                        <>
                          {/* Main Row */}
                          <tr
                            key={tx.transactionId}
                            onClick={() => handleToggleExpand(tx.transactionId)}
                            className="hover:bg-surface-container-low transition-colors cursor-pointer"
                          >
                            <td className="px-4 py-3 text-center">
                              {isExpanded ? (
                                <ChevronUp size={16} className="text-on-surface-variant" />
                              ) : (
                                <ChevronDown size={16} className="text-on-surface-variant" />
                              )}
                            </td>
                            <td className="px-4 py-3 font-mono text-xs font-medium text-on-surface">
                              {tx.orderCode}
                            </td>
                            <td className="px-4 py-3">
                              <div className="space-y-0.5">
                                <div className="font-semibold text-on-surface line-clamp-1">{tx.learnerName || 'Học viên ẩn danh'}</div>
                                <div className="text-xs text-on-surface-variant line-clamp-1">{tx.learnerEmail || '—'}</div>
                              </div>
                            </td>
                            <td className="px-4 py-3 font-semibold text-on-surface">
                              {formatCurrency(tx.amount)}
                            </td>
                            <td className="px-4 py-3 font-medium text-on-surface-variant">
                              {tx.paymentMethod === 'CASH' ? 'Tiền mặt (Offline)' : 'PayOS (Online)'}
                            </td>
                            <td className="px-4 py-3 text-xs text-on-surface-variant whitespace-nowrap">
                              <div className="flex items-center gap-1">
                                <Calendar size={13} className="shrink-0" />
                                {formatDate(tx.createdAt)}
                              </div>
                            </td>
                            <td className="px-4 py-3">
                              {statusBadge}
                            </td>
                          </tr>

                          {/* Detail Expandable Row */}
                          {isExpanded && (
                            <tr key={`${tx.transactionId}-detail`} className="bg-surface-container-lowest">
                              <td colSpan={7} className="px-6 py-4 border-b border-outline-variant bg-surface-container-lowest">
                                <div className="bg-surface-container-low border border-outline-variant rounded-xl p-5 shadow-inner grid grid-cols-1 md:grid-cols-4 gap-6 animate-in slide-in-from-top-2 duration-200">
                                  {/* Column 1: Learner details */}
                                  <div className="space-y-3">
                                    <h4 className="text-xs font-bold uppercase tracking-wider text-primary flex items-center gap-1.5">
                                      <User size={14} />
                                      Thông tin học viên
                                    </h4>
                                    <div className="space-y-2 text-xs text-on-surface">
                                      <p><strong className="text-on-surface-variant">Họ tên:</strong> {tx.learnerName || '—'}</p>
                                      <p className="flex items-center gap-1">
                                        <Mail size={12} className="text-on-surface-variant shrink-0" />
                                        <span>{tx.learnerEmail || '—'}</span>
                                      </p>
                                      <p className="flex items-center gap-1">
                                        <Phone size={12} className="text-on-surface-variant shrink-0" />
                                        <span>{tx.learnerPhone || '—'}</span>
                                      </p>
                                    </div>
                                  </div>

                                  {/* Column 2: Invoice / Course Detail */}
                                  <div className="space-y-3">
                                    <h4 className="text-xs font-bold uppercase tracking-wider text-primary flex items-center gap-1.5">
                                      <Receipt size={14} />
                                      Khoản phí thanh toán
                                    </h4>
                                    <div className="space-y-2 text-xs text-on-surface">
                                      <p><strong className="text-on-surface-variant">Khóa đào tạo:</strong> {tx.courseName || 'Khóa học'}</p>
                                      <p><strong className="text-on-surface-variant">Đợt đóng học phí:</strong> {tx.feePlanName || 'Kỳ hạn đóng phí'}</p>
                                      <p className="italic text-on-surface-variant line-clamp-2" title={tx.orderInfo}>
                                        Mô tả: {tx.orderInfo || 'Không có mô tả'}
                                      </p>
                                    </div>
                                  </div>

                                  {/* Column 3: Payment Meta details */}
                                  <div className="space-y-3">
                                    <h4 className="text-xs font-bold uppercase tracking-wider text-primary flex items-center gap-1.5">
                                      <CreditCard size={14} />
                                      Chi tiết giao dịch
                                    </h4>
                                    <div className="space-y-2 text-xs text-on-surface">
                                      <p><strong className="text-on-surface-variant">Mã đơn hàng:</strong> <span className="font-mono">{tx.orderCode}</span></p>
                                      <p><strong className="text-on-surface-variant">Nội dung CK:</strong> <span className="font-mono text-primary font-medium">{tx.transferContent || '—'}</span></p>
                                      {tx.providerTransactionId && (
                                        <p><strong className="text-on-surface-variant">Mã giao dịch đối tác:</strong> <span className="font-mono text-[11px]">{tx.providerTransactionId}</span></p>
                                      )}
                                      <p><strong className="text-on-surface-variant">Ngày thanh toán:</strong> {tx.paidAt ? formatDate(tx.paidAt) : 'Chưa ghi nhận'}</p>
                                    </div>
                                  </div>

                                  {/* Column 4: Evidence Preview / Checkout Links */}
                                  <div className="space-y-3 flex flex-col justify-between">
                                    <div>
                                      <h4 className="text-xs font-bold uppercase tracking-wider text-primary flex items-center gap-1.5">
                                        <Link2 size={14} />
                                        Minh chứng & Liên kết
                                      </h4>
                                      <div className="mt-2">
                                        {tx.paymentMethod === 'CASH' ? (
                                          tx.checkoutUrl ? (
                                            <Button
                                              type="button"
                                              onClick={(e) => {
                                                e.stopPropagation();
                                                setZoomImageUrl(tx.checkoutUrl);
                                              }}
                                              variant="outline"
                                              size="sm"
                                              className="flex items-center gap-1 border-primary text-primary hover:bg-primary/5 text-xs py-1.5 h-auto w-full font-medium"
                                            >
                                              <ImageIcon size={14} className="mr-1.5 inline-block" />
                                              Xem minh chứng
                                            </Button>
                                          ) : (
                                            <span className="text-xs text-on-surface-variant italic">Không có ảnh minh chứng receipt</span>
                                          )
                                        ) : (
                                          tx.checkoutUrl && tx.status === 'PENDING' ? (
                                            <a
                                              href={tx.checkoutUrl}
                                              target="_blank"
                                              rel="noopener noreferrer"
                                              onClick={(e) => e.stopPropagation()}
                                              className="inline-flex items-center justify-center gap-1.5 px-3 py-1.5 text-xs font-medium text-white bg-primary hover:bg-primary/95 rounded-xl w-full text-center transition-all shadow-md"
                                            >
                                              <Link2 size={14} />
                                              Link thanh toán PayOS
                                            </a>
                                          ) : (
                                            <span className="text-xs text-on-surface-variant italic">PayOS online đã được xử lý</span>
                                          )
                                        )}
                                      </div>
                                    </div>

                                    {/* Action items inside detail if pending and cash */}
                                    {(tx.status === 'PENDING' || tx.status === 'PENDING_PAYMENT') && tx.paymentMethod === 'CASH' && (
                                      <div className="flex gap-2 pt-2 border-t border-outline-variant mt-2">
                                        <Button
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            handleApprove(tx.transactionId, tx.orderCode);
                                          }}
                                          size="sm"
                                          className="flex-1 text-xs py-1.5"
                                          disabled={approveMutation.isPending || rejectMutation.isPending}
                                        >
                                          Duyệt
                                        </Button>
                                        <Button
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            setRejectingTransactionId(tx.transactionId);
                                          }}
                                          variant="outline"
                                          size="sm"
                                          className="flex-1 border-error text-error hover:bg-error-50 text-xs py-1.5"
                                          disabled={approveMutation.isPending || rejectMutation.isPending}
                                        >
                                          Từ chối
                                        </Button>
                                      </div>
                                    )}
                                  </div>
                                </div>
                              </td>
                            </tr>
                          )}
                        </>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {historyData && historyData.totalPages > 1 && (
                <UIPagination
                  page={histPage}
                  totalPages={historyData.totalPages}
                  totalElements={historyData.totalElements}
                  size={histSize}
                  onPageChange={onHistPageChange}
                  onSizeChange={onHistSizeChange}
                />
              )}
            </div>
          )}
        </div>
      )}

      {/* Evidence Image Zoom Overlay */}
      {zoomImageUrl && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 transition-opacity duration-300"
          onClick={() => setZoomImageUrl(null)}
        >
          <div
            className="relative bg-surface border border-outline-variant rounded-xl w-1/2 max-h-[60vh] p-4 shadow-2xl animate-in zoom-in-95 duration-150 flex flex-col gap-3"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between border-b border-outline-variant pb-2">
              <h3 className="text-sm font-semibold text-on-surface flex items-center gap-1.5">
                <ImageIcon size={16} className="text-primary" />
                Minh chứng thanh toán
              </h3>
              <button
                onClick={() => setZoomImageUrl(null)}
                className="text-on-surface-variant hover:text-on-surface hover:bg-surface-variant rounded-xl p-1 transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            <div className="bg-neutral-900/5 dark:bg-neutral-900/20 rounded-xl border border-outline-variant overflow-hidden p-2 flex items-center justify-center">
              <img
                src={zoomImageUrl}
                alt="Biên lai học phí"
                className="max-h-[60vh] max-w-full object-contain rounded shadow-md"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2 border-t border-outline-variant">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setZoomImageUrl(null)}
                className="text-xs"
              >
                Đóng lại
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Reject Reason Form Modal */}
      <Modal
        open={rejectingTransactionId !== null}
        onClose={() => {
          setRejectingTransactionId(null);
          resetRejectForm();
        }}
        title="Từ chối phê duyệt thanh toán"
        description="Vui lòng nhập lý do từ chối. Hệ thống sẽ cập nhật trạng thái giao dịch thành thất bại và tự động gửi email thông báo chi tiết lý do này cho học viên."
      >
        <form onSubmit={handleSubmit(onRejectSubmit)} className="space-y-4">
          <div className="flex flex-col gap-1">
            <label className="text-sm font-semibold text-on-surface">
              Lý do từ chối <span className="text-red-500">*</span>
            </label>
            <textarea
              {...register('reason')}
              rows={4}
              placeholder="VD: Hình ảnh hóa đơn bị mờ, không thể đối soát số tiền. Hoặc Số tiền chuyển khoản không khớp với đợt học phí đăng ký..."
              className={`w-full rounded-xl border bg-surface px-3 py-2 text-sm text-on-surface focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary placeholder:text-on-surface-variant transition-colors resize-none ${errors.reason ? 'border-error-500' : 'border-outline-variant'
                }`}
            />
            {errors.reason && (
              <p className="text-xs text-error-500 font-medium">{errors.reason.message}</p>
            )}
          </div>

          <div className="flex items-center justify-end gap-3 pt-3 border-t border-outline-variant">
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setRejectingTransactionId(null);
                resetRejectForm();
              }}
              disabled={rejectMutation.isPending}
            >
              Hủy bỏ
            </Button>
            <Button
              type="submit"
              loading={rejectMutation.isPending}
            >
              Xác nhận từ chối
            </Button>
          </div>
        </form>
      </Modal>

      {/* Confirm Action Dialog */}
      <ConfirmDialog {...confirmProps} />
    </div>
  );
}
