// Learner Requests Page - Đơn từ & Yêu cầu
import { useState, useRef, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { useTuition } from '@/hooks/useTuition';
import { useMyLatePayments, useSubmitLatePayment } from '@/hooks/useLatePayments';
import { useMyComplaints, useSubmitComplaint } from '@/hooks/useComplaints';
import { latePaymentSchema, LatePaymentFormValues } from '@/types/latePayment';
import { complaintSchema, ComplaintFormValues, ComplaintResponseDto } from '@/types/complaint';
import { Button, Input, Select } from '@/components/ui';
import { PageLoading } from '@/components/ui/LoadingSpinner';
import { Calendar, FileText, AlertCircle, Clock, CheckCircle, XCircle, Upload, Image, X } from 'lucide-react';
import { TuitionDetailResponse, LatePaymentResponseDto } from '@/types';
import { uploadService } from '@/services/upload.service';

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

const getStatusBadge = (status: 'PENDING' | 'APPROVED' | 'REJECTED' | string) => {
  switch (status) {
    case 'PENDING':
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-amber-50 text-amber-700 border border-amber-200">
          <Clock size={12} />
          Chờ xử lý
        </span>
      );
    case 'APPROVED':
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-700 border border-emerald-200">
          <CheckCircle size={12} />
          Đã chấp thuận
        </span>
      );
    case 'REJECTED':
      return (
        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-rose-50 text-rose-700 border border-rose-200">
          <XCircle size={12} />
          Đã từ chối
        </span>
      );
    default:
      return null;
  }
};

