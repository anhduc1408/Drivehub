// frontend/src/hooks/useVehicleTypeRequest.ts
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { vehicleTypeRequestService, instructorSalaryService, saleSalaryService } from '@/services/vehicleTypeRequest.service';
import type { VehicleTypeRequestSubmit, VehicleTypeRequestStatus } from '@/types/vehicleTypeRequest';
import { useToast } from './useToast';

// ─── Instructor Hooks ──────────────────────────────────────────────────────────

/** Lấy trạng thái yêu cầu mới nhất của 1 buổi dạy cụ thể */
export function useVehicleTypeRequestByBooking(bookingId: number | null) {
  return useQuery({
    queryKey: ['vehicleTypeRequest', 'booking', bookingId],
    queryFn: () => vehicleTypeRequestService.getLatestByBookingId(bookingId!),
    enabled: bookingId !== null,
    retry: false,
  });
}

/** Giảng viên xem lịch sử yêu cầu của mình */
export function useMyVehicleTypeRequests(page = 0, size = 10) {
  return useQuery({
    queryKey: ['myVehicleTypeRequests', page, size],
    queryFn: () => vehicleTypeRequestService.getMyRequests(page, size),
  });
}

/** Gửi yêu cầu xác nhận loại xe */
export function useSubmitVehicleTypeRequest() {
  const queryClient = useQueryClient();
  const { success, error } = useToast();

  return useMutation({
    mutationFn: (data: VehicleTypeRequestSubmit) =>
      vehicleTypeRequestService.submit(data),
    onSuccess: (_, variables) => {
      queryClient.invalidateQueries({
        queryKey: ['vehicleTypeRequest', 'booking', variables.bookingId],
      });
      success('Thành công', 'Đã gửi yêu cầu xác nhận loại xe tới Owner.');
    },
    onError: (err: any) => {
      const message = err?.response?.data?.message || 'Có lỗi xảy ra khi gửi yêu cầu.';
      error('Thất bại', message);
    },
  });
}

// ─── Owner Hooks ───────────────────────────────────────────────────────────────

/** Owner xem tất cả yêu cầu (lọc theo status) */
export function useAllVehicleTypeRequests(
  status?: VehicleTypeRequestStatus,
  page = 0,
  size = 10
) {
  return useQuery({
    queryKey: ['allVehicleTypeRequests', status, page, size],
    queryFn: () => vehicleTypeRequestService.getAll(status, page, size),
  });
}

/** Owner phê duyệt */
export function useApproveVehicleTypeRequest() {
  const queryClient = useQueryClient();
  const { success, error } = useToast();

  return useMutation({
    mutationFn: (id: number) => vehicleTypeRequestService.approve(id),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['allVehicleTypeRequests'] });
      success('Thành công', 'Đã phê duyệt yêu cầu xác nhận loại xe.');
    },
    onError: (err: any) => {
      const message = err?.response?.data?.message || 'Có lỗi xảy ra khi phê duyệt.';
      error('Thất bại', message);
    },
  });
}

/** Owner từ chối */
export function useRejectVehicleTypeRequest() {
  const queryClient = useQueryClient();
  const { success, error } = useToast();

  return useMutation({
    mutationFn: ({ id, rejectReason }: { id: number; rejectReason: string }) =>
      vehicleTypeRequestService.reject(id, rejectReason),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['allVehicleTypeRequests'] });
      success('Thành công', 'Đã từ chối yêu cầu xác nhận loại xe.');
    },
    onError: (err: any) => {
      const message = err?.response?.data?.message || 'Có lỗi xảy ra khi từ chối.';
      error('Thất bại', message);
    },
  });
}

// ─── Salary Hooks ──────────────────────────────────────────────────────────────

/** Lấy chi tiết lương INSTRUCTOR theo tháng/năm */
export function useInstructorSalaryDetail(month: number, year: number, enabled = true) {
  return useQuery({
    queryKey: ['instructorSalaryDetail', month, year],
    queryFn: () => instructorSalaryService.getSalaryDetail(month, year),
    enabled,
  });
}

/** Lấy chi tiết lương SALE theo tháng/năm */
export function useSaleSalaryDetail(month: number, year: number, enabled = true) {
  return useQuery({
    queryKey: ['saleSalaryDetail', month, year],
    queryFn: () => saleSalaryService.getSalaryDetail(month, year),
    enabled,
  });
}

/** @deprecated dùng useInstructorSalaryDetail hoặc useSaleSalaryDetail */
export function useSalaryDetail(month: number, year: number, enabled = true) {
  return useInstructorSalaryDetail(month, year, enabled);
}

/** Xuất Excel lương INSTRUCTOR */
export function useExportInstructorSalaryExcel() {
  const { success, error } = useToast();
  return useMutation({
    mutationFn: ({ month, year }: { month: number; year: number }) =>
      instructorSalaryService.exportSalaryExcel(month, year),
    onSuccess: (blob, { month, year }) => {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `bang_luong_thang_${month}_${year}.xlsx`;
      a.click();
      URL.revokeObjectURL(url);
      success('Xuất Excel thành công', `Đã tải file bảng lương tháng ${month}/${year}.`);
    },
    onError: (err: any) => {
      const message = err?.response?.data?.message || 'Có lỗi khi xuất file Excel.';
      error('Xuất thất bại', message);
    },
  });
}

/** Xuất Excel lương SALE */
export function useExportSaleSalaryExcel() {
  const { success, error } = useToast();
  return useMutation({
    mutationFn: ({ month, year }: { month: number; year: number }) =>
      saleSalaryService.exportSalaryExcel(month, year),
    onSuccess: (blob, { month, year }) => {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `bang_luong_thang_${month}_${year}.xlsx`;
      a.click();
      URL.revokeObjectURL(url);
      success('Xuất Excel thành công', `Đã tải file bảng lương tháng ${month}/${year}.`);
    },
    onError: (err: any) => {
      const message = err?.response?.data?.message || 'Có lỗi khi xuất file Excel.';
      error('Xuất thất bại', message);
    },
  });
}

/** @deprecated dùng useExportInstructorSalaryExcel */
export function useExportSalaryExcel() {
  return useExportInstructorSalaryExcel();
}
