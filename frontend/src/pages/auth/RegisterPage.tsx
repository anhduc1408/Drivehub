import { useState, useEffect } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import {
  ArrowLeft,
  Lock,
  Mail,
  Phone,
  ShieldCheck,
  BookMarked,
  X,
  Loader2,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Form } from '@/components/ui/Form';
import { useToast, usePublicRules, usePublicPolicies } from '@/hooks';
import { authService, userService } from '@/services';
import { ROUTES } from '@/constants';
import { getErrorMessage } from '@/lib/utils';
import { globalEmailField, globalPasswordField, globalPhoneField } from '@/lib/validation';
import type { Rule } from '@/services/rule.service';

// ============================================================
// REGISTER SCHEMA
// ============================================================

const registerSchema = z
  .object({
    email: globalEmailField,
    phone: globalPhoneField,
    password: globalPasswordField,
    confirmPassword: z.string().min(1, 'Vui lòng xác nhận mật khẩu'),
    agreedToTerms: z.boolean().refine((v) => v === true, {
      message: 'Bạn phải đồng ý với quy tắc và điều khoản để tiếp tục',
    }),
    otpCode: z.string().optional(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Mật khẩu xác nhận không trùng khớp',
    path: ['confirmPassword'],
  });

type RegisterForm = z.infer<typeof registerSchema>;

// ============================================================
// RULES MODAL COMPONENT
// ============================================================

interface RulesModalProps {
  open: boolean;
  onClose: () => void;
  onAgree: () => void;
}

function RulesModal({ open, onClose, onAgree }: RulesModalProps) {
  const { data: rules = [], isLoading: isLoadingRules } = usePublicRules();
  const { data: policies = [], isLoading: isLoadingPolicies } = usePublicPolicies();
  
  const isLoading = isLoadingRules || isLoadingPolicies;

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-[60] flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="rules-modal-title">
      {/* Overlay */}
      <div
        className="absolute inset-0 bg-black/60 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden="true"
      />

      {/* Panel */}
      <div className="relative z-10 w-full max-w-3xl bg-surface rounded-2xl shadow-2xl flex flex-col max-h-[85vh] animate-in fade-in zoom-in-95 duration-200">

        {/* Header */}
        <div className="flex items-start justify-between px-6 pt-6 pb-4 border-b border-neutral-100 shrink-0">
          <div>
            <div className="flex items-center gap-2 mb-1">
              <BookMarked size={18} className="text-primary" />
              <h2 id="rules-modal-title" className="text-lg font-bold text-neutral-900">
                Quy tắc &amp; Điều khoản sử dụng
              </h2>
            </div>
            <p className="text-sm text-neutral-500">
              Vui lòng đọc kỹ các quy tắc và điều khoản dưới đây trước khi đăng ký tài khoản
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="ml-4 flex-shrink-0 p-1.5 rounded-xl text-neutral-400 hover:bg-neutral-100 hover:text-neutral-600 transition-colors"
            aria-label="Đóng"
          >
            <X size={18} />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-8">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-16 gap-3">
              <Loader2 className="animate-spin text-primary" size={28} />
              <p className="text-sm text-neutral-400">Đang tải nội dung điều khoản...</p>
            </div>
          ) : rules.length === 0 && policies.length === 0 ? (
            <div className="text-center py-16">
              <BookMarked size={40} className="mx-auto text-neutral-300 mb-3" />
              <p className="text-sm text-neutral-400">Chưa có quy tắc hay điều khoản nào được công bố.</p>
            </div>
          ) : (
            <>
              {/* Quy tắc Section */}
              {rules.length > 0 && (
                <div>
                  <h3 className="text-base font-bold text-neutral-900 mb-4 flex items-center gap-2 border-b border-neutral-100 pb-2">
                    <span className="w-1.5 h-4 bg-primary rounded-full" />
                    Quy tắc hệ thống
                  </h3>
                  <ol className="space-y-4 pl-1">
                    {rules.map((rule, index) => (
                      <li key={rule.systemRuleId} className="flex gap-4 items-start">
                        <span className="flex-shrink-0 w-6 h-6 rounded-full bg-primary/10 text-primary text-xs font-bold flex items-center justify-center mt-0.5">
                          {index + 1}
                        </span>
                        <div className="flex-1 text-sm text-neutral-700 leading-relaxed whitespace-pre-line">
                          {rule.description}
                        </div>
                      </li>
                    ))}
                  </ol>
                </div>
              )}

              {/* Điều khoản Section */}
              {policies.length > 0 && (
                <div>
                  <h3 className="text-base font-bold text-neutral-900 mb-4 flex items-center gap-2 border-b border-neutral-100 pb-2">
                    <span className="w-1.5 h-4 bg-primary rounded-full" />
                    Điều khoản sử dụng
                  </h3>
                  <ol className="space-y-4 pl-1">
                    {policies.map((policy, index) => (
                      <li key={policy.id} className="flex gap-4 items-start">
                        <span className="flex-shrink-0 w-6 h-6 rounded-full bg-primary/10 text-primary text-xs font-bold flex items-center justify-center mt-0.5">
                          {index + 1}
                        </span>
                        <div className="flex-1 text-sm text-neutral-700 leading-relaxed whitespace-pre-line">
                          {policy.content}
                        </div>
                      </li>
                    ))}
                  </ol>
                </div>
              )}
            </>
          )}
        </div>

        {/* Divider */}
        <div className="h-px bg-neutral-100 shrink-0" />

        {/* Footer */}
        <div className="px-6 py-4 shrink-0 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            className="text-sm font-medium text-neutral-500 hover:text-neutral-700 transition-colors px-3 py-1.5 rounded-xl hover:bg-neutral-100"
          >
            Đóng
          </button>
          <Button
            type="button"
            size="md"
            onClick={() => {
              onAgree();
              onClose();
            }}
          >
            Tôi đã đọc và đồng ý
          </Button>
        </div>
      </div>
    </div>
  );
}

