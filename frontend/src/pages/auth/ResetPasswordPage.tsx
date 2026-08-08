import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Lock, ArrowLeft, CheckCircle2, AlertTriangle } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Form } from '@/components/ui/Form';
import { useToast } from '@/hooks';
import { authService } from '@/services';
import { ROUTES } from '@/constants';
import { getErrorMessage } from '@/lib/utils';
import { globalPasswordField } from '@/lib/validation';

const resetSchema = z
  .object({
    newPassword: globalPasswordField,
    confirmPassword: z.string().min(1, 'Vui lòng xác nhận mật khẩu mới'),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Mật khẩu xác nhận không trùng khớp',
    path: ['confirmPassword'],
  });

type ResetFormData = z.infer<typeof resetSchema>;

export default function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get('token') || '';
  const navigate = useNavigate();
  const { success, error: toastError } = useToast();
  
  const [successState, setSuccessState] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<ResetFormData>({
    resolver: zodResolver(resetSchema),
    defaultValues: {
      newPassword: '',
      confirmPassword: '',
    },
  });

  async function onSubmit(data: ResetFormData) {
    if (!token) {
      toastError('Lỗi', 'Yêu cầu đặt lại mật khẩu không hợp lệ (thiếu token)');
      return;
    }
    try {
      await authService.resetPassword({
        token,
        newPassword: data.newPassword,
        confirmPassword: data.confirmPassword,
      });
      setSuccessState(true);
      success('Đặt lại mật khẩu thành công', 'Bạn có thể đăng nhập bằng mật khẩu mới ngay bây giờ.');
      setTimeout(() => {
        navigate(ROUTES.LOGIN);
      }, 3000);
    } catch (err) {
      toastError('Đặt lại mật khẩu thất bại', getErrorMessage(err));
    }
  }

  if (!token) {
    return (
      <div className="rounded-2xl bg-surface p-8 shadow-lg w-full text-center">
        <div className="flex flex-col items-center gap-4 py-4">
          <AlertTriangle size={48} className="text-error-500" />
          <div>
            <h1 className="text-xl font-bold text-on-surface">Liên kết không hợp lệ</h1>
            <p className="mt-2 text-sm text-on-surface-variant">
              Đường dẫn đặt lại mật khẩu của bạn thiếu mã token xác thực hoặc đã hết hạn. Vui lòng yêu cầu lại liên kết mới.
            </p>
          </div>
        </div>
        <div className="mt-6 flex justify-center">
          <Link
            to={ROUTES.FORGOT_PASSWORD}
            className="flex items-center gap-1.5 text-sm font-medium text-primary hover:underline px-2 py-1"
          >
            Yêu cầu liên kết mới
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-2xl bg-surface p-8 shadow-lg w-full">
      <div className="mb-6 text-center">
        <h1 className="text-2xl font-bold text-on-surface">Đặt lại mật khẩu</h1>
        <p className="mt-2 text-sm text-on-surface-variant">
          Vui lòng nhập mật khẩu mới cho tài khoản của bạn
        </p>
      </div>

      {successState ? (
        <div className="flex flex-col items-center gap-4 py-4 text-center">
          <CheckCircle2 size={48} className="text-success-600" />
          <div>
            <p className="font-semibold text-on-surface">Đặt lại thành công!</p>
            <p className="mt-1 text-sm text-on-surface-variant">
              Hệ thống sẽ tự động chuyển hướng về trang đăng nhập sau vài giây...
            </p>
          </div>
          <div className="pt-2">
            <Button onClick={() => navigate(ROUTES.LOGIN)}>Đăng nhập ngay</Button>
          </div>
        </div>
      ) : (
        <Form onSubmit={handleSubmit(onSubmit)} loading={isSubmitting}>
          <Input
            id="reset-new-password"
            label="Mật khẩu mới"
            type="password"
            placeholder="Nhập mật khẩu mới"
            error={errors.newPassword?.message}
            leftElement={<Lock size={16} />}
            required
            {...register('newPassword')}
          />

          <Input
            id="reset-confirm-password"
            label="Xác nhận mật khẩu mới"
            type="password"
            placeholder="Nhập lại mật khẩu mới"
            error={errors.confirmPassword?.message}
            leftElement={<Lock size={16} />}
            required
            {...register('confirmPassword')}
          />

          <div className="pt-4">
            <Button type="submit" fullWidth loading={isSubmitting}>
              Cập nhật mật khẩu
            </Button>
          </div>
        </Form>
      )}

      {!successState && (
        <div className="mt-6 flex justify-center">
          <Link
            to={ROUTES.LOGIN}
            className="flex items-center gap-1.5 text-sm font-medium text-on-surface-variant hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 rounded px-2 py-1"
          >
            <ArrowLeft size={16} />
            Quay lại đăng nhập
          </Link>
        </div>
      )}
    </div>
  );
}
