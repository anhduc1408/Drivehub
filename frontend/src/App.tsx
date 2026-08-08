
import { Suspense, lazy } from 'react';
import { createBrowserRouter, RouterProvider, Navigate } from 'react-router-dom';
import { AppProvider } from '@/providers/AppProvider';
import { BaseLayout, AuthLayout } from '@/components/layout';
import { PublicLayout } from '@/components/layout/PublicLayout';
import { PrivateRoute, PublicRoute, RoleGuard } from '@/components/guards/RouteGuards';
import { PageLoading } from '@/components/ui/LoadingSpinner';
import { NotFoundPage, ForbiddenPage, ServerErrorPage } from '@/pages/errors/ErrorPages';
import { ROUTES } from '@/constants';
import { useAuthStore } from '@/store';
import TheoryStudy from "./pages/learner/TheoryStudy";

// ============================================================
// LAZY-LOADED PAGES
// ============================================================

const LoginPage = lazy(() => import("@/pages/auth/LoginPage"));
const RegisterPage = lazy(() => import("@/pages/auth/RegisterPage"));
const ForgotPasswordPage = lazy(
  () => import("@/pages/auth/ForgotPasswordPage"),
);
const ResetPasswordPage = lazy(
  () => import("@/pages/auth/ResetPasswordPage"),
);

// Dashboards
const OwnerDashboard = lazy(() => import("@/pages/dashboard/OwnerDashboard"));
const ManagerDashboard = lazy(
  () => import("@/pages/dashboard/ManagerDashboard"),
);
const InstructorDashboard = lazy(
  () => import("@/pages/dashboard/InstructorDashboard"),
);
const SaleDashboard = lazy(() => import("@/pages/dashboard/SaleDashboard"));
const LearnerDashboard = lazy(
  () => import("@/pages/dashboard/LearnerDashboard"),
);
const Homepage = lazy(() => import("@/pages/Homepage"));

// Public
const CourseList = lazy(() => import("@/pages/public/CourseList"));
const CourseDetail = lazy(() => import("@/pages/public/CourseDetail"));
const CheckoutPage = lazy(() => import("@/pages/public/CheckoutPage"));
const BlogList = lazy(() => import("@/pages/public/BlogList"));
const BlogDetail = lazy(() => import("@/pages/public/BlogDetail"));
const Contact = lazy(() => import("@/pages/public/Contact"));

// Learner
const LearnerProfile = lazy(() => import("@/pages/learner/Profile"));
const Enrollment = lazy(() => import("@/pages/learner/Enrollment"));
const LearningHistory = lazy(() => import("@/pages/learner/LearningHistory"));
const PracticalBooking = lazy(() => import("@/pages/learner/PracticalBooking"));
const LearnerFeedback = lazy(() => import("@/pages/learner/Feedback"));
const TheoryTest = lazy(() => import("@/pages/learner/TheoryTest"));
const TestResults = lazy(() => import("@/pages/learner/TestResults"));
const TuitionFee = lazy(() => import("@/pages/learner/TuitionFee"));
const LearnerRequests = lazy(() => import("@/pages/learner/Requests"));
const PaymentResult = lazy(() => import("@/pages/learner/PaymentResult"));

// Instructor
const InstructorProfile = lazy(() => import("@/pages/instructor/Profile"));
const TeachingSchedule = lazy(
  () => import("@/pages/instructor/TeachingSchedule"),
);
const InstructorClassManagement = lazy(
  () => import("@/pages/instructor/ClassManagement"),
);
const DatManagement = lazy(() => import("@/pages/instructor/DatManagement"));
const BlogManagement = lazy(() => import("@/pages/instructor/BlogManagement"));
const CancelRequestManagement = lazy(
  () => import("@/pages/instructor/CancelRequestManagement"),
);
const EmergencyLeaveHistory = lazy(
  () => import("@/pages/instructor/EmergencyLeaveHistory"),
);

// Sale
const SaleProfile = lazy(() => import("@/pages/sale/Profile"));
const LeadManagement = lazy(() => import("@/pages/sale/LeadManagement"));
const ProfileVerification = lazy(
  () => import("@/pages/sale/ProfileVerification"),
);
const ProfileApprovalPage = lazy(
  () => import("@/pages/sale/ProfileApprovalPage"),
);

