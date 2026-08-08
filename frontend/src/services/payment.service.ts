// c:/Code/DoAn/frontend/src/services/payment.service.ts
import httpClient from '@/lib/httpClient';
import type { ApiResponse, OfflineTransactionResponse, PageResponse, TransactionResponse, TransactionQueryParams } from '@/types';

export interface OfflinePaymentQueryParams {
  page?: number;
  size?: number;
  sortBy?: string;
  direction?: 'asc' | 'desc';
}

export const paymentService = {
  /** Lấy danh sách tất cả các giao dịch */
  async getAllTransactions(params?: TransactionQueryParams): Promise<PageResponse<TransactionResponse>> {
    const res = await httpClient.get<ApiResponse<PageResponse<TransactionResponse>>>('/payments/transactions', { params });
    return res.data.result;
  },

  /** Lấy danh sách giao dịch offline đang chờ duyệt */
  async getPendingOfflinePayments(params?: OfflinePaymentQueryParams): Promise<PageResponse<OfflineTransactionResponse>> {
    const res = await httpClient.get<ApiResponse<PageResponse<OfflineTransactionResponse>>>('/payments/offline/pending', { params });
    return res.data.result;
  },

  /** Duyệt giao dịch offline */
  async approveOfflinePayment(transactionId: number | string): Promise<void> {
    await httpClient.post<ApiResponse<void>>(`/payments/offline/${transactionId}/approve`);
  },

  /** Từ chối giao dịch offline với lý do */
  async rejectOfflinePayment(transactionId: number | string, reason: string): Promise<void> {
    await httpClient.post<ApiResponse<void>>(`/payments/offline/${transactionId}/reject`, { reason });
  },

  /** Tạo link thanh toán online */
  async createPaymentLink(data: {
    registrationFeePlanId: number;
    amount?: number;
    description?: string;
  }): Promise<{
    transactionId: number;
    orderCode: string;
    amount: number;
    checkoutUrl: string;
    status: string;
  }> {
    const res = await httpClient.post<ApiResponse<{
      transactionId: number;
      orderCode: string;
      amount: number;
      checkoutUrl: string;
      status: string;
    }>>('/payments/create', data);
    return res.data.result;
  },

  /** Kiểm tra trạng thái thanh toán */
  async getPaymentStatus(orderCode: string): Promise<{
    transactionId: number;
    orderCode: string;
    amount: number;
    checkoutUrl: string;
    status: string;
  }> {
    const res = await httpClient.get<ApiResponse<{
      transactionId: number;
      orderCode: string;
      amount: number;
      checkoutUrl: string;
      status: string;
    }>>(`/payments/status/${orderCode}`);
    return res.data.result;
  },

  /** Hủy giao dịch thanh toán trực tuyến */
  async cancelPayment(orderCode: string): Promise<void> {
    await httpClient.post<ApiResponse<void>>(`/payments/cancel/${orderCode}`);
  },
};

