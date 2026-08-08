import { useState, useEffect } from 'react';

declare global {
  interface Window {
    google?: any;
  }
}
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Eye, EyeOff, Lock, Mail } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Form } from '@/components/ui/Form';
import { useAuthStore } from '@/store';
import { useToast } from '@/hooks';
import { authService, userService } from '@/services';
import { ROUTES, ACCESS_TOKEN_KEY, REFRESH_TOKEN_KEY } from '@/constants';
import { getErrorMessage } from '@/lib/utils';
import { globalEmailField, globalPasswordField } from '@/lib/validation';

// ============================================================
// LOGIN PAGE
// ============================================================

const loginSchema = z.object({
  email: globalEmailField,
  password: z.string().min(1, 'Vui lòng nhập mật khẩu'),
});

type LoginForm = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const navigate = useNavigate();
  const { setAuth } = useAuthStore();
  const { success, error: toastError } = useToast();
  const [showPass, setShowPass] = useState(false);

  useEffect(() => {
    const scriptId = 'google-gsi-client-script';
    let script = document.getElementById(scriptId) as HTMLScriptElement | null;
    
    const initializeGoogle = () => {
      if (!window.google) return;
      
      const clientId = import.meta.env.VITE_GOOGLE_CLIENT_ID;
      if (!clientId) {
        console.error('Google client ID is missing in environment variables');
        return;
      }
      
      window.google.accounts.id.initialize({
        client_id: clientId,
        callback: async (response: any) => {
          const idToken = response.credential;
          try {
            const authRes = await authService.loginWithGoogle({ idToken });
            
            localStorage.setItem(ACCESS_TOKEN_KEY, authRes.accessToken);
            if (authRes.refreshToken) {
              localStorage.setItem(REFRESH_TOKEN_KEY, authRes.refreshToken);
            }

            const me = await userService.getMe();
            setAuth(me, authRes.accessToken, authRes.refreshToken);
            success('Đăng nhập thành công', `Chào mừng, ${me.fullName || me.email}!`);
            navigate(ROUTES.DASHBOARD, { replace: true });
          } catch (err: any) {
            localStorage.removeItem(ACCESS_TOKEN_KEY);
            localStorage.removeItem(REFRESH_TOKEN_KEY);
            
            const responseCode = err?.response?.data?.code;
            if (responseCode === 1042) {
              let prefilledEmail = '';
              try {
                const base64Url = idToken.split('.')[1];
                const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
                const jsonPayload = decodeURIComponent(
                  atob(base64)
                    .split('')
                    .map((c) => '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2))
                    .join('')
                );
                prefilledEmail = JSON.parse(jsonPayload).email || '';
              } catch (e) {
                console.error('Failed to parse Google ID token payload', e);
              }
              
              success(
                'Tài khoản chưa tồn tại',
                'Bạn chưa có tài khoản trong hệ thống. Hệ thống sẽ tự động đưa bạn sang trang đăng ký!'
              );
              
              setTimeout(() => {
                navigate(`${ROUTES.REGISTER}${prefilledEmail ? `?email=${encodeURIComponent(prefilledEmail)}` : ''}`);
              }, 2000);
            } else {
              toastError('Đăng nhập Google thất bại', getErrorMessage(err));
            }
          }
        },
      });

      const btnDiv = document.getElementById('google-login-btn');
      if (btnDiv) {
        window.google.accounts.id.renderButton(btnDiv, {
          type: 'standard',
          theme: 'outline',
          size: 'large',
          text: 'signin_with',
          shape: 'rectangular',
          logo_alignment: 'left',
          width: btnDiv.clientWidth || 320,
        });
      }
    };

    if (!script) {
      script = document.createElement('script');
      script.id = scriptId;
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.defer = true;
      script.onload = initializeGoogle;
      document.body.appendChild(script);
    } else {
      initializeGoogle();
    }
  }, [navigate, setAuth, success, toastError]);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginForm>({ resolver: zodResolver(loginSchema) });

  async function onSubmit(data: LoginForm) {
    try {
      const authRes = await authService.login(data);
      
      // Store tokens first, so that the getMe API request has the Authorization header
      localStorage.setItem(ACCESS_TOKEN_KEY, authRes.accessToken);
      if (authRes.refreshToken) {
        localStorage.setItem(REFRESH_TOKEN_KEY, authRes.refreshToken);
      }

      const me = await userService.getMe();
      setAuth(me, authRes.accessToken, authRes.refreshToken);
      success('Đăng nhập thành công', `Chào mừng, ${me.fullName || me.email}!`);
      navigate(ROUTES.DASHBOARD, { replace: true });
    } catch (err: any) {
      localStorage.removeItem(ACCESS_TOKEN_KEY);
      localStorage.removeItem(REFRESH_TOKEN_KEY);
      const responseCode = err?.response?.data?.code;
      if (responseCode === 1005 || responseCode === 1006) {
        toastError('Đăng nhập thất bại', 'Tài khoản hoặc mật khẩu chưa chính xác');
      } else {
        toastError('Đăng nhập thất bại', getErrorMessage(err));
      }
    }
  }

  return (
    <div className="rounded-2xl bg-surface p-8 shadow-lg w-full">
      <div className="mb-8 text-center">
        <h2 className="text-2xl font-bold text-on-surface">Đăng nhập</h2>
        <p className="mt-2 text-sm text-on-surface-variant">
          Chào mừng bạn quay lại với hệ thống
        </p>
      </div>

      <Form onSubmit={handleSubmit(onSubmit)} loading={isSubmitting}>
        <Input
          id="login-email"
          label="Email"
          type="email"
          placeholder="example@email.com"
          error={errors.email?.message}
          leftElement={<Mail size={16} />}
          required
          {...register('email')}
        />

        <Input
          id="login-password"
          label="Mật khẩu"
          type={showPass ? 'text' : 'password'}
          placeholder="Nhập mật khẩu"
          error={errors.password?.message}
          leftElement={<Lock size={16} />}
          rightElement={
            <button
              type="button"
              onClick={() => setShowPass((s) => !s)}
              className="text-on-surface-variant hover:text-on-surface focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 rounded"
              tabIndex={-1}
              aria-label={showPass ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
            >
              {showPass ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          }
          required
          {...register('password')}
        />

        <div className="flex justify-end pt-1">
          <Link
            to={ROUTES.FORGOT_PASSWORD}
            className="text-sm font-medium text-link hover:opacity-80 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-500 rounded"
          >
            Quên mật khẩu?
          </Link>
        </div>

        <div className="pt-4">
          <Button
            type="submit"
            fullWidth
            size="lg"
            loading={isSubmitting}
          >
            Đăng nhập
          </Button>
        </div>
      </Form>

      <div className="relative my-6">
        <div className="absolute inset-0 flex items-center">
          <div className="w-full border-t border-outline-variant"></div>
        </div>
        <div className="relative flex justify-center text-xs uppercase">
          <span className="bg-surface px-2 text-on-surface-variant font-medium">Hoặc đăng nhập bằng</span>
        </div>
      </div>

      <div className="flex flex-col gap-3">
        <div id="google-login-btn" className="w-full flex justify-center"></div>
        <p className="text-center text-sm text-on-surface-variant mt-4">
          Bạn chưa có tài khoản?{' '}
          <Link
            to={ROUTES.REGISTER}
            className="font-medium text-primary hover:underline"
          >
            Đăng ký ngay
          </Link>
        </p>
      </div>
    </div>
  );
}