export default function Requests() {
  const [requestType, setRequestType] = useState<string>('LATE_PAYMENT');
  const [page, setPage] = useState(1);
  const [complaintPage, setComplaintPage] = useState(1);

  // Evidence image state for complaint form
  const [evidencePreview, setEvidencePreview] = useState<string | null>(null);
  const [evidenceUrl, setEvidenceUrl] = useState<string>('');
  const [isUploading, setIsUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Fetch data
  const { data: tuitionData, isLoading: isTuitionLoading } = useTuition();
  const { data: requestHistory, isLoading: isHistoryLoading, refetch } = useMyLatePayments(page, 5);
  const submitLatePayment = useSubmitLatePayment();

  // Complaint data
  const { data: complaintHistory, isLoading: isComplaintHistoryLoading, refetch: refetchComplaints } = useMyComplaints(complaintPage, 5);
  const submitComplaint = useSubmitComplaint();

  // Filter unpaid installments for extension selection
  const unpaidInstallments = tuitionData?.details?.filter(
    (item: TuitionDetailResponse) => !item.status || (item.status !== 'APPROVED' && item.status !== 'PAID' && item.status !== 'SUCCESS' && item.status !== 'WAITING_APPROVAL')
  ) || [];

  // Fetch all user's late payment requests to filter out already requested installments
  const { data: allRequestsData, isLoading: isAllRequestsLoading } = useMyLatePayments(1, 100);
  const allRequestsList = allRequestsData?.result?.data || [];

  const filteredInstallments = unpaidInstallments.filter((item) => {
    // Hide if there's a PENDING or APPROVED late payment request for this installment
    const hasRequest = allRequestsList.some(
      (req) => req.feePlanName === item.paymentRound && (req.status === 'PENDING' || req.status === 'APPROVED')
    );
    return !hasRequest;
  });

  // Form setup
  const {
    register,
    handleSubmit,
    reset,
    watch,
    setError,
    clearErrors,
    formState: { errors }
  } = useForm<LatePaymentFormValues>({
    resolver: zodResolver(latePaymentSchema),
    defaultValues: {
      planId: '',
      reason: '',
      expectedPayDate: ''
    }
  });

  // Complaint Form setup
  const {
    register: registerComplaint,
    handleSubmit: handleSubmitComplaint,
    reset: resetComplaint,
    formState: { errors: complaintErrors }
  } = useForm<ComplaintFormValues>({
    resolver: zodResolver(complaintSchema),
    defaultValues: {
      title: '',
      content: '',
      evidenceImage: ''
    }
  });

  const selectedPlanId = watch('planId');
  const selectedPlan = filteredInstallments.find(
    (p: TuitionDetailResponse) => p.registrationFeePlanId === Number(selectedPlanId)
  );

  const expectedPayDate = watch('expectedPayDate');

  useEffect(() => {
    if (!expectedPayDate) {
      return;
    }

    if (selectedPlan && selectedPlan.paymentDate) {
      const originalDate = new Date(selectedPlan.paymentDate);
      const newDate = new Date(expectedPayDate);

      if (newDate <= originalDate) {
        setError('expectedPayDate', {
          type: 'manual',
          message: `Hạn thanh toán mới phải sau hạn thanh toán cũ (${formatDate(selectedPlan.paymentDate)})`
        });
      } else {
        const maxDate = new Date(originalDate);
        maxDate.setDate(maxDate.getDate() + 30);
        if (newDate > maxDate) {
          setError('expectedPayDate', {
            type: 'manual',
            message: `Hạn thanh toán mới không được vượt quá 30 ngày kể từ hạn cũ (${formatDate(maxDate.toISOString())})`
          });
        } else {
          if (errors.expectedPayDate?.type === 'manual') {
            clearErrors('expectedPayDate');
          }
        }
      }
    }
  }, [expectedPayDate, selectedPlan, setError, clearErrors, errors.expectedPayDate?.type]);

  const onSubmit = async (values: LatePaymentFormValues) => {
    // Extra validation check: expectedPayDate must be after original due date and within 30 days
    if (selectedPlan && selectedPlan.paymentDate) {
      const originalDate = new Date(selectedPlan.paymentDate);
      const newDate = new Date(values.expectedPayDate);

      if (newDate <= originalDate) {
        setError('expectedPayDate', {
          type: 'manual',
          message: `Hạn thanh toán mới phải sau hạn thanh toán cũ (${formatDate(selectedPlan.paymentDate)})`
        });
        return;
      }

      const maxDate = new Date(originalDate);
      maxDate.setDate(maxDate.getDate() + 30);
      if (newDate > maxDate) {
        setError('expectedPayDate', {
          type: 'manual',
          message: `Hạn thanh toán mới không được vượt quá 30 ngày kể từ hạn cũ (${formatDate(maxDate.toISOString())})`
        });
        return;
      }
    }

    submitLatePayment.mutate({
      planId: Number(values.planId),
      expectedPayDate: values.expectedPayDate,
      reason: values.reason
    }, {
      onSuccess: () => {
        reset();
        refetch();
      }
    });
  };

  const isLoading = isTuitionLoading || isHistoryLoading || isAllRequestsLoading;
  const onComplaintSubmit = async (values: ComplaintFormValues) => {
    submitComplaint.mutate({
      title: values.title,
      content: values.content,
      evidenceImage: evidenceUrl || undefined,
    }, {
      onSuccess: () => {
        resetComplaint();
        setEvidencePreview(null);
        setEvidenceUrl('');
        refetchComplaints();
      }
    });
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // Validate file type and size
    const allowedTypes = ['image/jpeg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type)) {
      alert('Chỉ chấp nhận ảnh định dạng JPEG, PNG hoặc WebP');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      alert('Kích thước ảnh không được vượt quá 5MB');
      return;
    }

    // Preview
    const reader = new FileReader();
    reader.onloadend = () => setEvidencePreview(reader.result as string);
    reader.readAsDataURL(file);

    // Upload
    setIsUploading(true);
    try {
      const url = await uploadService.uploadImage(file);
      setEvidenceUrl(url);
    } catch {
      alert('Không thể tải ảnh lên. Vui lòng thử lại.');
      setEvidencePreview(null);
    } finally {
      setIsUploading(false);
    }
  };

  const removeImage = () => {
    setEvidencePreview(null);
    setEvidenceUrl('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const historyData = requestHistory?.result;
  const complaintHistoryData = complaintHistory?.result;

  if (isLoading || isComplaintHistoryLoading) return <PageLoading />;

  return (
    <div className="max-w-7xl mx-auto p-6 md:p-8">
      {/* Header */}
      <header className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
          <FileText className="text-primary" />
          Đơn từ & Yêu cầu
        </h1>
        <p className="text-slate-500 mt-2">
          Gửi các yêu cầu gia hạn học phí hoặc khiếu nại của bạn và theo dõi trạng thái xử lý trực tiếp.
        </p>
      </header>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">

        {/* Left Column: Create Request Form */}
        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 shadow-sm h-fit">
          <h2 className="text-lg font-bold text-slate-800 mb-5 border-b border-slate-100 pb-3">Tạo yêu cầu mới</h2>

          <div className="space-y-5">
            {/* Select Request Type */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-2">Loại yêu cầu</label>
              <Select
                value={requestType}
                onChange={(e) => setRequestType(e.target.value)}
                options={[
                  { label: 'Yêu cầu gia hạn thanh toán học phí', value: 'LATE_PAYMENT' },
                  { label: 'Khiếu nại / Ý kiến khác', value: 'COMPLAINT' }
                ]}
              />
            </div>

            {/* Late Payment Specific Form */}
            {requestType === 'LATE_PAYMENT' && (
              <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">

                {/* Select Debt Installment */}
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Khoản học phí cần gia hạn</label>
                  {filteredInstallments.length === 0 ? (
                    <div className="flex gap-2 items-start p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-600 text-sm">
                      <AlertCircle className="text-slate-400 mt-0.5 shrink-0" size={16} />
                      <p>Không tìm thấy khoản công nợ/học phí chưa đóng nào khả dụng để yêu cầu gia hạn.</p>
                    </div>
                  ) : (
                    <>
                      <select
                        {...register('planId')}
                        className="w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm focus:border-primary focus:ring-primary shadow-sm"
                      >
                        <option value="">-- Chọn đợt thanh toán --</option>
                        {filteredInstallments.map((item: TuitionDetailResponse) => (
                          <option key={item.registrationFeePlanId} value={item.registrationFeePlanId}>
                            {item.paymentRound} - {formatCurrency(item.amount)} (Hạn cũ: {formatDate(item.paymentDate)})
                          </option>
                        ))}
                      </select>
                      {errors.planId && (
                        <p className="mt-1.5 text-xs font-medium text-red-600">{errors.planId.message}</p>
                      )}
                    </>
                  )}
                </div>


                {/* Display Current Due Date details */}
                {selectedPlan && (
                  <div className="bg-blue-50/50 p-4 border border-blue-100 rounded-xl space-y-2.5 text-sm">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Mức đóng:</span>
                      <span className="font-bold text-slate-800">{formatCurrency(selectedPlan.amount)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Hạn chót hiện tại:</span>
                      <span className="font-bold text-slate-800 flex items-center gap-1">
                        <Calendar size={14} className="text-slate-400" />
                        {formatDate(selectedPlan.paymentDate)}
                      </span>
                    </div>
                  </div>
                )}

                {/* New Due Date Input */}
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Hạn thanh toán mới mong muốn</label>
                  <Input
                    type="date"
                    {...register('expectedPayDate')}
                    error={errors.expectedPayDate?.message}
                  />
                </div>

                {/* Reason Textarea */}
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Lý do xin gia hạn</label>
                  <textarea
                    {...register('reason')}
                    rows={4}
                    placeholder="Mô tả chi tiết lý do bạn cần xin gia hạn nộp học phí..."
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-primary focus:ring-primary shadow-sm"
                  />
                  {errors.reason && (
                    <p className="mt-1.5 text-xs font-medium text-red-600">{errors.reason.message}</p>
                  )}
                </div>

                {/* Submit button - disables immediately to prevent double submission */}
                <Button
                  type="submit"
                  className="w-full justify-center text-sm font-semibold h-11"
                  disabled={submitLatePayment.isPending || filteredInstallments.length === 0}
                >
                  {submitLatePayment.isPending ? 'Đang xử lý gửi đơn...' : 'Gửi yêu cầu gia hạn'}
                </Button>
              </form>
            )}

            {/* Complaint Form */}
            {requestType === 'COMPLAINT' && (
              <form onSubmit={handleSubmitComplaint(onComplaintSubmit)} className="space-y-5">
                {/* Complaint Title */}
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Tiêu đề khiếu nại</label>
                  <Input
                    type="text"
                    {...registerComplaint('title')}
                    placeholder="Nhập tiêu đề khiếu nại..."
                    error={complaintErrors.title?.message}
                  />
                </div>

                {/* Complaint Content */}
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Nội dung khiếu nại</label>
                  <textarea
                    {...registerComplaint('content')}
                    rows={5}
                    placeholder="Mô tả chi tiết nội dung khiếu nại, phản ánh hoặc ý kiến của bạn..."
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:border-primary focus:ring-primary shadow-sm"
                  />
                  {complaintErrors.content && (
                    <p className="mt-1.5 text-xs font-medium text-red-600">{complaintErrors.content.message}</p>
                  )}
                </div>

                {/* Evidence Image Upload */}
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Ảnh minh chứng (tùy chọn)</label>
                  {!evidencePreview ? (
                    <div
                      onClick={() => fileInputRef.current?.click()}
                      className="flex flex-col items-center justify-center gap-2 p-6 border-2 border-dashed border-slate-200 rounded-xl cursor-pointer hover:border-primary hover:bg-blue-50/30 transition-colors"
                    >
                      <Upload size={24} className="text-slate-400" />
                      <p className="text-xs text-slate-500">Nhấn để tải ảnh minh chứng lên</p>
                      <p className="text-[10px] text-slate-400">JPEG, PNG, WebP • Tối đa 5MB</p>
                    </div>
                  ) : (
                    <div className="relative border border-slate-200 rounded-xl overflow-hidden">
                      <img src={evidencePreview} alt="Minh chứng" className="w-full h-48 object-cover" />
                      {isUploading && (
                        <div className="absolute inset-0 bg-black/40 flex items-center justify-center">
                          <div className="text-white text-sm font-semibold flex items-center gap-2">
                            <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                            Đang tải lên...
                          </div>
                        </div>
                      )}
                      {!isUploading && (
                        <button
                          type="button"
                          onClick={removeImage}
                          className="absolute top-2 right-2 bg-white/90 hover:bg-white rounded-full p-1.5 shadow-md transition-colors"
                        >
                          <X size={14} className="text-slate-600" />
                        </button>
                      )}
                    </div>
                  )}
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleImageUpload}
                    className="hidden"
                  />
                </div>

                {/* Submit button */}
                <Button
                  type="submit"
                  className="w-full justify-center text-sm font-semibold h-11"
                  disabled={submitComplaint.isPending || isUploading}
                >
                  {submitComplaint.isPending ? 'Đang gửi đơn khiếu nại...' : 'Gửi đơn khiếu nại'}
                </Button>
              </form>
            )}
          </div>
        </section>

        {/* Right Column: Request Submission History */}
        <section className="lg:col-span-7 space-y-6">

          {/* Late Payment History */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm h-fit">
            <h2 className="text-lg font-bold text-slate-800 mb-5 border-b border-slate-100 pb-3">Lịch sử yêu cầu gia hạn</h2>

            <div className="space-y-4">
              {!historyData || historyData.data.length === 0 ? (
                <div className="text-center py-12 border-2 border-dashed border-slate-100 rounded-xl">
                  <FileText className="mx-auto text-slate-300 mb-3" size={40} />
                  <p className="text-slate-500 text-sm">Bạn chưa gửi yêu cầu gia hạn học phí nào.</p>
                </div>
              ) : (
                <>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead className="bg-slate-50 text-slate-600 text-xs font-semibold uppercase tracking-wider">
                        <tr>
                          <th className="px-4 py-3 border-b border-slate-200">Đợt học phí</th>
                          <th className="px-4 py-3 border-b border-slate-200 text-center">Hạn mới xin</th>
                          <th className="px-4 py-3 border-b border-slate-200">Trạng thái</th>
                          <th className="px-4 py-3 border-b border-slate-200 text-center">Ngày gửi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 text-sm">
                        {historyData.data.map((req: LatePaymentResponseDto) => (
                          <tr key={req.latePaymentRequestId} className="hover:bg-slate-50/50">
                            <td className="px-4 py-4">
                              <div className="font-medium text-slate-800">{req.feePlanName}</div>
                              <div className="text-xs text-slate-500 mt-0.5">{formatCurrency(req.feePlanAmount)}</div>
                              {req.reason && (
                                <div className="text-xs text-slate-400 italic mt-1 max-w-[250px] truncate" title={req.reason}>
                                  Lý do: {req.reason}
                                </div>
                              )}
                            </td>
                            <td className="px-4 py-4 text-center text-slate-700">
                              {formatDate(req.expectedPayDate)}
                            </td>
                            <td className="px-4 py-4">
                              {getStatusBadge(req.status)}
                            </td>
                            <td className="px-4 py-4 text-center text-slate-500 text-xs">
                              {formatDate(req.createdAt)}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Pagination */}
                  {historyData.totalPages > 1 && (
                    <div className="flex justify-between items-center pt-4 border-t border-slate-100">
                      <button
                        className="px-3 py-1.5 text-xs bg-slate-100 text-slate-600 hover:bg-slate-200 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed font-semibold"
                        onClick={() => setPage((prev) => Math.max(prev - 1, 1))}
                        disabled={page === 1}
                      >
                        Trang trước
                      </button>
                      <span className="text-xs text-slate-500">
                        Trang {page} / {historyData.totalPages}
                      </span>
                      <button
                        className="px-3 py-1.5 text-xs bg-slate-100 text-slate-600 hover:bg-slate-200 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed font-semibold"
                        onClick={() => setPage((prev) => Math.min(prev + 1, historyData.totalPages))}
                        disabled={page === historyData.totalPages}
                      >
                        Trang sau
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>

          {/* Complaint History */}
          <div className="bg-white border border-slate-200 rounded-2xl p-6 shadow-sm h-fit">
            <h2 className="text-lg font-bold text-slate-800 mb-5 border-b border-slate-100 pb-3 flex items-center gap-2">
              <AlertCircle size={18} className="text-orange-500" />
              Lịch sử đơn khiếu nại
            </h2>

            <div className="space-y-4">
              {!complaintHistoryData || complaintHistoryData.data.length === 0 ? (
                <div className="text-center py-12 border-2 border-dashed border-slate-100 rounded-xl">
                  <FileText className="mx-auto text-slate-300 mb-3" size={40} />
                  <p className="text-slate-500 text-sm">Bạn chưa gửi đơn khiếu nại nào.</p>
                </div>
              ) : (
                <>
                  <div className="space-y-3">
                    {complaintHistoryData.data.map((complaint: ComplaintResponseDto) => (
                      <div
                        key={complaint.complaintRequestId}
                        className="border border-slate-200 rounded-xl p-4 hover:shadow-sm transition-shadow"
                      >
                        <div className="flex items-start justify-between gap-3 mb-2">
                          <h3 className="font-semibold text-slate-800 text-sm line-clamp-1">{complaint.title}</h3>
                          {getStatusBadge(complaint.status)}
                        </div>
                        <p className="text-xs text-slate-500 line-clamp-2 leading-relaxed mb-3">{complaint.content}</p>
                        {complaint.evidenceImage && (
                          <div className="mb-3">
                            <a href={complaint.evidenceImage} target="_blank" rel="noopener noreferrer"
                              className="inline-flex items-center gap-1.5 text-xs text-blue-600 hover:text-blue-700 font-medium">
                              <Image size={12} />
                              Xem ảnh minh chứng
                            </a>
                          </div>
                        )}
                        <div className="flex items-center gap-3 text-[11px] text-slate-400">
                          <span className="flex items-center gap-1">
                            <Clock size={11} />
                            Gửi lúc {formatDateTime(complaint.createdAt)}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Pagination */}
                  {complaintHistoryData.totalPages > 1 && (
                    <div className="flex justify-between items-center pt-4 border-t border-slate-100">
                      <button
                        className="px-3 py-1.5 text-xs bg-slate-100 text-slate-600 hover:bg-slate-200 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed font-semibold"
                        onClick={() => setComplaintPage((prev) => Math.max(prev - 1, 1))}
                        disabled={complaintPage === 1}
                      >
                        Trang trước
                      </button>
                      <span className="text-xs text-slate-500">
                        Trang {complaintPage} / {complaintHistoryData.totalPages}
                      </span>
                      <button
                        className="px-3 py-1.5 text-xs bg-slate-100 text-slate-600 hover:bg-slate-200 rounded-lg disabled:opacity-50 disabled:cursor-not-allowed font-semibold"
                        onClick={() => setComplaintPage((prev) => Math.min(prev + 1, complaintHistoryData.totalPages))}
                        disabled={complaintPage === complaintHistoryData.totalPages}
                      >
                        Trang sau
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}