import httpClient from '@/lib/httpClient';
import { ApiResponse } from '@/types';
import { BookingRequest, BookingResponse, SlotResponse, InstructorSlotResponse } from '@/types/booking';

export const bookingService = {
  createBooking: async (data: BookingRequest): Promise<ApiResponse<BookingResponse>> => {
    const idempotencyKey = `${data.instructorId}_${data.bookingDate}_${data.timeSlot}`;
    const response = await httpClient.post<ApiResponse<BookingResponse>>('/bookings', data, {
      headers: {
        'Idempotency-Key': idempotencyKey,
      }
    });
    return response.data;
  },

  getSlots: async (startDate: string, endDate: string, instructorId: number): Promise<ApiResponse<SlotResponse[]>> => {
    const response = await httpClient.get<ApiResponse<SlotResponse[]>>('/bookings/slots', {
      params: { startDate, endDate, instructorId }
    });
    return response.data;
  },

  cancelBooking: async (bookingId: number, data: import('@/types/booking').CancelBookingRequest): Promise<ApiResponse<import('@/types/booking').CancelBookingResponse>> => {
    const response = await httpClient.post<ApiResponse<import('@/types/booking').CancelBookingResponse>>(`/bookings/${bookingId}/cancel`, data);
    return response.data;
  },

  getInstructorSlots: async (startDate: string, endDate: string): Promise<ApiResponse<InstructorSlotResponse[]>> => {
    const response = await httpClient.get<ApiResponse<InstructorSlotResponse[]>>('/bookings/instructor/slots', {
      params: { startDate, endDate }
    });
    return response.data;
  },

  toggleInstructorBusy: async (date: string, timeSlot: number, reason?: string, evidenceUrl?: string): Promise<ApiResponse<void>> => {
    const response = await httpClient.post<ApiResponse<void>>('/bookings/instructor/toggle-busy', {
      date,
      timeSlot,
      reason: reason || null,
      evidenceUrl: evidenceUrl || null,
    });
    return response.data;
  },

  toggleInstructorBusyBatch: async (data: { date: string; timeSlot?: number; scope: string; action: string }): Promise<ApiResponse<void>> => {
    const response = await httpClient.post<ApiResponse<void>>('/bookings/instructor/batch-busy', data);
    return response.data;
  },

  confirmAttendance: async (bookingId: number, status?: string): Promise<ApiResponse<void>> => {
    const response = await httpClient.post<ApiResponse<void>>(`/bookings/${bookingId}/attendance`, null, {
      params: { status }
    });
    return response.data;
  },

  reportLate: async (bookingId: number, data: { lateMinutes: number; reason?: string }): Promise<ApiResponse<void>> => {
    const response = await httpClient.post<ApiResponse<void>>(`/bookings/${bookingId}/report-late`, data);
    return response.data;
  },

  getEmergencyLeaveHistory: async (): Promise<ApiResponse<EmergencyLeaveRecord[]>> => {
    const response = await httpClient.get<ApiResponse<EmergencyLeaveRecord[]>>('/bookings/instructor/emergency-leave-history');
    return response.data;
  },
};

export interface EmergencyLeaveRecord {
  id: number;
  leaveDate: string;
  timeSlot: number;
  timeSlotLabel: string;
  reason: string;
  evidenceUrl?: string;
  affectedLearnerCount: number;
  affectedLearnerName?: string;
  createdAt: string;
}
