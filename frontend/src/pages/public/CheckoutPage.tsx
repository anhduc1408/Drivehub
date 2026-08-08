import { useState, useMemo, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { usePublicCourseDetail } from '@/hooks/usePublicCourse';
import { useAuthStore } from '@/store';
import { orderService } from '@/services/order.service';
import { ROUTES } from '@/constants';
import { formatCurrency } from '@/lib/utils';
import { ArrowLeft, CheckCircle2, ChevronDown, ChevronUp, AlertCircle, ShieldCheck, Mail } from 'lucide-react';

const createCheckoutSchema = (isGuest: boolean) => z.object({
  fullName: isGuest
    ? z.string()
      .min(2, 'Họ và tên phải có ít nhất 2 ký tự')
      .regex(/^[a-zA-ZÀ-ỹ0-9\s]+$/, 'Họ và tên không được chứa ký tự đặc biệt')
    : z.string().optional(),
  phone: isGuest
    ? z.string().regex(/^(0|\+84)(\s|\.)?((3[2-9])|(5[689])|(7[06-9])|(8[1-689])|(9[0-46-9]))(\d)(\s|\.)?(\d{3})(\s|\.)?(\d{3})$/, 'Số điện thoại không hợp lệ')
    : z.string().optional(),
  email: isGuest
    ? z.string().min(1, 'Vui lòng nhập email').email('Email không đúng định dạng')
    : z.string().email('Email không đúng định dạng').optional().or(z.literal('')),
  otp: isGuest
    ? z.string().length(6, 'Mã xác thực phải gồm 6 chữ số')
    : z.string().length(6, 'Mã xác thực phải gồm 6 chữ số').optional().or(z.literal('')),
  installmentIds: z.array(z.number()).min(1, 'Vui lòng chọn ít nhất một kỳ thanh toán'),
  referralEmail: z.string().email('Email người giới thiệu không hợp lệ').optional().or(z.literal('')),
  paymentMethod: z.enum(['PAYOS']),
});

type CheckoutFormValues = {
  fullName?: string;
  phone?: string;
  email?: string;
  otp?: string;
  installmentIds: number[];
  referralEmail?: string;
  paymentMethod: 'PAYOS';
};

export default function CheckoutPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const courseId = parseInt(id ?? '0', 10);

  const { isAuthenticated, user } = useAuthStore();
  const isGuest = !isAuthenticated;

  const { data: course, isLoading, isError } = usePublicCourseDetail(courseId);

  const [otpSent, setOtpSent] = useState(false);
  const [countdown, setCountdown] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const {
    control,
    handleSubmit,
    watch,
    getValues,
    setValue,
    setError,
    trigger,
    formState: { errors }
  } = useForm<CheckoutFormValues>({
    mode: 'onChange',
    resolver: zodResolver(createCheckoutSchema(isGuest)),
    defaultValues: {
      fullName: isGuest ? '' : (user?.fullName || ''),
      phone: isGuest ? '' : (user?.phone || ''),
      email: isGuest ? '' : (user?.email || ''),

      otp: '',
      installmentIds: [],
      referralEmail: '',
      paymentMethod: 'PAYOS',
    }
  });

  const selectedInstallmentIds = watch('installmentIds');
  const watchEmail = watch('email');

  useEffect(() => {
    if (countdown > 0) {
      const timer = setTimeout(() => setCountdown(countdown - 1), 1000);
      return () => clearTimeout(timer);
    }
  }, [countdown]);

  useEffect(() => {
    if (course?.feeBatches?.length && selectedInstallmentIds.length === 0) {
      setValue('installmentIds', [course.feeBatches[0].courseFeeBatchId], { shouldValidate: true });
    }
  }, [course, selectedInstallmentIds.length, setValue]);

  const targetPrice = useMemo(() => {
    if (!course || !selectedInstallmentIds.length) return 0;
    return course.feeBatches
      .filter((batch) => selectedInstallmentIds.includes(batch.courseFeeBatchId))
      .reduce((acc, curr) => acc + curr.cost, 0);
  }, [course, selectedInstallmentIds]);

  const handleSendOtp = async () => {
    const isValidEmail = await trigger('email');
    if (!isValidEmail) return;
    try {
      await orderService.sendOtp(watchEmail!);
      setOtpSent(true);
      setCountdown(60);
      setSubmitError(null);
    } catch (err: any) {
      setError('email', { type: 'manual', message: err.response?.data?.message || 'Không thể gửi OTP. Vui lòng thử lại.' });
    }
  };

  const onSubmit = async (data: any) => {
      try {
        setIsSubmitting(true);
        setSubmitError(null);
        const res = await orderService.submitOrder({
          courseId,
          fullName: isGuest ? data.fullName : undefined,
          phone: isGuest ? data.phone : undefined,
          email: isGuest ? data.email : undefined,
          otp: isGuest ? data.otp : undefined,
          installmentIds: data.installmentIds,
          referralEmail: data.referralEmail || undefined,
          paymentMethod: data.paymentMethod,
        });

        // [HACK] Bỏ qua PayOS, chuyển thẳng tới trang thành công
        navigate('/payment/success');
      } catch (err: any) {
        const errorMessage = err.response?.data?.message || 'Đã có lỗi xảy ra. Vui lòng thử lại.';
        const errorCode = err.response?.data?.code;

        if (errorMessage.toLowerCase().includes('otp') || errorMessage.toLowerCase().includes('mã xác thực') || errorMessage.toLowerCase().includes('xác thực')) {
          setError('otp', { type: 'manual', message: errorMessage });
        } else if (errorCode === 10028 || errorMessage.toLowerCase().includes('số điện thoại')) {
          setError('phone', { type: 'manual', message: errorMessage });
        } else if (errorCode === 10027 || errorMessage.toLowerCase().includes('email đã tồn tại')) {
          setError('email', { type: 'manual', message: errorMessage });
        } else {
          setSubmitError(errorMessage);
        }
      } finally {
        setIsSubmitting(false);
      }
    };

    const onError = (errors: any) => {
      console.log('Validation Errors:', errors);
      setSubmitError('Lỗi điền form: ' + Object.keys(errors).join(', '));
    };

    if (isLoading) {
      return <div className="min-h-screen flex items-center justify-center">Đang tải thông tin...</div>;
    }

    if (isError || !course) {
      return (
        <div className="min-h-screen flex flex-col items-center justify-center p-6 gap-4 text-center">
          <AlertCircle size={48} className="text-red-500" />
          <p className="text-lg font-semibold">Lỗi tải dữ liệu khóa học</p>
          <button onClick={() => navigate(ROUTES.COURSE_LIST)} className="text-primary hover:underline">Quay lại danh sách</button>
        </div>
      );
    }

    return (
      <div className="min-h-screen bg-background py-10 px-4">
        <div className="max-w-5xl mx-auto">

          {/* Tiêu đề trang */}
          <div className="mb-6">
            <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-sm text-on-surface-variant hover:text-on-surface mb-4">
              <ArrowLeft size={16} /> Quay lại
            </button>

            <h1 className="text-2xl font-bold text-on-surface">Thanh toán khóa học</h1>
          </div>

          <div className="flex flex-col lg:flex-row gap-8">

            {/* Lựa chọn và Biểu mẫu */}
            <div className="flex-1 space-y-6">
              <form id="checkout-form" onSubmit={handleSubmit(onSubmit, onError)} className="space-y-6">
                {/* Thông tin GUEST */}
                {isGuest && (
                  <div className="bg-surface p-6 rounded-xl border border-default shadow-md space-y-4">
                    <h2 className="font-semibold text-lg flex items-center gap-2">
                      <Mail size={20} className="text-primary" />
                      Xác thực Thông tin
                    </h2>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <label className="text-sm font-medium text-gray-700">Họ và tên</label>
                        <Controller
                          name="fullName"
                          control={control}
                          render={({ field }) => (
                            <input
                              {...field}
                              type="text"
                              placeholder="Nhập họ và tên"
                              className="w-full border border-strong rounded-xl px-4 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                            />
                          )}
                        />
                        {errors.fullName && <p className="text-red-500 text-xs">{errors.fullName.message}</p>}
                      </div>

                      <div className="space-y-2">
                        <label className="text-sm font-medium text-gray-700">Số điện thoại</label>
                        <Controller
                          name="phone"
                          control={control}
                          render={({ field }) => (
                            <input
                              {...field}
                              type="tel"
                              placeholder="Nhập số điện thoại"
                              className="w-full border border-strong rounded-xl px-4 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                            />
                          )}
                        />
                        {errors.phone && <p className="text-red-500 text-xs">{errors.phone.message}</p>}
                      </div>
                    </div>

                    <div className="space-y-2">
                      <label className="text-sm font-medium text-gray-700">Địa chỉ Email</label>
                      <div className="flex gap-3">
                        <Controller
                          name="email"
                          control={control}
                          render={({ field }) => (
                            <input
                              {...field}
                              type="email"
                              disabled={otpSent && countdown > 0}
                              placeholder="Nhập email của bạn"
                              className="flex-1 border border-strong rounded-xl px-4 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                            />
                          )}
                        />
                        <button
                          type="button"
                          onClick={handleSendOtp}
                          disabled={countdown > 0 || !watchEmail || !!errors.email}
                          className="px-4 py-2 bg-blue-100 text-blue-700 text-sm font-medium rounded-xl hover:bg-blue-200 disabled:opacity-50"
                        >
                          {countdown > 0 ? `Chờ ${countdown}s` : 'Nhận mã'}
                        </button>
                      </div>
                      {errors.email && <p className="text-red-500 text-xs">{errors.email.message}</p>}
                    </div>

                    {otpSent && (
                      <div className="space-y-2">
                        <label className="text-sm font-medium text-gray-700">Mã xác thực (OTP)</label>
                        <Controller
                          name="otp"
                          control={control}
                          render={({ field }) => (
                            <input
                              {...field}
                              type="text"
                              maxLength={6}
                              placeholder="Nhập 6 số OTP gửi về email"
                              className="w-full border border-strong rounded-xl px-4 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none tracking-widest"
                            />
                          )}
                        />
                        {errors.otp && <p className="text-red-500 text-xs">{errors.otp.message}</p>}
                      </div>
                    )}
                  </div>
                )}

                {/* Chọn kỳ hạn */}
                <div className="bg-surface p-6 rounded-xl border border-default shadow-md space-y-4">
                  <h2 className="font-semibold text-lg flex items-center gap-2">
                    <ShieldCheck size={20} className="text-green-600" />
                    Lựa chọn gói thanh toán
                  </h2>
                  {errors.installmentIds && <p className="text-red-500 text-xs">{errors.installmentIds.message}</p>}

                  <div className="space-y-3">
                    {course.feeBatches.map((batch, index) => {
                      const isFirst = index === 0;
                      return (
                        <Controller
                          key={batch.courseFeeBatchId}
                          name="installmentIds"
                          control={control}
                          render={({ field }) => {
                            const isChecked = field.value.includes(batch.courseFeeBatchId);
                            return (
                              <label className={`flex items-start gap-4 p-4 rounded-xl border cursor-pointer transition-all ${isChecked ? 'border-blue-500 bg-blue-50/30' : 'border-default hover:bg-background'}`}>
                                <div className="pt-1">
                                  <input
                                    type="checkbox"
                                    value={batch.courseFeeBatchId}
                                    disabled={isFirst} // First batch is mandatory normally, but based on your logic, we can allow selection
                                    checked={isFirst ? true : isChecked}
                                    onChange={(e) => {
                                      if (isFirst) return; // Prevent unchecking first batch
                                      let newSelectedIds = [...field.value];
                                      if (e.target.checked) {
                                        course.feeBatches.slice(0, index + 1).forEach(b => {
                                          if (!newSelectedIds.includes(b.courseFeeBatchId)) {
                                            newSelectedIds.push(b.courseFeeBatchId);
                                          }
                                        });
                                      } else {
                                        const idsToRemove = course.feeBatches.slice(index).map(b => b.courseFeeBatchId);
                                        newSelectedIds = newSelectedIds.filter(id => !idsToRemove.includes(id));
                                      }
                                      field.onChange(newSelectedIds);
                                    }}
                                    className="w-4 h-4 text-primary rounded border-strong focus:ring-blue-500"
                                  />
                                </div>
                                <div className="flex-1">
                                  <p className="font-medium text-on-surface">{batch.name || `Đợt ${index + 1}`}</p>
                                  <p className="text-sm text-on-surface-variant">{batch.duration === 0 ? 'Thanh toán ngay khi đăng ký' : `Sau ${batch.duration} ngày`}</p>
                                </div>
                                <div className="text-right">
                                  <p className="font-semibold text-blue-700">{formatCurrency(batch.cost)}</p>
                                </div>
                              </label>
                            );
                          }}
                        />
                      );
                    })}
                  </div>
                </div>

                {/* Referral */}
                <div className="bg-surface p-6 rounded-xl border border-default shadow-md space-y-4">
                  <h2 className="font-semibold text-base text-on-surface">Mã giới thiệu (Tùy chọn)</h2>
                  <Controller
                    name="referralEmail"
                    control={control}
                    render={({ field }) => (
                      <input
                        {...field}
                        type="email"
                        placeholder="Email giáo viên / nhân viên sale"
                        className="w-full border border-strong rounded-xl px-4 py-2 text-sm focus:ring-2 focus:ring-blue-500 outline-none"
                      />
                    )}
                  />
                  {errors.referralEmail && <p className="text-red-500 text-xs">{errors.referralEmail.message}</p>}
                </div>

                {submitError && (
                  <div className="p-4 bg-red-50 text-red-700 text-sm rounded-xl border border-red-200 flex items-center gap-2">
                    <AlertCircle size={16} />
                    {submitError}
                  </div>
                )}
              </form>
            </div>

            {/* Tóm tắt Đơn hàng */}
            <div className="w-full lg:w-96 flex-shrink-0">
              <div className="sticky top-24 bg-surface p-6 rounded-xl border border-default shadow-md space-y-6">
                <div>
                  <h3 className="font-bold text-on-surface line-clamp-2">{course.name}</h3>
                  <p className="text-sm text-on-surface-variant mt-1">{course.duration}</p>
                </div>

                <div className="border-t border-b border-gray-100 py-4 space-y-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-on-surface-variant">Tổng học phí</span>
                    <span className="font-medium">{formatCurrency(course.totalCost)}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-on-surface-variant">Kỳ hạn đã chọn</span>
                    <span className="font-medium text-primary">{selectedInstallmentIds.length} đợt</span>
                  </div>
                </div>

                <div className="flex justify-between items-center mb-6">
                  <span className="text-base font-semibold text-on-surface">Thanh toán ngay</span>
                  <span className="text-2xl font-bold text-blue-700">{formatCurrency(targetPrice)}</span>
                </div>

                <button
                  form="checkout-form"
                  type="submit"
                  disabled={isSubmitting || targetPrice === 0 || (isGuest && (!otpSent || !getValues('otp')))}
                  className="w-full py-3.5 bg-primary-950 hover:bg-primary-900 text-white rounded-xl font-bold text-base transition-colors shadow-md disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {isSubmitting ? 'Đang xử lý...' : 'Xác nhận thanh toán'}
                </button>

                <p className="text-xs text-center text-on-surface-variant">
                  Bằng việc xác nhận thanh toán, bạn đồng ý với <a href="#" className="text-primary hover:underline">Điều khoản & Dịch vụ</a> của DriveHub
                </p>
              </div>
            </div>

          </div>

        </div>
      </div>
    );
}