// Manager
const ManagerProfile = lazy(() => import("@/pages/manager/Profile"));
const CourseManagement = lazy(() => import("@/pages/manager/CourseManagement"));
const ManagerClassManagement = lazy(
  () => import("@/pages/manager/ClassManagement"),
);
const TrainingProgress = lazy(() => import("@/pages/manager/TrainingProgress"));
const RequestManagement = lazy(
  () => import("@/pages/manager/RequestManagement"),
);
const FinancialManagement = lazy(
  () => import("@/pages/manager/FinancialManagement"),
);
const FacilitiesSettings = lazy(
  () => import("@/pages/manager/FacilitiesSettings"),
);
const SendNotification = lazy(() => import("@/pages/manager/SendNotification"));
const HolidayManagement = lazy(() => import("@/pages/manager/HolidayManagement"));
const ProfileMonitoring = lazy(() => import("@/pages/manager/ProfileMonitoring"));
const SalaryPolicyManagement = lazy(() => import("@/pages/manager/SalaryPolicyManagement"));
const HealthCheckupManagement = lazy(() => import("@/pages/manager/HealthCheckupManagement"));


// Owner
const OwnerProfile = lazy(() => import("@/pages/owner/Profile"));
const ReportsAnalytics = lazy(() => import("@/pages/owner/ReportsAnalytics"));
const HrAdministration = lazy(() => import("@/pages/owner/HrAdministration"));
const SystemSettings = lazy(() => import("@/pages/owner/SystemSettings"));
const InternalComms = lazy(() => import("@/pages/owner/InternalComms"));
const RulesConfig = lazy(() => import("@/pages/owner/RulesConfig"));
const PoliciesConfig = lazy(() => import("@/pages/owner/PoliciesConfig"));
const CourseApprovals = lazy(() => import("@/pages/owner/CourseApprovals"));
const VehicleTypeRequestManagement = lazy(() => import("@/pages/owner/VehicleTypeRequestManagement"));
const ClassApprovals = lazy(() => import("@/pages/owner/ClassApprovals"));

// Shared
const NotificationDetail = lazy(() => import("@/pages/shared/NotificationDetail"));
const ChangePassword = lazy(() => import("@/pages/shared/ChangePassword"));
const ProfilePage = lazy(() => import("@/pages/shared/Profile"));
const SalaryPage = lazy(() => import("@/pages/SalaryPage"));

function DashboardDispatcher() {
  const { currentActiveRole } = useAuthStore();
  if (
    !currentActiveRole ||
    currentActiveRole === "GUEST" ||
    currentActiveRole === "USER"
  ) {
    return <Navigate to={ROUTES.HOME} replace />;
  }
  return (
    <Navigate to={`/dashboard/${currentActiveRole.toLowerCase()}`} replace />
  );
}

// ============================================================
// ROUTER CONFIGURATION
// ============================================================

