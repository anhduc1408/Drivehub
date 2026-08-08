// c:/Code/DoAn/frontend/src/types/transaction.ts

export interface TransactionResponse {
  transactionId: number;
  orderCode: string;
  amount: number;
  orderInfo: string;
  transferContent: string;
  status: 'PENDING' | 'SUCCESS' | 'FAILED' | 'PENDING_PAYMENT' | 'PAID' | 'PAID_LATE' | 'PAID_LATE_CONFLICT' | 'CANCELED';
  paymentMethod: 'PAYOS' | 'CASH';
  providerTransactionId: string | null;
  checkoutUrl: string | null;
  paidAt: string | null;
  learnerName: string | null;
  learnerEmail: string | null;
  learnerPhone: string | null;
  courseName: string | null;
  feePlanName: string | null;
  createdAt: string;
}

export interface TransactionQueryParams {
  page?: number;
  size?: number;
  search?: string;
  status?: 'PENDING' | 'SUCCESS' | 'FAILED' | 'PENDING_PAYMENT' | 'PAID' | 'PAID_LATE' | 'PAID_LATE_CONFLICT' | 'CANCELED' | '';
  paymentMethod?: 'PAYOS' | 'CASH' | '';
  sortBy?: string;
  direction?: 'asc' | 'desc';
  startDate?: string;
  endDate?: string;
}
