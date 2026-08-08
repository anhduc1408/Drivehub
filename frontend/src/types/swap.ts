// c:\Code\DoAn\frontend\src\types\swap.ts

export type SwapType = 'SLOT' | 'DAY' | 'WEEK';

export interface ScheduleSwapRequest {
  receiverId: number;
  swapType: SwapType;
  targetDate: string; // yyyy-MM-dd
  timeSlot?: number;
  note?: string;
}

export interface ScheduleSwapResponse {
  swapRequestId: number;
  senderId: number;
  senderName: string;
  receiverId: number;
  receiverName: string;
  swapType: SwapType;
  targetDate: string; // yyyy-MM-dd
  timeSlot?: number;
  note?: string;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  createdAt: string;
}
