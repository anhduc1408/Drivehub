// c:\Code\DoAn\frontend\src\pages\learner\PaymentResult.tsx
import { useEffect, useState } from 'react';
import { useSearchParams, useNavigate, useLocation } from 'react-router-dom';
import { paymentService } from '@/services/payment.service';
import { Button } from '@/components/ui';
import { FaCheck, FaTimes, FaSpinner } from 'react-icons/fa';
import { useToastStore } from '@/store';

const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(amount);
};

export default function PaymentResult({ type }: { type: 'success' | 'cancel' }) {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { success: toastSuccess, error: toastError } = useToastStore();
  const [loading, setLoading] = useState(true);
  const [status, setStatus] = useState<'SUCCESS' | 'FAILED' | 'PENDING'>('PENDING');
  const [paymentInfo, setPaymentInfo] = useState<any>(null);

  const orderCode = searchParams.get('orderCode');
  const cancel = searchParams.get('cancel');

  useEffect(() => {
    if (!orderCode) {
      // [HACK] Không có orderCode = bỏ qua thanh toán, hiển thị thành công
      setLoading(false);
      if (type === 'success') {
        setStatus('SUCCESS');
      } else {
        setStatus('FAILED');
      }
      return;
    }

    if (type === 'cancel' || cancel === 'true') {
      const cancelTx = async () => {
        try {
          await paymentService.cancelPayment(orderCode);
        } catch (err) {
          console.error('Lỗi khi hủy giao dịch:', err);
        } finally {
          setStatus('FAILED');
          setLoading(false);
        }
      };
      cancelTx();
      return;
    }


    // Call backend to check and verify the transaction status
    const verifyPayment = async () => {
      try {
        const res = await paymentService.getPaymentStatus(orderCode);
        setPaymentInfo(res);
        if (res.status === 'SUCCESS' || res.status === 'COMPLETED') {
          setStatus('SUCCESS');
          toastSuccess('Thành công', 'Thanh toán học phí thành công!');
        } else if (res.status === 'FAILED') {
          setStatus('FAILED');
          toastError('Thất bại', 'Giao dịch thanh toán thất bại!');
        } else {
          setStatus('PENDING');
        }
      } catch (err: any) {
        console.error('Lỗi khi xác minh giao dịch:', err);
        setStatus('FAILED');
        const msg = err.response?.data?.message || 'Không thể xác minh trạng thái giao dịch với hệ thống!';
        toastError('Lỗi thanh toán', msg);
      } finally {
        setLoading(false);
      }
    };

    verifyPayment();
  }, [orderCode, cancel, type]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6">
        <div className="bg-surface p-10 rounded-3xl shadow-xl max-w-md w-full flex flex-col items-center border border-slate-100">
          <div className="relative mb-6">
            <FaSpinner className="text-primary text-5xl animate-spin" />
            <div className="absolute inset-0 flex items-center justify-center">
              <div className="w-2 h-2 bg-primary rounded-full"></div>
            </div>
          </div>
          <h2 className="text-xl font-bold text-on-surface mb-2">Đang xác thực giao dịch</h2>
          <p className="text-on-surface-variant text-sm text-center">
            Vui lòng không đóng trình duyệt hoặc tải lại trang trong khi hệ thống xác nhận thanh toán.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6">
      <div className="bg-surface rounded-3xl shadow-xl max-w-lg w-full overflow-hidden border border-slate-100 transition-all duration-300 transform hover:scale-[1.01]">
        {/* Color stripe at the top */}
        <div className={`h-3 w-full ${status === 'SUCCESS' ? 'bg-emerald-500' : 'bg-rose-500'}`} />

        <div className="p-8 md:p-10 flex flex-col items-center">
          {/* Header Icon */}
          {status === 'SUCCESS' ? (
            <div className="w-24 h-24 rounded-full bg-emerald-50 border border-emerald-100 flex items-center justify-center mb-6 shadow-inner text-emerald-500 animate-bounce">
              <FaCheck className="text-4xl" />
            </div>
          ) : (
            <div className="w-24 h-24 rounded-full bg-rose-50 border border-rose-100 flex items-center justify-center mb-6 shadow-inner text-rose-500">
              <FaTimes className="text-4xl" />
            </div>
          )}

          {/* Heading */}
          <h1 className="text-2xl md:text-3xl font-extrabold text-on-surface mb-2 text-center tracking-tight">
            {status === 'SUCCESS' ? 'Thanh toán thành công!' : 'Giao dịch không thành công'}
          </h1>
          <p className="text-on-surface-variant text-sm mb-8 text-center max-w-xs leading-relaxed">
            {status === 'SUCCESS'
              ? 'Hệ thống đã nhận được tiền và tự động khấu trừ công nợ học phí cho bạn.'
              : 'Giao dịch của bạn đã bị hủy hoặc gặp lỗi trong quá trình xử lý.'}
          </p>

          {/* Transaction Info Box */}
          {orderCode && (
            <div className="w-full bg-background/80 rounded-2xl p-6 border border-slate-100 space-y-4 mb-8">
              {paymentInfo?.amount && (
                <div className="flex justify-between items-center pb-3 border-b border-default/50">
                  <span className="text-sm text-on-surface-variant font-medium">Số tiền đã nộp</span>
                  <span className="font-extrabold text-on-surface text-lg">
                    {formatCurrency(paymentInfo.amount)}
                  </span>
                </div>
              )}
              <div className="flex justify-between items-center">
                <span className="text-sm text-on-surface-variant font-medium">Mã đơn hàng</span>
                <span className="font-mono text-sm font-bold bg-surface px-3 py-1 rounded-xl border border-default text-slate-700 shadow-md">
                  {orderCode}
                </span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-on-surface-variant font-medium">Phương thức</span>
                <span className="text-sm font-bold text-slate-700">PayOS (Online)</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-sm text-on-surface-variant font-medium">Trạng thái</span>
                <span
                  className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${
                    status === 'SUCCESS'
                      ? 'bg-emerald-100 text-emerald-700 border border-emerald-200'
                      : 'bg-rose-100 text-rose-700 border border-rose-200'
                  }`}
                >
                  {status === 'SUCCESS' ? 'Đã thanh toán' : 'Thất bại / Đã Hủy'}
                </span>
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="w-full flex flex-col sm:flex-row gap-3">
            <Button
              className="flex-1 h-12 text-sm font-bold shadow-lg shadow-primary/20"
              onClick={() => navigate('/learner/tuition')}
            >
              Quay lại trang học phí
            </Button>
            {status !== 'SUCCESS' && (
              <Button
                variant="outline"
                className="flex-1 h-12 text-sm font-bold text-slate-700 hover:bg-background"
                onClick={() => navigate('/learner/tuition')}
              >
                Thử lại
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