const router = createBrowserRouter([
  // Public routes (redirect if already logged in)
  {
    element: <PublicRoute />,
    children: [
      {
        element: <AuthLayout />,
        children: [
          { path: ROUTES.LOGIN, element: <LoginPage /> },
          { path: ROUTES.REGISTER, element: <RegisterPage /> },
          { path: ROUTES.FORGOT_PASSWORD, element: <ForgotPasswordPage /> },
          { path: ROUTES.RESET_PASSWORD, element: <ResetPasswordPage /> },
        ],
      },
    ],
  },

  // Protected routes
  {
    element: <PrivateRoute />,
    children: [
      {
        path: "/payment/success",
        element: <PaymentResult type="success" />,
      },
      {
        path: "/payment/cancel",
        element: <PaymentResult type="cancel" />,
      },
      {
        element: <BaseLayout />,
        children: [
          // Dashboards
          { path: ROUTES.DASHBOARD, element: <DashboardDispatcher /> },
          {
            path: ROUTES.OWNER_DASHBOARD,
            element: (
              <RoleGuard allowedRoles={["OWNER"]}>
                <OwnerDashboard />
              </RoleGuard>
            ),
          },
          {
            path: ROUTES.MANAGER_DASHBOARD,
            element: (
              <RoleGuard allowedRoles={["MANAGER"]}>
                <ManagerDashboard />
              </RoleGuard>
            ),
          },
          {
            path: ROUTES.INSTRUCTOR_DASHBOARD,
            element: (
              <RoleGuard allowedRoles={["INSTRUCTOR"]}>
                <InstructorDashboard />
              </RoleGuard>
            ),
          },
          {
            path: ROUTES.SALE_DASHBOARD,
            element: (
              <RoleGuard allowedRoles={["SALE"]}>
                <SaleDashboard />
              </RoleGuard>
            ),
          },
          {
            path: ROUTES.LEARNER_DASHBOARD,
            element: (
              <RoleGuard allowedRoles={["LEARNER"]}>
                <LearnerDashboard />
              </RoleGuard>
            ),
          },

          // Shared Protected
          { path: ROUTES.PROFILE_SETTINGS, element: <ProfilePage /> },
          { path: ROUTES.PROFILE, element: <ProfilePage /> },
          { path: ROUTES.CHANGE_PASSWORD, element: <ChangePassword /> },
          { path: ROUTES.NOTIFICATIONS, element: <Navigate to={ROUTES.DASHBOARD} replace /> },
          { path: `${ROUTES.NOTIFICATIONS}/:id`, element: <NotificationDetail /> },

          // Learner Pages
          {
            path: ROUTES.LEARNER_ENROLLMENT,
            element: (
              <RoleGuard allowedRoles={["LEARNER"]}>
                <Enrollment />
              </RoleGuard>
            ),
          },
          {
            path: ROUTES.LEARNER_HISTORY,
            element: (
              <RoleGuard allowedRoles={["LEARNER"]}>
                <LearningHistory />
              </RoleGuard>
            ),
          },
          {
            path: ROUTES.LEARNER_PRACTICAL,
            element: (
              <RoleGuard allowedRoles={["LEARNER"]}>
                <PracticalBooking />
              </RoleGuard>
            ),
          },
          {
            path: ROUTES.LEARNER_FEEDBACK,
            element: (
              <RoleGuard allowedRoles={["LEARNER"]}>
                <LearnerFeedback />
              </RoleGuard>
            ),
          },
          {
            path: ROUTES.LEARNER_THEORY_STUDY,
            element: (
              <RoleGuard allowedRoles={["LEARNER"]}>
                <TheoryStudy />
              </RoleGuard>
            ),
          },
          {
            path: ROUTES.LEARNER_THEORY_TEST,
            element: (
              <RoleGuard allowedRoles={["LEARNER"]}>
                <TheoryTest />
              </RoleGuard>
            ),
          },
          {
            path: ROUTES.LEARNER_TEST_RESULTS,
            element: (
              <RoleGuard allowedRoles={["LEARNER"]}>
                <TestResults />
              </RoleGuard>
            ),
          },
          {
            path: ROUTES.LEARNER_TUITION,
            element: (
              <RoleGuard allowedRoles={["LEARNER"]}>
                <TuitionFee />
              </RoleGuard>
            ),
          },
          {
            path: ROUTES.LEARNER_REQUESTS,
            element: (
              <RoleGuard allowedRoles={["LEARNER"]}>
                <LearnerRequests />
              </RoleGuard>
            ),
          },
          {
            path: "/learner/profile",
            element: (
              <RoleGuard allowedRoles={["LEARNER"]}>
                <LearnerProfile />
              </RoleGuard>
            ),
          },

          // Instructor Pages
          {
            path: ROUTES.INSTRUCTOR_SCHEDULE,
            element: (
              <RoleGuard allowedRoles={["INSTRUCTOR"]}>
                <TeachingSchedule />
              </RoleGuard>
            ),
          },
          {
            path: ROUTES.INSTRUCTOR_CLASSES,
            element: (
              <RoleGuard allowedRoles={["INSTRUCTOR"]}>
                <InstructorClassManagement />
              </RoleGuard>
            ),
          },
          {
            path: ROUTES.INSTRUCTOR_DAT,
            element: (
              <RoleGuard allowedRoles={["INSTRUCTOR"]}>
                <DatManagement />
              </RoleGuard>
            ),
          },
          {
            path: ROUTES.INSTRUCTOR_BLOGS,
            element: (
              <RoleGuard allowedRoles={["INSTRUCTOR", "OWNER", "MANAGER", "SALE"]}>
                <BlogManagement />
              </RoleGuard>
            ),
          },
          {
            path: ROUTES.INSTRUCTOR_CANCELLATIONS,
            element: (
              <RoleGuard allowedRoles={["INSTRUCTOR"]}>
                <CancelRequestManagement />
              </RoleGuard>
            ),
          },
          {
            path: ROUTES.INSTRUCTOR_EMERGENCY_HISTORY,
            element: (
              <RoleGuard allowedRoles={["INSTRUCTOR"]}>
                <EmergencyLeaveHistory />
              </RoleGuard>
            ),
          },
          {
            path: ROUTES.INSTRUCTOR_SALARY,
            element: (
              <RoleGuard allowedRoles={["INSTRUCTOR"]}>
                <SalaryPage />
              </RoleGuard>
            ),
          },
          {
            path: "/instructor/profile",
            element: (
              <RoleGuard allowedRoles={["INSTRUCTOR"]}>
                <InstructorProfile />
              </RoleGuard>
            ),
          },

          // Sale Pages
          {
            path: ROUTES.SALE_LEADS,
            element: (
              <RoleGuard allowedRoles={["SALE"]}>
                <LeadManagement />
              </RoleGuard>
            ),
          },
          {
            path: ROUTES.SALE_VERIFICATION,
            element: (
              <RoleGuard allowedRoles={["SALE"]}>
                <ProfileVerification />
              </RoleGuard>
            ),
          },
          {
            path: `${ROUTES.SALE_VERIFICATION}/:id`,
            element: (
              <RoleGuard allowedRoles={["SALE", "MANAGER"]}>
                <ProfileApprovalPage />
              </RoleGuard>
            ),
          },
          {
            path: "/sale/profile",
            element: (
              <RoleGuard allowedRoles={["SALE"]}>
                <SaleProfile />
              </RoleGuard>
            ),
          },
          {
            path: ROUTES.SALE_SALARY,
            element: (
              <RoleGuard allowedRoles={["SALE"]}>
                <SalaryPage />
              </RoleGuard>
            ),
          },

          // Manager Pages
          {
            path: ROUTES.MANAGER_COURSES,
            element: (
              <RoleGuard allowedRoles={["MANAGER"]}>
                <CourseManagement />
              </RoleGuard>
            ),
          },
          {
            path: ROUTES.MANAGER_CLASSES,
            element: (
              <RoleGuard allowedRoles={["MANAGER"]}>
                <ManagerClassManagement />
              </RoleGuard>
            ),
          },
          {
            path: ROUTES.MANAGER_PROGRESS,
            element: (
              <RoleGuard allowedRoles={["MANAGER"]}>
                <TrainingProgress />
              </RoleGuard>
            ),
          },
          {
            path: ROUTES.MANAGER_REQUESTS,
            element: (
              <RoleGuard allowedRoles={["MANAGER"]}>
                <RequestManagement />
              </RoleGuard>
            ),
          },
          {
            path: ROUTES.MANAGER_FINANCE,
            element: (
              <RoleGuard allowedRoles={["MANAGER"]}>
                <FinancialManagement />
              </RoleGuard>
            ),
          },
          {
            path: ROUTES.MANAGER_SALARY,
            element: (
              <RoleGuard allowedRoles={["MANAGER"]}>
                <SalaryPolicyManagement />
              </RoleGuard>
            ),
          },

          {
            path: ROUTES.MANAGER_FACILITIES,
            element: (
              <RoleGuard allowedRoles={["MANAGER"]}>
                <FacilitiesSettings />
              </RoleGuard>
            ),
          },
          {
            path: ROUTES.MANAGER_NOTIFICATIONS,
            element: (
              <RoleGuard allowedRoles={["MANAGER", "OWNER"]}>
                <SendNotification />
              </RoleGuard>
            ),
          },
          {
            path: ROUTES.MANAGER_HOLIDAYS,
            element: (
              <RoleGuard allowedRoles={["MANAGER"]}>
                <HolidayManagement />
              </RoleGuard>
            ),
          },
          {
            path: "/manager/profile",
            element: (
              <RoleGuard allowedRoles={["MANAGER"]}>
                <ManagerProfile />
              </RoleGuard>
            ),
          },
          {
            path: ROUTES.MANAGER_PROFILES,
            element: (
              <RoleGuard allowedRoles={["MANAGER"]}>
                <ProfileMonitoring />
              </RoleGuard>
            ),
          },
          {
            path: '/manager/health-checkup',
            element: (
              <RoleGuard allowedRoles={["MANAGER"]}>
                <HealthCheckupManagement />
              </RoleGuard>
            ),
          },

          // Owner Pages
          {
            path: ROUTES.OWNER_REPORTS,
            element: (
              <RoleGuard allowedRoles={["OWNER"]}>
                <ReportsAnalytics />
              </RoleGuard>
            ),
          },
          {
            path: ROUTES.OWNER_HR,
            element: (
              <RoleGuard allowedRoles={["OWNER"]}>
                <HrAdministration />
              </RoleGuard>
            ),
          },
          {
            path: ROUTES.OWNER_SETTINGS,
            element: (
              <RoleGuard allowedRoles={["OWNER"]}>
                <SystemSettings />
              </RoleGuard>
            ),
          },
          {
            path: ROUTES.OWNER_COMMS,
            element: (
              <RoleGuard allowedRoles={["OWNER"]}>
                <InternalComms />
              </RoleGuard>
            ),
          },
          {
            path: "/owner/profile",
            element: (
              <RoleGuard allowedRoles={["OWNER"]}>
                <OwnerProfile />
              </RoleGuard>
            ),
          },
          {
            path: ROUTES.OWNER_RULES,
            element: (
              <RoleGuard allowedRoles={["OWNER"]}>
                <RulesConfig />
              </RoleGuard>
            ),
          },
          {
            path: ROUTES.OWNER_POLICIES,
            element: (
              <RoleGuard allowedRoles={["OWNER"]}>
                <PoliciesConfig />
              </RoleGuard>
            ),
          },
          {
            path: ROUTES.OWNER_COURSES,
            element: (
              <RoleGuard allowedRoles={["OWNER"]}>
                <CourseApprovals />
              </RoleGuard>
            ),
          },
          {
            path: ROUTES.OWNER_VEHICLE_TYPE_REQUESTS,
            element: (
              <RoleGuard allowedRoles={["OWNER"]}>
                <VehicleTypeRequestManagement />
              </RoleGuard>
            ),
          },
          {
            path: ROUTES.OWNER_CLASSES,
            element: (
              <RoleGuard allowedRoles={["OWNER"]}>
                <ClassApprovals />
              </RoleGuard>
            ),
          },
        ],
      },
    ],
  },

  // Public/Guest Pages
  { path: ROUTES.HOME, element: <Homepage /> },
  {
    element: <PublicLayout />,
    children: [
      { path: ROUTES.COURSE_LIST, element: <CourseList /> },
      { path: ROUTES.COURSE_DETAIL, element: <CourseDetail /> },
      { path: ROUTES.CHECKOUT, element: <CheckoutPage /> },
      { path: ROUTES.BLOG_LIST, element: <BlogList /> },
      { path: ROUTES.BLOG_DETAIL, element: <BlogDetail /> },
      { path: ROUTES.CONTACT, element: <Contact /> },
    ],
  },

  // Error pages
  { path: ROUTES.NOT_FOUND, element: <NotFoundPage /> },
  { path: ROUTES.FORBIDDEN, element: <ForbiddenPage /> },
  { path: ROUTES.SERVER_ERROR, element: <ServerErrorPage /> },
  { path: "*", element: <NotFoundPage /> },
]);

// ============================================================
// APP ROOT
// ============================================================

export default function App() {
  return (
    <AppProvider>
      <Suspense fallback={<PageLoading />}>
        <RouterProvider router={router} />
      </Suspense>
    </AppProvider>
  );
}
