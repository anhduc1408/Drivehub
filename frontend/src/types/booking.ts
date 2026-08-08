export interface BookingRequest {
  instructorId: number;
  bookingDate: string; // ISO 8601 YYYY-MM-DD
  timeSlot: number;
}

export interface BookingResponse {
  bookingId: number;
  learnerId: number;
  instructorId: number;
  instructorName: string;
  bookingDate: string;
  timeSlot: number;
  status: string;
}

export interface SlotResponse {
  date: string;
  timeSlot: number;
  status: 'AVAILABLE' | 'BOOKED_BY_ME' | 'BUSY' | 'HOLIDAY';
  bookingId?: number;
  lateMinutes?: number;
  lateReason?: string;
  morningShift?: string;
  afternoonShift?: string;
}

export interface CancelBookingRequest {
  reason?: string;
}

export interface CancelBookingResponse {
  cancelRequestId: number;
  bookingId: number;
  status: string;
  message: string;
}

export interface InstructorSlotResponse {
  date: string;
  timeSlot: number;
  status: 'AVAILABLE' | 'BUSY' | 'BOOKED' | 'HOLIDAY';
  bookingId?: number;
  learnerId?: number;
  learnerName?: string;
  learnerPhone?: string;
  bookingStatus?: string;
  attendanceStatus?: string;
  lateMinutes?: number;
  lateReason?: string;
  morningShift?: string;
  afternoonShift?: string;
}