// ============================================================
// REGISTER PAGE
// ============================================================

export default function RegisterPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { success, error: toastError } = useToast();

  const [step, setStep] = useState<1 | 2>(1);
  const [cooldown, setCooldown] = useState(0);
  const [isSendingOtp, setIsSendingOtp] = useState(false);
  const [isRulesModalOpen, setIsRulesModalOpen] = useState(false);

  const queryEmail = searchParams.get('email') || '';

  const {
    register,
    handleSubmit,
    watch,
    setValue,
    setError,
    trigger,
    formState: { errors, isSubmitting },
  } = useForm<RegisterForm>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      email: queryEmail,
      phone: '',
      password: '',
      confirmPassword: '',
      agreedToTerms: false,
      otpCode: '',
    },
  });

  const emailValue = watch('email');
  const agreedToTerms = watch('agreedToTerms');
  const passwordValue = watch('password') || '';
  const checks = {
    length: passwordValue.length >= 8,
    uppercase: /[A-Z]/.test(passwordValue),
    lowercase: /[a-z]/.test(passwordValue),
    number: /[0-9]/.test(passwordValue),
  };

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((c) => c - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  const handleSendOtp = async (silent = false) => {
    try {
      setIsSendingOtp(true);
      await authService.sendOtp(emailValue);
      if (!silent) {
        success('Gửi OTP thành công', 'Vui lòng kiểm tra email của bạn để lấy mã xác thực.');
      }
      setCooldown(60);
      return true;
    } catch (err) {
      toastError('Gửi OTP thất bại', getErrorMessage(err));
      return false;
    } finally {
      setIsSendingOtp(false);
    }
  };

  const handleNextStep = async () => {
    const isValid = await trigger(['email', 'phone', 'password', 'confirmPassword', 'agreedToTerms']);
    if (!isValid) return;

    const sent = await handleSendOtp();
    if (sent) {
      setStep(2);
    }
  };

  async function onSubmit(data: RegisterForm) {
    if (step === 1) {
      await handleNextStep();
      return;
    }

    if (!data.otpCode || data.otpCode.trim() === '') {
      setError('otpCode', { type: 'manual', message: 'Vui lòng nhập mã OTP' });
      return;
    }

    try {
      await userService.register({
        email: data.email,
        phone: data.phone,
        password: data.password,
        confirmPassword: data.confirmPassword,
        otpCode: data.otpCode,
      });
      success('Đăng ký thành công', 'Tài khoản của bạn đã được khởi tạo. Hãy đăng nhập ngay!');
      navigate(ROUTES.LOGIN);
    } catch (err) {
      toastError('Đăng ký thất bại', getErrorMessage(err));
    }
  }

  return (
    <>
      <div className="rounded-2xl bg-surface p-8 shadow-lg w-full max-w-md mx-auto">
        {step === 2 && (
          <button
            type="button"
            onClick={() => setStep(1)}
            className="flex items-center gap-1.5 text-sm text-on-surface-variant hover:text-on-surface mb-6 transition-colors duration-200 cursor-pointer focus:outline-none"
          >
            <ArrowLeft size={16} />
            <span>Quay lại nhập thông tin</span>
          </button>
        )}

        <div className="mb-8 text-center">
          <h2 className="text-2xl font-bold text-on-surface">
            {step === 1 ? 'Đăng ký tài khoản' : 'Xác thực tài khoản'}
          </h2>
          <p className="mt-2 text-sm text-on-surface-variant">
            {step === 1
              ? 'Tạo tài khoản mới để trải nghiệm dịch vụ của DriveHub'
              : 'Vui lòng điền mã OTP đã được gửi đến email của bạn'}
          </p>
        </div>

        <Form onSubmit={handleSubmit(onSubmit)} loading={isSubmitting}>
          {step === 1 ? (
            <>
              <Input
                id="register-email"
                label="Email"
                type="email"
                placeholder="example@email.com"
                error={errors.email?.message}
                leftElement={<Mail size={16} />}
                required
                {...register('email')}
              />

              <Input
                id="register-phone"
                label="Số điện thoại"
                type="tel"
                placeholder="0xxxxxxxxx"
                error={errors.phone?.message}
                leftElement={<Phone size={16} />}
                required
                {...register('phone')}
              />

              <div className="flex flex-col gap-1">
                <Input
                  id="register-password"
                  label="Mật khẩu"
                  type="password"
                  placeholder="Nhập mật khẩu"
                  className={errors.password ? 'border-error-500 focus:border-error-500 focus:ring-error-500/20' : ''}
                  leftElement={<Lock size={16} />}
                  required
                  {...register('password')}
                />
                
                <div className="flex flex-col gap-1 mt-1 pl-2">
                  <div className={`flex items-center gap-1.5 text-xs font-medium transition-colors duration-200 ${checks.length ? 'text-success-500' : 'text-error-500'}`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${checks.length ? 'bg-success-500' : 'bg-error-500'}`} />
                    Mật khẩu phải từ 8 ký tự
                  </div>
                  <div className={`flex items-center gap-1.5 text-xs font-medium transition-colors duration-200 ${checks.uppercase ? 'text-success-500' : 'text-error-500'}`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${checks.uppercase ? 'bg-success-500' : 'bg-error-500'}`} />
                    Mật khẩu gồm ít nhất 1 chữ hoa
                  </div>
                  <div className={`flex items-center gap-1.5 text-xs font-medium transition-colors duration-200 ${checks.lowercase ? 'text-success-500' : 'text-error-500'}`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${checks.lowercase ? 'bg-success-500' : 'bg-error-500'}`} />
                    Mật khẩu gồm ít nhất 1 chữ thường
                  </div>
                  <div className={`flex items-center gap-1.5 text-xs font-medium transition-colors duration-200 ${checks.number ? 'text-success-500' : 'text-error-500'}`}>
                    <span className={`w-1.5 h-1.5 rounded-full ${checks.number ? 'bg-success-500' : 'bg-error-500'}`} />
                    Mật khẩu gồm ít nhất 1 số
                  </div>
                </div>
              </div>

              <Input
                id="register-confirm-password"
                label="Xác nhận mật khẩu"
                type="password"
                placeholder="Xác nhận lại mật khẩu"
                error={errors.confirmPassword?.message}
                leftElement={<Lock size={16} />}
                required
                {...register('confirmPassword')}
              />

              {/* Terms & Conditions Checkbox */}
              <div className="flex flex-col gap-1.5 pt-1">
                <label className="flex items-start gap-3 cursor-pointer group">
                  <div className="relative flex-shrink-0 mt-0.5">
                    <input
                      type="checkbox"
                      id="agreedToTerms"
                      checked={agreedToTerms}
                      onChange={(e) => {
                        setValue('agreedToTerms', e.target.checked, { shouldValidate: true });
                      }}
                      className="sr-only peer"
                    />
                    <div
                      className={`w-5 h-5 rounded border-2 flex items-center justify-center transition-all duration-150 ${
                        agreedToTerms
                          ? 'bg-primary border-primary'
                          : 'border-outline-variant bg-surface group-hover:border-primary/50'
                      }`}
                    >
                      {agreedToTerms && (
                        <svg className="w-3 h-3 text-white" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={3}>
                          <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
                        </svg>
                      )}
                    </div>
                  </div>
                  <span className="text-sm text-on-surface-variant leading-snug pt-0.5 select-none">
                    Tôi đã đọc và đồng ý với{' '}
                    <button
                      type="button"
                      onClick={() => setIsRulesModalOpen(true)}
                      className="font-semibold text-primary underline underline-offset-2 hover:text-primary/80 transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-primary rounded"
                    >
                      quy tắc &amp; điều khoản
                    </button>{' '}
                    của DriveHub
                  </span>
                </label>
                {errors.agreedToTerms && (
                  <p className="text-xs text-error-500 pl-8">{errors.agreedToTerms.message}</p>
                )}
              </div>

              <div className="pt-4">
                <Button
                  type="button"
                  fullWidth
                  size="lg"
                  onClick={handleNextStep}
                  loading={isSendingOtp}
                >
                  Đăng ký tài khoản
                </Button>
              </div>
            </>
          ) : (
            <>
              <div className="rounded-xl bg-surface-variant p-4 mb-4 text-sm border border-outline-variant">
                <span className="text-on-surface-variant">Mã OTP đã được gửi đến email: </span>
                <strong className="text-on-surface block mt-1 break-all">{emailValue}</strong>
              </div>

              <Input
                id="register-otp"
                label="Mã xác thực OTP"
                type="text"
                placeholder="Nhập mã OTP gồm 6 chữ số"
                error={errors.otpCode?.message}
                leftElement={<ShieldCheck size={16} />}
                required
                rightElement={
                  <button
                    type="button"
                    onClick={() => handleSendOtp(false)}
                    disabled={cooldown > 0 || isSendingOtp}
                    className="text-sm font-semibold text-primary hover:text-primary-variant disabled:text-on-surface-variant disabled:cursor-not-allowed cursor-pointer focus:outline-none"
                  >
                    {cooldown > 0 ? `${cooldown}s` : 'Gửi lại mã'}
                  </button>
                }
                {...register('otpCode')}
              />

              <div className="pt-4">
                <Button
                  type="submit"
                  fullWidth
                  size="lg"
                  loading={isSubmitting}
                >
                  Xác nhận &amp; Đăng ký
                </Button>
              </div>
            </>
          )}
        </Form>

        <p className="text-center text-sm text-on-surface-variant mt-6">
          Bạn đã có tài khoản?{' '}
          <Link
            to={ROUTES.LOGIN}
            className="font-medium text-primary hover:underline"
          >
            Đăng nhập
          </Link>
        </p>
      </div>

      {/* Rules Modal — rendered outside card to avoid z-index issues */}
      <RulesModal
        open={isRulesModalOpen}
        onClose={() => setIsRulesModalOpen(false)}
        onAgree={() => setValue('agreedToTerms', true, { shouldValidate: true })}
      />
    </>
  );
}
