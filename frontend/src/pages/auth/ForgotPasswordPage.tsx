import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Mail, ArrowLeft, CheckCircle2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Form } from '@/components/ui/Form';
import { useToast } from '@/hooks';
import { authService } from '@/services';
import { ROUTES } from '@/constants';
import { getErrorMessage } from '@/lib/utils';
import { globalEmailField } from '@/lib/validation';

// ============================================================
// FORGOT PASSWORD PAGE
// ============================================================

const schema = z.object({
  email: globalEmailField,
});

type FormData = z.infer<typeof schema>;

export default function ForgotPasswordPage() {
  const { success, error: toastError } = useToast();
  const [sent, setSent] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<FormData>({ resolver: zodResolver(schema) });

  async function onSubmit(data: FormData) {
    try {
      await authService.forgotPassword(data);
      setSent(true);
      success('Gửi thành công', 'Vui lòng kiểm tra hộp thư email của bạn');
    } catch (err) {
      toastError('Gửi thất bại', getErrorMessage(err));
    }
  }

  return (
    <div className="rounded-2xl bg-surface p-8 shadow-lg w-full">
      <div className="mb-6 text-center">
        <h1 className="text-2xl font-bold text-on-surface">Quên mật khẩu</h1>
        <p className="mt-2 text-sm text-on-surface-variant">
          Nhập email của bạn để nhận liên kết đặt lại mật khẩu
        </p>
      </div>

      {sent ? (
        <div className="flex flex-col items-center gap-4 py-4 text-center">
          <CheckCircle2 size={48} className="text-success-600" />
          <div>
            <p className="font-semibold text-on-surface">Đã gửi email!</p>
            <p className="mt-1 text-sm text-on-surface-variant">
              Kiểm tra hộp thư và làm theo hướng dẫn trong email
            </p>
          </div>
        </div>
      ) : (
        <Form onSubmit={handleSubmit(onSubmit)} loading={isSubmitting}>
          <Input
            id="forgot-email"
            label="Email"
            type="email"
            placeholder="example@email.com"
            error={errors.email?.message}
            leftElement={<Mail size={16} />}
            required
            {...register('email')}
          />
          <div className="pt-2">
            <Button type="submit" fullWidth loading={isSubmitting}>
              Gửi liên kết đặt lại
            </Button>
          </div>
        </Form>
      )}

      <div className="mt-6 flex justify-center">
        <Link
          to={ROUTES.LOGIN}
          className="flex items-center gap-1.5 text-sm font-medium text-on-surface-variant hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 rounded px-2 py-1"
        >
          <ArrowLeft size={16} />
          Quay lại đăng nhập
        </Link>
      </div>
    </div>
  );
}
