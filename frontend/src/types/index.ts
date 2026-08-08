// ============================================================
// ROLES - DriveHub Role System
// ============================================================

export type UserRole =
  | 'OWNER'
  | 'MANAGER'
  | 'SALE'
  | 'INSTRUCTOR'
  | 'LEARNER'
  | 'USER'
  | 'GUEST';

export type Gender = 'MALE' | 'FEMALE' | 'OTHER';

export type UserStatus = 'ACTIVE' | 'INACTIVE';

// ============================================================
// USER TYPES
// ============================================================

export interface User {
  id: number;
  userId: number;
  fullName: string | null;
  phone: string;
  email: string;
  address: string | null;
  latitude: number | null;
  longitude: number | null;
  dob: string | null;
  avatarUrl: string | null;
  gender: Gender | null;
  status: UserStatus;
  roles: Role[];
  createdAt: string;
  updatedAt: string;
}

export interface Role {
  name: UserRole;
  description: string;
  permissions: Permission[];
}

export interface Permission {
  name: string;
  description: string;
}

// ============================================================
// AUTH TYPES
// ============================================================

export interface AuthState {
  isAuthenticated: boolean;
  user: User | null;
  accessToken: string | null;
  roles: UserRole[];
  currentActiveRole: UserRole | null;
}

export interface LoginRequest {
  email: string;
  password: string;
}

export interface LoginResponse {
  accessToken: string;
  refreshToken: string;
  authenticated: boolean;
  roles: string[];
}

export interface RegisterRequest {
  fullName: string;
  email: string;
  phone: string;
  password: string;
}

export interface ForgotPasswordRequest {
  email: string;
}

export interface ResetPasswordRequest {
  token: string;
  newPassword: string;
  confirmPassword: string;
}

export interface GoogleLoginRequest {
  idToken: string;
}

export interface UserRegisterRequest {
  email: string;
  phone: string;
  password: string;
  confirmPassword: string;
  otpCode: string;
}

// ============================================================
// API RESPONSE TYPES
// ============================================================

export interface ApiResponse<T = unknown> {
  code: number;
  message: string;
  result: T;
}

export interface PaginatedResponse<T> {
  data: T[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
  first: boolean;
  last: boolean;
}

// ============================================================
// PAGINATION TYPES
// ============================================================

export interface PaginationParams {
  page?: number;
  size?: number;
  sort?: string;
  direction?: 'ASC' | 'DESC';
}

// ============================================================
// COMMON UI TYPES
// ============================================================

export type Size = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

export type Variant =
  | 'primary'
  | 'secondary'
  | 'success'
  | 'warning'
  | 'error'
  | 'info'
  | 'ghost'
  | 'outline';

export type Status = 'active' | 'inactive' | 'pending' | 'blocked';

export interface SelectOption<T = string> {
  label: string;
  value: T;
  disabled?: boolean;
}

export interface TableColumn<T = unknown> {
  key: string;
  header: string;
  accessor?: keyof T | ((row: T) => React.ReactNode);
  render?: (value: unknown, row: T) => React.ReactNode;
  sortable?: boolean;
  width?: string;
  align?: 'left' | 'center' | 'right';
}

export interface BreadcrumbItem {
  label: string;
  href?: string;
}

// ============================================================
// NOTIFICATION TYPES
// ============================================================

export type TargetType = 'ALL' | 'ROLE' | 'BATCH' | 'COURSE' | 'INDIVIDUAL';
export type NotificationChannel = 'IN_APP' | 'EMAIL' | 'BOTH';

export interface NotificationCampaign {
  id: number;
  title: string;
  content: string;
  channel: NotificationChannel;
  targetType: TargetType;
  targetValue: string | null;
  recipientCount: number;
  createdAt: string;
  createdBy: string;
}

export interface UserNotification {
  id: number;
  campaignId: number;
  title: string;
  content: string;
  channel: string;
  isRead: boolean;
  createdAt: string;
}

export interface NotificationRequest {
  title: string;
  content: string;
  channel: NotificationChannel;
  targetType: TargetType;
  targetValue?: string;
}

// ─── Notification Lookup Types ─────────────────────────────

export interface UserLookupResponse {
  userId: number;
  email: string;
  fullName: string | null;
}

export interface RoleLookupResponse {
  name: string;
  description: string | null;
}

export interface CourseLookupResponse {
  courseId: number;
  name: string;
}

export interface BatchLookupResponse {
  batchId: number;
  name: string;
  courseName: string;
}

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface Toast {
  id: string;
  type: ToastType;
  title: string;
  message?: string;
  duration?: number;
}

// ============================================================
// COURSE & LEARNING TYPES
// ============================================================

export type CourseStatus = 'DRAFT' | 'PENDING_APPROVAL' | 'PUBLISHED' | 'REJECTED' | 'DEACTIVATED';
export type CourseEditStatus = 'NONE' | 'PENDING_UPDATE' | 'PENDING_DEACTIVATE' | 'EDITING_DRAFT';
export type BatchStatus = 'UPCOMING' | 'ONGOING' | 'COMPLETED' | 'CANCELLED';
export type BookingStatus = 'PENDING' | 'CONFIRMED' | 'CANCELLED' | 'COMPLETED';
export type RegistrationStatus = 'PENDING' | 'APPROVED' | 'REJECTED' | 'COMPLETED';
export type TransactionStatus = 'PENDING' | 'COMPLETED' | 'FAILED' | 'REFUNDED';
export type PaymentMethod = 'CASH' | 'BANK_TRANSFER' | 'PAYOS';

export interface OfflineTransactionResponse {
  transactionId: number;
  orderCode: string;
  amount: number;
  orderInfo: string;
  transferContent: string;
  status: string;
  paymentMethod: string;
  checkoutUrl: string | null;
  learnerName: string | null;
  learnerEmail: string | null;
  feePlanName: string | null;
  createdAt: string;
}

// ============================================================
// EXAM LOCATION TYPES
// ============================================================

export type ExamLocationStatus = 'ACTIVE' | 'INACTIVE' | 'ARCHIVED';

export interface ExamLocation {
  examLocationId: number;
  name: string;
  address: string;
  googleMapUrl: string | null;
  image: string | null;
  status: ExamLocationStatus;
  createdAt: string;
  updatedAt: string;
  createdBy: string | null;
  updatedBy: string | null;
  isActive: boolean;
}

export interface ExamLocationRequest {
  name: string;
  address: string;
  googleMapUrl?: string;
  image?: string;
  status?: ExamLocationStatus;
}

export interface PageResponse<T> {
  pageNumber: number;
  pageSize: number;
  totalPages: number;
  totalElements: number;
  data: T[];
}

export * from './latePayment';
export * from './tuition';
export * from './swap';
export * from './feedback';
export * from './learningLocation';
export * from './course';
export * from './transaction';
export * from './datCompletion';
export * from './profileManagement';
export * from './learnerProfile';
// ============================================================
// SYSTEM HOLIDAY TYPES
// ============================================================

export interface SystemHoliday {
  id: number;
  title: string;
  startDate: string;
  endDate: string;
  description: string | null;
  location: string | null;
  createdAt: string;
  createdBy: string | null;
}

export interface SystemHolidayRequest {
  title: string;
  startDate: string;
  endDate: string;
  description?: string;
  location?: string;
}

export * from './learningProgress';
export * from './systemSetting';
export * from './lead';
export * from './complaint';
export * from './healthCheckup';
