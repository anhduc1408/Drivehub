import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ProfileStatus,
  AssignSaleRequest,
  CancelApprovalRequest,
  ManagerProfileResponse
} from '@/types';
import {
  useManagerProfiles,
  useDelegateProfile,
  useReassignProfile,
  useCancelApproval
} from '@/services/profileManagement.service';
import { useQuery } from '@tanstack/react-query';

import { userService } from '@/services/user.service';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { assignSaleSchema, cancelApprovalSchema } from '@/types/profileManagement';
import { format } from 'date-fns';
import { Modal } from '@/components/ui/Modal';
import { Search, Filter, ChevronLeft, ChevronRight, History, ChevronDown, Check } from 'lucide-react';
import * as Popover from '@radix-ui/react-popover';
import { AuditTrailSidebar } from '@/components/manager/AuditTrailSidebar';

export default function ProfileMonitoring() {
  const navigate = useNavigate();
  const [activeTab, setActiveTab] = useState<'queue' | 'monitoring'>('queue');
  const [page, setPage] = useState(0);
  const size = 10;

  const [searchQuery, setSearchQuery] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [filterStatus, setFilterStatus] = useState<ProfileStatus | 'ALL'>('ALL');
  const [filterClass, setFilterClass] = useState<string>('ALL');

  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedQuery(searchQuery);
      setPage(0); // Reset page on search
    }, 500);
    return () => clearTimeout(handler);
  }, [searchQuery]);

  const statuses = activeTab === 'queue'
    ? ['PENDING_SALE_REVIEW' as ProfileStatus]
    : filterStatus === 'ALL'
      ? ['PENDING_SALE_REVIEW' as ProfileStatus, 'APPROVED_IDENTITY' as ProfileStatus]
      : [filterStatus];

  const isAssigned = activeTab === 'queue' ? false : true;

  const { data, isLoading } = useManagerProfiles(statuses, page, size, isAssigned, debouncedQuery, activeTab === 'queue' ? 'ALL' : filterClass);

  const [selectedProfileId, setSelectedProfileId] = useState<number | null>(null);
  const [selectedVersion, setSelectedVersion] = useState<number>(0);
  const [isDelegateModalOpen, setIsDelegateModalOpen] = useState(false);
  const [isCancelModalOpen, setIsCancelModalOpen] = useState(false);
  const [saleSearchQuery, setSaleSearchQuery] = useState('');
  const [isSaleDropdownOpen, setIsSaleDropdownOpen] = useState(false);

  const [isAuditSidebarOpen, setIsAuditSidebarOpen] = useState(false);
  const [selectedAuditProfileId, setSelectedAuditProfileId] = useState<number | null>(null);

  const { data: salesData } = useQuery({
    queryKey: ['users', 'SALE'],
    queryFn: () => userService.getUsers({ role: 'SALE', size: 100 })
  });

  const sales = salesData?.data || [];

  const delegateMutation = useDelegateProfile();
  const reassignMutation = useReassignProfile();
  const cancelMutation = useCancelApproval();

  const delegateForm = useForm<AssignSaleRequest>({
    resolver: zodResolver(assignSaleSchema)
  });

  const cancelForm = useForm<CancelApprovalRequest>({
    resolver: zodResolver(cancelApprovalSchema)
  });

  const openDelegateModal = (id: number, version: number) => {
    setSelectedProfileId(id);
    setSelectedVersion(version);
    delegateForm.reset({ saleId: undefined, version });
    setIsDelegateModalOpen(true);
  };

  const openCancelModal = (id: number, version: number) => {
    setSelectedProfileId(id);
    setSelectedVersion(version);
    cancelForm.reset({ rejectionReason: '', version });
    setIsCancelModalOpen(true);
  };

  const onDelegateSubmit = (values: AssignSaleRequest) => {
    if (!selectedProfileId) return;
    const mutation = activeTab === 'queue' ? delegateMutation : reassignMutation;
    mutation.mutate({ id: selectedProfileId, data: values }, {
      onSuccess: () => setIsDelegateModalOpen(false)
    });
  };

  const onCancelSubmit = (values: CancelApprovalRequest) => {
    if (!selectedProfileId) return;
    cancelMutation.mutate({ id: selectedProfileId, data: values }, {
      onSuccess: () => setIsCancelModalOpen(false)
    });
  };

  return (
    <div className="flex-1 ml-0 p-4 md:p-8 overflow-y-auto bg-background text-on-background min-h-screen">
      <header className="mb-6 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Giám sát Hồ sơ</h2>
          <p className="text-sm text-gray-500 mt-1">Quản lý và điều phối hồ sơ học viên đăng ký.</p>
        </div>
        <div className="flex p-1 bg-blue-50/80 rounded-lg border border-blue-100 w-full md:w-auto">
          <button
            onClick={() => { setActiveTab('queue'); setPage(0); }}
            className={`flex-1 md:flex-none px-6 py-2 rounded-md text-sm font-medium transition-all ${activeTab === 'queue' ? 'bg-white text-primary shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
          >
            Hàng Đợi
          </button>
          <button
            onClick={() => { setActiveTab('monitoring'); setPage(0); }}
            className={`flex-1 md:flex-none px-6 py-2 rounded-md text-sm font-medium transition-all ${activeTab === 'monitoring' ? 'bg-white text-primary shadow-sm' : 'text-gray-500 hover:text-gray-700'}`}
          >
            Giám Sát
          </button>
        </div>
      </header>

      <div className="flex flex-col md:flex-row gap-3 mb-6">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
          <input
            className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-lg text-sm focus:outline-none focus:border-blue-500 focus:ring-1 focus:ring-blue-500 transition-all"
            placeholder="Tìm kiếm email, tên học viên..."
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
          />
        </div>
        {activeTab === 'monitoring' && (
          <div className="flex gap-4">
            <select 
              value={filterClass}
              onChange={(e) => { setFilterClass(e.target.value); setPage(0); }}
              className="px-4 py-2 border border-gray-200 rounded-lg bg-white text-gray-700 text-sm font-medium focus:outline-none focus:border-blue-500 hover:bg-gray-50 transition-colors"
            >
              <option value="ALL">Tất cả hạng</option>
              <option value="A1">Hạng A1</option>
              <option value="A">Hạng A</option>
              <option value="B">Hạng B</option>
            </select>
            <select 
              value={filterStatus}
              onChange={(e) => { setFilterStatus(e.target.value as ProfileStatus | 'ALL'); setPage(0); }}
              className="px-4 py-2 border border-gray-200 rounded-lg bg-white text-gray-700 text-sm font-medium focus:outline-none focus:border-blue-500 hover:bg-gray-50 transition-colors"
            >
              <option value="ALL">Tất cả trạng thái</option>
              <option value="PENDING_SALE_REVIEW">Chờ Sale xử lý</option>
              <option value="APPROVED_IDENTITY">Đã xác thực</option>
            </select>
          </div>
        )}
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[800px]">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                <th className="p-4 text-sm font-semibold text-gray-600 whitespace-nowrap w-[15%]">Email</th>
                <th className="p-4 text-sm font-semibold text-gray-600 whitespace-nowrap w-[20%]">Học Viên</th>
                <th className="p-4 text-sm font-semibold text-gray-600 w-[35%]">Khóa Học</th>
                <th className="p-4 text-sm font-semibold text-gray-600 whitespace-nowrap w-[15%]">Ngày Nhận</th>
                {activeTab === 'monitoring' && (
                  <th className="p-4 text-sm font-semibold text-gray-600 whitespace-nowrap w-[15%]">Trạng Thái</th>
                )}
                {activeTab === 'monitoring' && (
                  <th className="p-4 text-sm font-semibold text-gray-600 whitespace-nowrap">Sale Xử Lý</th>
                )}
                {activeTab === 'monitoring' && (
                  <th className="p-4 text-sm font-semibold text-gray-600 whitespace-nowrap text-center">Thời gian chờ</th>
                )}
                <th className="p-4 text-sm font-semibold text-gray-600 text-left whitespace-nowrap w-[15%]">Thao Tác</th>
              </tr>
            </thead>
            <tbody className="font-body-md text-body-md divide-y divide-gray-200">
              {isLoading ? (
                <tr><td colSpan={7} className="p-4 text-center">Đang tải...</td></tr>
              ) : !data?.data || data?.data.length === 0 ? (
                <tr><td colSpan={7} className="p-4 text-center">Không có dữ liệu</td></tr>
              ) : (
                data?.data.map((profile: ManagerProfileResponse) => {
                  const isYellow = profile.idleHours > 24 && profile.idleHours <= 48;
                  const isRed = profile.idleHours > 48;
                  const rowClass = activeTab === 'monitoring'
                    ? (isRed ? 'bg-error-container' : isYellow ? 'bg-yellow-50' : 'hover:bg-surface-container-low')
                    : 'hover:bg-surface-container-low transition-colors';

                  let statusText: string = profile.profileStatus;
                  let statusColor = "bg-gray-50 text-gray-600 border border-gray-200";
                  if (profile.profileStatus === 'PENDING_SALE_REVIEW') {
                    statusText = profile.saleId ? 'Chờ Sale xử lý' : 'Chờ gán Sale';
                    statusColor = "bg-blue-50 text-blue-600 border border-blue-200";
                  } else if (profile.profileStatus === 'APPROVED_IDENTITY') {
                    statusText = 'Đã xác thực';
                    statusColor = "bg-green-50 text-green-600 border border-green-200";
                  } else if (profile.profileStatus === 'READY_FOR_CLASS') {
                    statusText = 'Sẵn sàng xếp lớp';
                    statusColor = "bg-purple-50 text-purple-600 border border-purple-200";
                  } else if (profile.profileStatus === 'REJECTED') {
                    statusText = 'Từ chối';
                    statusColor = "bg-red-50 text-red-600 border border-red-200";
                  } else if (profile.profileStatus === 'DRAFTING') {
                    statusText = 'Bản nháp';
                  }

                  return (
                    <tr key={profile.learnerProfileId} className={`border-b border-gray-100 transition-colors ${rowClass}`}>
                      <td className="p-4 text-gray-600 font-medium whitespace-nowrap">{profile.learnerEmail || 'N/A'}</td>
                      <td className="p-4 text-gray-900 font-medium whitespace-nowrap">{profile.learnerName || 'N/A'}</td>
                      <td className="p-4 text-gray-600 min-w-[250px]">{profile.courseName || 'N/A'}</td>
                      <td className="p-4 text-gray-600 whitespace-nowrap">{profile.submittedAt ? format(new Date(profile.submittedAt), 'dd/MM/yyyy') : '10/10/2023'}</td>
                      {activeTab === 'monitoring' && (
                        <td className="p-4 whitespace-nowrap">
                          <span className={`inline-flex items-center px-3 py-1 rounded-full text-xs font-medium ${statusColor}`}>
                            {statusText}
                          </span>
                        </td>
                      )}
                      {activeTab === 'monitoring' && (
                        <td className="p-4 text-gray-600 whitespace-nowrap">{profile.saleName || 'Chưa gán'}</td>
                      )}
                      {activeTab === 'monitoring' && (
                        <td className="p-4 text-sm font-semibold text-center">
                          {profile.profileStatus === 'PENDING_SALE_REVIEW' ? (
                            <span className={isRed ? 'text-red-600' : isYellow ? 'text-yellow-600' : 'text-green-600'}>
                              {profile.idleHours} giờ
                            </span>
                          ) : (
                            <span className="text-gray-400 font-normal">-</span>
                          )}
                        </td>
                      )}
                      <td className="p-4 flex justify-start gap-2 whitespace-nowrap">
                        {activeTab === 'queue' && (
                          <>
                            <button
                              onClick={() => {
                                setSelectedAuditProfileId(profile.learnerProfileId);
                                setIsAuditSidebarOpen(true);
                              }}
                              className="px-2 py-1.5 bg-surface-container border rounded text-on-surface-variant hover:bg-surface-container-highest transition-colors"
                              title="Lịch sử tác động"
                            >
                              <History size={18} />
                            </button>
                            <button
                              onClick={() => openDelegateModal(profile.learnerProfileId, profile.version)}
                              className="px-4 py-1.5 bg-primary text-on-primary rounded text-sm font-medium hover:bg-primary-800 transition-colors"
                            >
                              Gán cho Sale
                            </button>
                            <button 
                              onClick={() => navigate(`/sale/verification/${profile.learnerProfileId}`)}
                              className="px-4 py-1.5 bg-white border border-gray-300 rounded text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
                            >
                              Xử lý trực tiếp
                            </button>
                          </>
                        )}
                        {activeTab === 'monitoring' && (
                          <>
                            <button
                              onClick={() => {
                                setSelectedAuditProfileId(profile.learnerProfileId);
                                setIsAuditSidebarOpen(true);
                              }}
                              className="px-2 py-1.5 bg-surface-container border rounded text-on-surface-variant hover:bg-surface-container-highest transition-colors"
                              title="Lịch sử tác động"
                            >
                              <History size={18} />
                            </button>
                            {profile.profileStatus === 'PENDING_SALE_REVIEW' && (
                              <button
                                onClick={() => openDelegateModal(profile.learnerProfileId, profile.version)}
                                className="px-4 py-1.5 bg-primary text-on-primary rounded text-sm font-medium hover:bg-primary-800 transition-colors"
                              >
                                Thu Hồi & Gán Lại
                              </button>
                            )}
                            {profile.profileStatus === 'APPROVED_IDENTITY' && (
                              <button
                                onClick={() => navigate(`/sale/verification/${profile.learnerProfileId}`, { state: { viewOnly: true } })}
                                className="px-4 py-1.5 bg-white border border-gray-300 rounded text-sm font-medium text-gray-700 hover:bg-gray-50 transition-colors"
                              >
                                Xem chi tiết
                              </button>
                            )}
                          </>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      <div className="mt-6 flex justify-center items-center gap-1">
        <button
          disabled={page === 0}
          onClick={() => setPage(p => p - 1)}
          className="w-8 h-8 flex items-center justify-center rounded border bg-white text-gray-600 hover:bg-gray-50 disabled:opacity-50"
        >
          <ChevronLeft size={18} />
        </button>

        <div className="flex items-center gap-1 mx-2">
          {Array.from({ length: Math.min(3, data?.totalPages || 1) }).map((_, i) => (
            <button
              key={i}
              onClick={() => setPage(i)}
              className={`w-8 h-8 flex items-center justify-center rounded text-sm font-medium ${page === i
                ? 'bg-[#0052cc] text-white'
                : 'bg-white border text-gray-600 hover:bg-gray-50'
                }`}
            >
              {i + 1}
            </button>
          ))}
        </div>

        <button
          disabled={!data || page >= data.totalPages - 1}
          onClick={() => setPage(p => p + 1)}
          className="w-8 h-8 flex items-center justify-center rounded border bg-white text-gray-600 hover:bg-gray-50 disabled:opacity-50"
        >
          <ChevronRight size={18} />
        </button>
      </div>

      <Modal
        open={isDelegateModalOpen}
        onClose={() => setIsDelegateModalOpen(false)}
        title={activeTab === 'queue' ? 'Gán hồ sơ cho Sale' : 'Thu hồi và Gán lại hồ sơ'}
      >
        <form onSubmit={delegateForm.handleSubmit(onDelegateSubmit)} className="space-y-5">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">Chọn nhân viên Sale</label>
            <Controller
              name="saleId"
              control={delegateForm.control}
              render={({ field }) => {
                const selectedSale = sales.find((s: any) => s.id === field.value);
                const filteredSales = sales.filter((s: any) => 
                  s.fullName.toLowerCase().includes(saleSearchQuery.toLowerCase()) || 
                  s.email.toLowerCase().includes(saleSearchQuery.toLowerCase())
                );
                
                return (
                  <Popover.Root open={isSaleDropdownOpen} onOpenChange={setIsSaleDropdownOpen}>
                    <Popover.Trigger asChild>
                      <button
                        type="button"
                        className="w-full flex items-center justify-between px-4 py-2 bg-gray-50 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all text-gray-700 text-sm"
                      >
                        <span className="block truncate">
                          {selectedSale ? `${selectedSale.fullName} (${selectedSale.email})` : "-- Chọn Sale --"}
                        </span>
                        <ChevronDown size={16} className="text-gray-500 flex-shrink-0 ml-2" />
                      </button>
                    </Popover.Trigger>
                    <Popover.Portal>
                      <Popover.Content
                        className="z-[60] w-[var(--radix-popover-trigger-width)] overflow-hidden bg-white rounded-md border border-gray-200 shadow-lg animate-in fade-in-80"
                        align="start"
                        sideOffset={4}
                      >
                        <div className="flex items-center px-3 border-b border-gray-100">
                          <Search size={16} className="text-gray-400 mr-2" />
                          <input 
                            type="text" 
                            placeholder="Tìm kiếm tên, email..." 
                            className="w-full py-2.5 text-sm focus:outline-none bg-transparent"
                            value={saleSearchQuery}
                            onChange={(e) => setSaleSearchQuery(e.target.value)}
                            onKeyDown={(e) => e.stopPropagation()}
                          />
                        </div>
                        <div className="max-h-60 overflow-y-auto p-1">
                          {filteredSales.length === 0 ? (
                            <div className="py-4 text-center text-sm text-gray-500">Không tìm thấy nhân viên</div>
                          ) : (
                            filteredSales.map((sale: any) => (
                              <div
                                key={sale.id}
                                className="relative flex cursor-pointer select-none items-center rounded-sm py-2 pl-8 pr-2 text-sm hover:bg-blue-50 hover:text-blue-700"
                                onClick={() => {
                                  field.onChange(sale.id);
                                  delegateForm.clearErrors('saleId');
                                  setIsSaleDropdownOpen(false);
                                  setSaleSearchQuery('');
                                }}
                              >
                                {field.value === sale.id && (
                                  <span className="absolute left-2 flex h-3.5 w-3.5 items-center justify-center text-blue-600">
                                    <Check size={16} />
                                  </span>
                                )}
                                <span className={field.value === sale.id ? "font-medium text-blue-700" : ""}>
                                  {sale.fullName} ({sale.email})
                                </span>
                              </div>
                            ))
                          )}
                        </div>
                      </Popover.Content>
                    </Popover.Portal>
                  </Popover.Root>
                );
              }}
            />
            {delegateForm.formState.errors.saleId && (
              <p className="text-red-500 text-xs mt-1.5 flex items-center gap-1">
                <span className="inline-block w-3 h-3 bg-red-100 text-red-500 rounded-full text-center leading-[10px] text-[10px] font-bold">!</span>
                {delegateForm.formState.errors.saleId.message}
              </p>
            )}
          </div>
          <div className="flex justify-end gap-3 mt-8 pt-4 border-t border-gray-100">
            <button
              type="button"
              onClick={() => setIsDelegateModalOpen(false)}
              className="px-5 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-gray-200 transition-all"
            >
              Hủy
            </button>
            <button
              type="submit"
              disabled={delegateMutation.isPending || reassignMutation.isPending}
              className="px-5 py-2 text-sm font-medium text-white bg-primary rounded-md hover:opacity-90 focus:outline-none focus:ring-2 focus:ring-primary/50 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
            >
              Xác nhận
            </button>
          </div>
        </form>
      </Modal>

      {/* Cancel Approval Modal */}
      <Modal
        open={isCancelModalOpen}
        onClose={() => setIsCancelModalOpen(false)}
        title="Hủy phê duyệt (Kiểm tra chéo)"
      >
        <form onSubmit={cancelForm.handleSubmit(onCancelSubmit)} className="space-y-4">
          <div>
            <label className="block text-sm font-medium mb-1">Lý do từ chối / Vi phạm</label>
            <textarea
              {...cancelForm.register('rejectionReason')}
              className="w-full p-2 border rounded-md"
              rows={4}
              placeholder="Nhập chi tiết lý do..."
            />
            {cancelForm.formState.errors.rejectionReason && (
              <p className="text-error text-sm mt-1">{cancelForm.formState.errors.rejectionReason.message}</p>
            )}
          </div>
          <div className="flex justify-end gap-3 mt-6 pt-4 border-t">
            <button
              type="button"
              onClick={() => setIsCancelModalOpen(false)}
              className="px-4 py-2 border border-gray-300 rounded-md text-gray-700 hover:bg-gray-50 font-medium"
            >
              Đóng
            </button>
            <button
              type="submit"
              disabled={cancelMutation.isPending}
              className="px-4 py-2 bg-red-600 text-white rounded-md hover:bg-red-700 font-medium disabled:opacity-50"
            >
              Ghi nhận Vi phạm
            </button>
          </div>
        </form>
      </Modal>

      <AuditTrailSidebar
        isOpen={isAuditSidebarOpen}
        onClose={() => setIsAuditSidebarOpen(false)}
        enrollmentId={selectedAuditProfileId}
      />
    </div>
  );
}
