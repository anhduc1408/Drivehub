// frontend/src/types/vehicleTypeRequest.ts

export type VehicleType = 'CENTER_VEHICLE' | 'PRIVATE_VEHICLE';
export type VehicleTypeRequestStatus = 'PENDING' | 'APPROVED' | 'REJECTED';

export const VEHICLE_TYPE_LABELS: Record<VehicleType, string> = {
  CENTER_VEHICLE: 'Xe Trung tâm',
  PRIVATE_VEHICLE: 'Xe Cá nhân',
};

export interface VehicleTypeRequestResponse {
  vehicleTypeRequestId: number;
  bookingId: number;
  bookingDate: string;
  timeSlot: number;
  learnerName: string | null;
  learnerPhone: string | null;
  instructorId: number;
  instructorName: string | null;
  instructorEmail: string | null;
  requestedType: VehicleType;
  requestedTypeLabel: string;
  currentVehicleType: VehicleType;
  status: VehicleTypeRequestStatus;
  note: string | null;
  rejectReason: string | null;
  reviewedByName: string | null;
  reviewedAt: string | null;
  createdAt: string;
}

export interface VehicleTypeRequestSubmit {
  bookingId: number;
  requestedType: VehicleType;
  note?: string;
}

export interface VehicleTypeRequestQueryParams {
  status?: VehicleTypeRequestStatus;
  page?: number;
  size?: number;
}

// ─── Salary types ──────────────────────────────────────────────────────────────

export interface SalaryItemDto {
  courseName: string;
  itemType: 'TEACHING_CENTER' | 'TEACHING_PRIVATE' | 'DAT_BONUS' | 'COMMISSION';
  itemTypeLabel: string;
  vehicleType: VehicleType | null;
  quantity: number;
  unitRate: number;
  subtotal: number;
}

export interface SalaryDetailResponse {
  userName: string;
  userEmail: string;
  role: 'INSTRUCTOR' | 'SALE';
  month: number;
  year: number;
  vehicleType: VehicleType | null;
  vehicleTypeLabel: string | null;
  salaryItems: SalaryItemDto[];
  totalTeachingSalary: number;
  totalDatBonus: number;
  totalCommission: number;
  grandTotal: number;
  unconfirmedVehicleSlots: number;
}
