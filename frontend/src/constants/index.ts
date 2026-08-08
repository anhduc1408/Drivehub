// ============================================================
// APP CONSTANTS - DriveHub
// ============================================================

// API Base
export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080';
export const API_VERSION = 'v1';
export const API_PREFIX = `/api/${API_VERSION}`;

// Socket
export const SOCKET_URL = import.meta.env.VITE_SOCKET_URL || 'http://localhost:8080';

// Pagination
export const DEFAULT_PAGE_SIZE = 10;
export const PAGE_SIZE_OPTIONS = [10, 20, 50, 100];

// Auth
export const ACCESS_TOKEN_KEY = 'drivehub_access_token';
export const REFRESH_TOKEN_KEY = 'drivehub_refresh_token';
export const USER_KEY = 'drivehub_user';

// Toast
export const DEFAULT_TOAST_DURATION = 4000;

// File
export const MAX_FILE_SIZE = 5 * 1024 * 1024; // 5MB
export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];

// Routes
export const ROUTES = {
  // Public
  HOME: '/',
  LOGIN: '/login',
  REGISTER: '/register',
  FORGOT_PASSWORD: '/forgot-password',
  RESET_PASSWORD: '/reset-password',

  // Dashboard
  DASHBOARD: '/dashboard',
  OWNER_DASHBOARD: '/dashboard/owner',
  MANAGER_DASHBOARD: '/dashboard/manager',
  INSTRUCTOR_DASHBOARD: '/dashboard/instructor',
  SALE_DASHBOARD: '/dashboard/sale',
  LEARNER_DASHBOARD: '/dashboard/learner',

  // Public/Guest Additions
  COURSE_LIST: '/courses',
  COURSE_DETAIL: '/courses/:id',
  CHECKOUT: '/checkout/:id',
  BLOG_LIST: '/blogs',
  BLOG_DETAIL: '/blogs/:id',
  CONTACT: '/contact',

  // Shared Additions
  PROFILE_SETTINGS: '/settings/profile',
  CHANGE_PASSWORD: '/settings/change-password',
  NOTIFICATIONS: '/notifications',

  // Learner Specific
  LEARNER_ENROLLMENT: '/learner/enrollment',
  LEARNER_HISTORY: '/learner/history',
  LEARNER_PRACTICAL: '/learner/practical',
  LEARNER_FEEDBACK: '/learner/feedback',
  LEARNER_THEORY_STUDY: '/learner/theory-study',
  LEARNER_THEORY_TEST: '/learner/theory-test',
  LEARNER_TEST_RESULTS: '/learner/test-results',
  LEARNER_TUITION: '/learner/tuition',
  LEARNER_REQUESTS: '/learner/requests',

  // Instructor Specific
  INSTRUCTOR_SCHEDULE: '/instructor/schedule',
  INSTRUCTOR_CLASSES: '/instructor/classes',
  INSTRUCTOR_DAT: '/instructor/dat',
  INSTRUCTOR_BLOGS: '/blogs/manage',
  INSTRUCTOR_CANCELLATIONS: '/instructor/cancellations',
  INSTRUCTOR_EMERGENCY_HISTORY: '/instructor/emergency-leave-history',
  INSTRUCTOR_SALARY: '/instructor/salary',

  // Sale Specific
  SALE_LEADS: '/sale/leads',
  SALE_VERIFICATION: '/sale/verification',
  SALE_SALARY: '/sale/salary',

  // Manager Specific
  MANAGER_COURSES: '/manager/courses',
  MANAGER_CLASSES: '/manager/classes',
  MANAGER_PROGRESS: '/manager/progress',
  MANAGER_REQUESTS: '/manager/requests',
  MANAGER_FINANCE: '/manager/finance',
  MANAGER_FACILITIES: '/manager/facilities',
  MANAGER_NOTIFICATIONS: '/manager/notifications',
  MANAGER_HOLIDAYS: '/manager/holidays',
  MANAGER_PROFILES: '/manager/profiles',
  MANAGER_SALARY: '/manager/salary-policy',

  // Owner Specific
  OWNER_REPORTS: '/owner/reports',
  OWNER_HR: '/owner/hr',
  OWNER_SETTINGS: '/owner/settings',
  OWNER_COMMS: '/owner/comms',
  OWNER_RULES: '/owner/rules',
  OWNER_POLICIES: '/owner/policies',
  OWNER_COURSES: '/owner/courses',
  OWNER_CLASSES: '/owner/classes',
  OWNER_VEHICLE_TYPE_REQUESTS: '/owner/vehicle-type-requests',

  // Users
  USERS: '/users',
  USER_DETAIL: '/users/:id',
  PROFILE: '/profile',

  // Courses
  COURSE_CREATE: '/courses/create',
  COURSE_EDIT: '/courses/:id/edit',

  // Batches
  BATCHES: '/batches',
  BATCH_DETAIL: '/batches/:id',

  // Bookings
  BOOKINGS: '/bookings',
  BOOKING_DETAIL: '/bookings/:id',

  // Registrations
  REGISTRATIONS: '/registrations',

  // Learners
  LEARNERS: '/learners',
  LEARNER_DETAIL: '/learners/:id',

  // Instructors
  INSTRUCTORS: '/instructors',
  INSTRUCTOR_DETAIL: '/instructors/:id',

  // Leads (Sales)
  LEADS: '/leads',
  LEAD_DETAIL: '/leads/:id',

  // Payments
  PAYMENTS: '/payments',
  INVOICES: '/invoices',

  // Exams
  EXAMS: '/exams',

  // Content
  FAQS: '/faqs',
  BANNERS: '/banners',

  // Settings
  SETTINGS: '/settings',
  ROLES: '/settings/roles',
  PERMISSIONS: '/settings/permissions',
  POLICIES: '/settings/policies',
  RULES: '/settings/rules',
  HOLIDAYS: '/settings/holidays',

  // Reports
  REPORTS: '/reports',

  // Error
  NOT_FOUND: '/404',
  FORBIDDEN: '/403',
  SERVER_ERROR: '/500',
} as const;

