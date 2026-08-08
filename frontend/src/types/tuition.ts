export interface TuitionDetailResponse {
  registrationFeePlanId: number;
  paymentRound: string;
  description: string;
  paymentDate: string;
  amount: number;
  status: string;
  transactionCode: string | null;
  isOverdue: boolean;
  submission?: number;
}

export interface TuitionResponse {
  totalTuition: number;
  amountPaid: number;
  remainingDebt: number;
  nearestDueDate: string | null;
  isOverdue: boolean;
  isPaymentPending: boolean;
  details: TuitionDetailResponse[];
}
