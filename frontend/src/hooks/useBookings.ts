import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { bookingService } from "@/services/booking.service";
import { BookingRequest } from "@/types/booking";
import { useToast } from "@/hooks/useToast";
import { useAuthStore } from "@/store";

export interface LearnerBookingContext {
  courseId: number;
  courseName: string;
  courseCategory: string;
  serviceName: string;
  practiceQuota: number;
  usedSlots: number;
  presentCount: number;
  absentCount: number;
  instructorId: number | null;
  instructorName: string | null;
  instructorAvatarUrl: string | null;
  instructorPhone: string | null;
  instructorEmail: string | null;
}

/** Chỉ gọi API khi người dùng đang ở role LEARNER */
export const useGetLearnerBookingContext = () => {
  const { currentActiveRole } = useAuthStore();
  return useQuery<{ result: LearnerBookingContext; message: string }>({
    queryKey: ["bookings", "context"],
    queryFn: async () => {
      const response = await import("@/lib/httpClient").then((m) =>
        m.default.get("/bookings/context"),
      );
      return response.data;
    },
    enabled: currentActiveRole === "LEARNER",
    retry: false, // Không retry khi lỗi — tránh spam console
  });
};

export const useCreateBooking = () => {
  const queryClient = useQueryClient();
  const { success, error: toastError } = useToast();

  return useMutation({
    mutationFn: (data: BookingRequest) => bookingService.createBooking(data),
    onSuccess: (response) => {
      success(response.message || "Đăng ký thành công");
      queryClient.invalidateQueries({ queryKey: ["bookings"] });
    },
    onError: (error: any) => {
      toastError(error?.response?.data?.message || "Có lỗi xảy ra khi đăng ký");
    },
  });
};

export const useGetSlots = (
  startDate: string,
  endDate: string,
  instructorId: number,
) => {
  return useQuery({
    queryKey: ["bookings", "slots", startDate, endDate, instructorId],
    queryFn: () => bookingService.getSlots(startDate, endDate, instructorId),
    enabled: !!startDate && !!endDate && !!instructorId,
    refetchInterval: 30000, // Poll every 30s for soft realtime
  });
};

export const useCancelBooking = () => {
  const queryClient = useQueryClient();
  const { success, error: toastError } = useToast();

  return useMutation({
    mutationFn: ({
      bookingId,
      data,
    }: {
      bookingId: number;
      data: import("@/types/booking").CancelBookingRequest;
    }) => bookingService.cancelBooking(bookingId, data),
    onSuccess: (response) => {
      success(response.message || "Hủy lịch thành công");
      queryClient.invalidateQueries({ queryKey: ["bookings"] });
    },
    onError: (error: any) => {
      toastError(
        error?.response?.data?.message || "Có lỗi xảy ra khi hủy lịch",
      );
    },
  });
};

export const useGetInstructorSlots = (startDate: string, endDate: string) => {
  return useQuery({
    queryKey: ["bookings", "instructor", "slots", startDate, endDate],
    queryFn: () => bookingService.getInstructorSlots(startDate, endDate),
    enabled: !!startDate && !!endDate,
  });
};

export const useToggleInstructorBusy = () => {
  const queryClient = useQueryClient();
  const { success, error: toastError } = useToast();

  return useMutation({
    mutationFn: ({
      date,
      timeSlot,
      reason,
      evidenceUrl,
    }: {
      date: string;
      timeSlot: number;
      reason?: string;
      evidenceUrl?: string;
    }) =>
      bookingService.toggleInstructorBusy(date, timeSlot, reason, evidenceUrl),
    onSuccess: (response) => {
      success(
        response.message ||
          "Báo bận thành công. Email đã được gửi đến học viên và quản lý.",
      );
      queryClient.invalidateQueries({
        queryKey: ["bookings", "instructor", "slots"],
      });
    },
    onError: (error: any) => {
      toastError(
        error?.response?.data?.message ||
          "Có lỗi xảy ra khi cập nhật trạng thái",
      );
    },
  });
};

export const useToggleInstructorBusyBatch = () => {
  const queryClient = useQueryClient();
  const { success, error: toastError } = useToast();

  return useMutation({
    mutationFn: (data: {
      date: string;
      timeSlot?: number;
      scope: string;
      action: string;
    }) => bookingService.toggleInstructorBusyBatch(data),
    onSuccess: (response) => {
      success(response.message || "Cập nhật trạng thái lịch bận thành công");
      queryClient.invalidateQueries({
        queryKey: ["bookings", "instructor", "slots"],
      });
    },
    onError: (error: any) => {
      toastError(
        error?.response?.data?.message || "Có lỗi xảy ra khi cập nhật lịch bận",
      );
    },
  });
};

export const useConfirmAttendance = () => {
  const queryClient = useQueryClient();
  const { success, error: toastError } = useToast();

  return useMutation({
    mutationFn: ({
      bookingId,
      status,
    }: {
      bookingId: number;
      status?: string;
    }) => bookingService.confirmAttendance(bookingId, status),
    onSuccess: (response) => {
      success(response.message || "Điểm danh thành công");
      queryClient.invalidateQueries({
        queryKey: ["bookings", "instructor", "slots"],
      });
    },
    onError: (error: any) => {
      toastError(
        error?.response?.data?.message || "Có lỗi xảy ra khi điểm danh",
      );
    },
  });
};

export const useReportLateBooking = () => {
  const queryClient = useQueryClient();
  const { success, error: toastError } = useToast();

  return useMutation({
    mutationFn: ({
      bookingId,
      data,
    }: {
      bookingId: number;
      data: { lateMinutes: number; reason?: string };
    }) => bookingService.reportLate(bookingId, data),
    onSuccess: (response) => {
      success(response.message || "Báo muộn thành công");
      queryClient.invalidateQueries({ queryKey: ["bookings"] });
    },
    onError: (error: any) => {
      toastError(
        error?.response?.data?.message || "Có lỗi xảy ra khi báo muộn",
      );
    },
  });
};

export const useGetEmergencyLeaveHistory = () => {
  return useQuery({
    queryKey: ["emergency-leave-history"],
    queryFn: () => bookingService.getEmergencyLeaveHistory(),
    select: (data) => data.result ?? [],
    staleTime: 30 * 1000,
  });
};