// Role Labels (Vietnamese)
export const ROLE_LABELS: Record<string, string> = {
  OWNER: 'Chủ sở hữu',
  MANAGER: 'Quản lý',
  SALE: 'Kinh doanh',
  INSTRUCTOR: 'Giáo viên',
  LEARNER: 'Học viên',
  USER: 'Người dùng',
  GUEST: 'Khách',
};

// Role Colors (for badges)
export const ROLE_COLORS: Record<string, string> = {
  OWNER: 'bg-purple-100 text-purple-700',
  MANAGER: 'bg-blue-100 text-blue-700',
  SALE: 'bg-orange-100 text-orange-700',
  INSTRUCTOR: 'bg-green-100 text-green-700',
  LEARNER: 'bg-cyan-100 text-cyan-700',
  USER: 'bg-background text-gray-700',
  GUEST: 'bg-neutral-100 text-neutral-500',
};

// Status Labels (Vietnamese)
export const STATUS_LABELS: Record<string, string> = {
  ACTIVE: 'Đang hoạt động',
  INACTIVE: 'Ngừng hoạt động',
  PENDING: 'Chờ xử lý',
  BLOCKED: 'Bị khóa',
  APPROVED: 'Đã duyệt',
  REJECTED: 'Từ chối',
  COMPLETED: 'Hoàn thành',
  CANCELLED: 'Đã hủy',
  DRAFT: 'Nháp',
  UPCOMING: 'Sắp diễn ra',
  ONGOING: 'Đang diễn ra',
  NEW: 'Mới',
  CONTACTED: 'Đã liên hệ',
  QUALIFIED: 'Tiềm năng',
  CONVERTED: 'Đã chuyển đổi',
  LOST: 'Thất bại',
};

// Gender Labels (Vietnamese)
export const GENDER_LABELS: Record<string, string> = {
  MALE: 'Nam',
  FEMALE: 'Nữ',
  OTHER: 'Khác',
};

// Date format
export const DATE_FORMAT = 'dd/MM/yyyy';
export const DATETIME_FORMAT = 'dd/MM/yyyy HH:mm';
export const TIME_FORMAT = 'HH:mm';
