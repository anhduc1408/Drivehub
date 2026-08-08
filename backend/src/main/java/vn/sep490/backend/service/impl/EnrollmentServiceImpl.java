package vn.sep490.backend.service.impl;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.sep490.backend.dto.request.CourseEnrollRequest;
import vn.sep490.backend.dto.response.CourseEligibilityResponse;
import vn.sep490.backend.dto.response.CourseEnrollResponse;
import vn.sep490.backend.entity.*;
import vn.sep490.backend.enums.*;
import vn.sep490.backend.exception.AppException;
import vn.sep490.backend.exception.ErrorCode;
import vn.sep490.backend.repository.*;
import vn.sep490.backend.service.EnrollmentService;
import vn.sep490.backend.service.OtpService;
import vn.sep490.backend.service.PayOSService;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.*;
import java.util.concurrent.TimeUnit;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class EnrollmentServiceImpl implements EnrollmentService {

    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final CourseRepository courseRepository;
    private final CourseFeeBatchRepository courseFeeBatchRepository;
    private final EnrollmentRepository enrollmentRepository;
    private final RegistrationFeePlanRepository registrationFeePlanRepository;
    private final TransactionRepository transactionRepository;
    private final OtpService otpService;
    private final PayOSService payOSService;
    private final PasswordEncoder passwordEncoder;
    private final RedisTemplate<String, String> redisTemplate;
    private final com.fasterxml.jackson.databind.ObjectMapper objectMapper;
    private final vn.sep490.backend.service.EmailService emailService;

    @Override
    @Transactional
    public CourseEnrollResponse enrollCourse(CourseEnrollRequest request) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        User currentUser = null;
        boolean isGuest = (auth == null || auth instanceof AnonymousAuthenticationToken);

        if (isGuest) {
            // Validate OTP
            if (request.email() == null || request.otp() == null) {
                throw new AppException(ErrorCode.INVALID_EMAIL);
            }
            if (userRepository.existsByEmail(request.email())) {
                throw new AppException(ErrorCode.EMAIL_ALREADY_EXISTS);
            }
            if (request.phone() != null && userRepository.existsByPhone(request.phone())) {
                throw new AppException(ErrorCode.PHONE_ALREADY_EXISTS);
            }
            otpService.verifyOtp(request.email(), request.otp());

            // Create new USER
            Role userRole = roleRepository.findById("USER")
                    .orElseThrow(() -> new AppException(ErrorCode.ROLE_NOT_EXISTED));

            String rawPassword = "Dh@" + UUID.randomUUID().toString().substring(0, 8);
            currentUser = User.builder()
                    .email(request.email())
                    .password(passwordEncoder.encode(rawPassword))
                    .fullName(request.fullName() != null && !request.fullName().isEmpty() ? request.fullName() : request.email().split("@")[0])
                    .phone(request.phone())
                    .status(UserStatus.ACTIVE)
                    .roles(Set.of(userRole))
                    .build();
            currentUser = userRepository.save(currentUser);

            // Gửi email thông báo tài khoản
            emailService.sendAccountCreationEmail(currentUser.getEmail(), currentUser.getFullName(), rawPassword);
        } else {
            currentUser = userRepository.findByEmail(auth.getName())
                    .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));
            boolean hasStaffRole = currentUser.getRoles().stream()
                    .anyMatch(r -> r.getName().equals("ADMIN") || r.getName().equals("MANAGER"));
            boolean hasStudentRole = currentUser.getRoles().stream()
                    .anyMatch(r -> r.getName().equals("USER") || r.getName().equals("LEARNER"));

            if (hasStaffRole && !hasStudentRole) {
                throw new AppException(ErrorCode.INTERNAL_STAFF_CANNOT_ENROLL);
            }
        }

        // Distributed Lock to prevent double charging
        String lockKey = "lock:enroll:" + currentUser.getUserId() + ":" + request.courseId();
        boolean lockAcquired = false;
        try {
            Boolean locked = redisTemplate.opsForValue().setIfAbsent(lockKey, "LOCKED", 10, TimeUnit.SECONDS);
            if (Boolean.FALSE.equals(locked)) {
                throw new AppException(ErrorCode.CONCURRENT_REGISTRATION_CONFLICT);
            }
            lockAcquired = true;
        } catch (org.springframework.data.redis.RedisConnectionFailureException | io.lettuce.core.RedisConnectionException e) {
            log.warn("Redis is down, bypassing lock for enrollment: {}", e.getMessage());
        } catch (Exception e) {
            if (e instanceof AppException) throw e;
            log.warn("Failed to acquire Redis lock, bypassing: {}", e.getMessage());
        }

        try {
            // Process enrollment
            return processEnrollment(currentUser, request);
        } finally {
            if (lockAcquired) {
                try {
                    redisTemplate.delete(lockKey);
                } catch (Exception e) {
                    log.warn("Failed to release Redis lock: {}", e.getMessage());
                }
            }
        }
    }

    private CourseEnrollResponse processEnrollment(User learner, CourseEnrollRequest request) {
        Course course = courseRepository.findById(request.courseId())
                .orElseThrow(() -> new AppException(ErrorCode.COURSE_NOT_FOUND));

        if (course.getStatus() != CourseStatus.PUBLISHED) {
            throw new AppException(ErrorCode.COURSE_VERSION_MISMATCH);
        }

        // BR-11: Category Exclusivity Rule - cùng category không được đăng ký 2 lần
        boolean alreadyEnrolledCategory = enrollmentRepository.countByLearner_UserIdAndCategory(learner.getUserId(), course.getCategory()) > 0;
        if (alreadyEnrolledCategory) {
            throw new AppException(ErrorCode.CATEGORY_ALREADY_REGISTERED);
        }

        // BR-11b: A và A1 là nhóm bằng xe máy, không thể đăng ký đồng thời
        if (course.getCategory() == vn.sep490.backend.enums.CourseCategory.A
                || course.getCategory() == vn.sep490.backend.enums.CourseCategory.A1) {
            java.util.List<vn.sep490.backend.enums.CourseCategory> motorbikeGroup =
                    java.util.List.of(vn.sep490.backend.enums.CourseCategory.A, vn.sep490.backend.enums.CourseCategory.A1);
            boolean alreadyEnrolledMotoGroup = enrollmentRepository
                    .countByLearner_UserIdAndCategoryIn(learner.getUserId(), motorbikeGroup) > 0;
            if (alreadyEnrolledMotoGroup) {
                throw new AppException(ErrorCode.CATEGORY_ALREADY_REGISTERED);
            }
        }

        boolean alreadyEnrolled = enrollmentRepository.existsByLearnerAndCourse(learner, course);
        if (alreadyEnrolled) {
            throw new AppException(ErrorCode.ALREADY_ENROLLED_OR_PENDING);
        }

        // Check if there is an active PENDING_PAYMENT transaction for this user in the same category
        boolean hasPendingOrder = transactionRepository.existsByLearnerAndStatusAndCategory(learner, TransactionStatus.PENDING_PAYMENT, course.getCategory());
        if (hasPendingOrder) {
            throw new AppException(ErrorCode.CATEGORY_ALREADY_REGISTERED);
        }

        // Check if there is an active PENDING_PAYMENT transaction for this specific course
        boolean hasPendingCourseOrder = transactionRepository.existsByLearnerAndStatus(learner, TransactionStatus.PENDING_PAYMENT);

        // Calculate Target Price and get batches (BR-10)
        List<CourseFeeBatch> sortedBatches = course.getFeeBatches().stream()
                .sorted(java.util.Comparator.comparing(CourseFeeBatch::getDuration))
                .collect(java.util.stream.Collectors.toList());

        List<Long> requestedIds = request.installmentIds();
        if (requestedIds == null || requestedIds.isEmpty() || requestedIds.size() > sortedBatches.size()) {
            throw new AppException(ErrorCode.INVALID_REQUEST);
        }

        // Validate sequence
        for (int i = 0; i < requestedIds.size(); i++) {
            if (!sortedBatches.get(i).getCourseFeeBatchId().equals(requestedIds.get(i))) {
                throw new AppException(ErrorCode.INVALID_INSTALLMENT_SEQUENCE);
            }
        }

        List<CourseFeeBatch> feeBatches = courseFeeBatchRepository.findAllById(request.installmentIds());
        if (feeBatches.isEmpty()) {
            throw new AppException(ErrorCode.PAYMENT_PLAN_NOT_FOUND);
        }

        BigDecimal targetPrice = feeBatches.stream()
                .map(CourseFeeBatch::getCost)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        // Save Payload for later auto-enrollment
        String rawPayload = "";
        try {
            rawPayload = objectMapper.writeValueAsString(request);
        } catch (Exception e) {
            log.error("Failed to parse request to JSON", e);
        }

        // Generate Order Code
        String timeSuffix = String.valueOf(System.currentTimeMillis());
        long orderCode = Long.parseLong(timeSuffix.substring(timeSuffix.length() - 9));

        String description = "Đăng ký khóa học " + course.getName();

        // Create Transaction
        Transaction transaction = Transaction.builder()
                .orderCode(String.valueOf(orderCode))
                .category(course.getCategory() != null ? course.getCategory() : vn.sep490.backend.enums.CourseCategory.A1)
                .amount(targetPrice)
                .orderInfo(description)
                .transferContent("DH" + orderCode)
                .learner(learner)
                .paymentMethod(request.paymentMethod())
                .status(TransactionStatus.PENDING_PAYMENT)
                .rawPayload(rawPayload)
                .build();

        // Referral logic mapping to Sale for transaction (but actual commission calculated later)
        if (request.referralEmail() != null && !request.referralEmail().isEmpty()) {
            java.util.Optional<User> refUserOpt = userRepository.findByEmail(request.referralEmail());
            if (refUserOpt.isPresent()) {
                User refUser = refUserOpt.get();
                boolean isSaleOrInstructor = refUser.getRoles().stream()
                        .anyMatch(r -> r.getName().equals("SALE") || r.getName().equals("INSTRUCTOR"));
                if (isSaleOrInstructor) {
                    transaction.setSale(refUser);
                }
            }
        }

        transaction = transactionRepository.save(transaction);

        String checkoutUrl = null;
        if (request.paymentMethod() == PaymentMethod.PAYOS) {
            try {
                Map<String, Object> payOSData = payOSService.createPaymentLink(orderCode, targetPrice.intValue(), description);
                checkoutUrl = (String) payOSData.get("checkoutUrl");
                String paymentLinkId = (String) payOSData.get("paymentLinkId");

                transaction.setCheckoutUrl(checkoutUrl);
                transaction.setProviderTransactionId(paymentLinkId);
                transactionRepository.save(transaction);
            } catch (Exception e) {
                log.error("PayOS creation failed", e);
                throw new AppException(ErrorCode.PAYOS_CONNECTION_ERROR);
            }
        }

        // HACK FOR TESTING: Auto confirm enrollment immediately
        this.confirmEnrollment(transaction, false);
        transaction.setStatus(TransactionStatus.PAID);
        transactionRepository.save(transaction);
        // END HACK
        
        return new CourseEnrollResponse(transaction.getOrderCode(), "http://localhost:5173/enrollment", targetPrice);
    }

    @Override
    @Transactional
    public void confirmEnrollment(Transaction transaction, boolean isLate) {
        User learner = transaction.getLearner();
        
        // Deserialize the payload to get request details
        CourseEnrollRequest request;
        try {
            request = objectMapper.readValue(transaction.getRawPayload(), CourseEnrollRequest.class);
        } catch (Exception e) {
            log.error("Failed to parse Transaction Payload", e);
            throw new AppException(ErrorCode.UNCATEGORIZED_EXCEPTION);
        }

        Course course = courseRepository.findById(request.courseId())
                .orElseThrow(() -> new AppException(ErrorCode.COURSE_NOT_FOUND));

        if (isLate) {
            // SCENARIO B (Panicked Customer - Count > 0)
            boolean alreadyEnrolled = enrollmentRepository.existsByLearnerAndCourse(learner, course);
            if (alreadyEnrolled) {
                log.warn("Late webhook arrived but user already has active course. Flagging as PAID_LATE_CONFLICT for Order {}", transaction.getOrderCode());
                transaction.setStatus(TransactionStatus.PAID_LATE_CONFLICT);
                transactionRepository.save(transaction);
                // System dispatches an internal notification to Accounting (placeholder)
                return;
            }
        }

        // SCENARIO A (Patient Customer - Count = 0) or normal flow
        // 1.0.14: Insert new User_Course (Enrollment)
        Enrollment enrollment = Enrollment.builder()
                .category(course.getCategory() != null ? course.getCategory() : vn.sep490.backend.enums.CourseCategory.A1)
                .learner(learner)
                .course(course)
                .sale(transaction.getSale())
                .paymentPlanType(request.installmentIds().size() > 1 ? PaymentPlanType.INSTALLMENT : PaymentPlanType.FULL_PAYMENT)
                .firstPaymentDate(LocalDate.now())
                .paymentStatus(RegistrationStatus.STUDYING_INTERNAL)
                .profileStatus(ProfileStatus.DRAFTING)
                .learningStatus(LearnerCourseStatus.ACTIVE)
                .build();
        enrollment = enrollmentRepository.save(enrollment);

        // Link Transaction to Enrollment
        transaction.setEnrollment(enrollment);

        // 1.0.15: Role Escalation
        boolean isUserOnly = learner.getRoles().size() == 1 && learner.getRoles().stream().anyMatch(r -> r.getName().equals("USER"));
        if (isUserOnly) {
            Role learnerRole = roleRepository.findById("LEARNER").orElseThrow();
            learner.getRoles().add(learnerRole);
            userRepository.save(learner);
        }

        // Re-evaluate Sale Role timestamp (1.0.16)
        if (transaction.getSale() != null) {
            boolean isValidSale = transaction.getSale().getRoles().stream()
                    .anyMatch(r -> r.getName().equals("SALE") || r.getName().equals("INSTRUCTOR"));
            if (!isValidSale) {
                // Erase sale commission if they lost role
                transaction.setSale(null);
                enrollment.setSale(null);
                enrollmentRepository.save(enrollment);
            }
        }

        List<CourseFeeBatch> feeBatches = courseFeeBatchRepository.findAllById(request.installmentIds());
        List<RegistrationFeePlan> feePlans = new ArrayList<>();
        
        for (CourseFeeBatch batch : feeBatches) {
            RegistrationFeePlan plan = RegistrationFeePlan.builder()
                    .enrollment(enrollment)
                    .name(batch.getName())
                    .amount(batch.getCost())
                    .balanceDue(batch.getCost())
                    .dueDate(LocalDate.now().plusDays(7)) // Example
                    .paymented(false)
                    .status(RegistrationStatus.PENDING)
                    .build();
            feePlans.add(plan);
        }
        
        feePlans = registrationFeePlanRepository.saveAll(feePlans);
        
        if (!feePlans.isEmpty()) {
            RegistrationFeePlan savedFirstPlan = feePlans.get(0);
            // Mark the first plan as PAID since this transaction pays for it
            savedFirstPlan.setPaymented(true);
            savedFirstPlan.setBalanceDue(BigDecimal.ZERO);
            savedFirstPlan.setStatus(RegistrationStatus.APPROVED); // or PAID
            savedFirstPlan = registrationFeePlanRepository.save(savedFirstPlan);
            
            transaction.setRegistrationFeePlan(savedFirstPlan);
        }

        transactionRepository.save(transaction);
        // Step 1.0.17 Dispatch Receipt Email (Placeholder)
    }

    @Override
    @Transactional(readOnly = true)
    public CourseEligibilityResponse checkEligibility(Long courseId) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || auth instanceof AnonymousAuthenticationToken) {
            return new CourseEligibilityResponse("ELIGIBLE", null);
        }

        User currentUser = userRepository.findByEmail(auth.getName()).orElse(null);
        if (currentUser == null) {
            return new CourseEligibilityResponse("ELIGIBLE", null);
        }

        Course course = courseRepository.findById(courseId).orElse(null);
        if (course == null) {
            return new CourseEligibilityResponse("ELIGIBLE", null);
        }

        // Check if STUDYING (same course)
        boolean alreadyEnrolled = enrollmentRepository.existsByLearnerAndCourse(currentUser, course);
        if (alreadyEnrolled) {
            return new CourseEligibilityResponse("STUDYING", null);
        }

        // Check same category already registered
        boolean alreadyEnrolledSameCategory = enrollmentRepository
                .countByLearner_UserIdAndCategory(currentUser.getUserId(), course.getCategory()) > 0;
        if (alreadyEnrolledSameCategory) {
            return new CourseEligibilityResponse("CATEGORY_BLOCKED", null);
        }

        // Check A/A1 mutual exclusion (same motorbike group)
        if (course.getCategory() == vn.sep490.backend.enums.CourseCategory.A
                || course.getCategory() == vn.sep490.backend.enums.CourseCategory.A1) {
            java.util.List<vn.sep490.backend.enums.CourseCategory> motorbikeGroup =
                    java.util.List.of(vn.sep490.backend.enums.CourseCategory.A, vn.sep490.backend.enums.CourseCategory.A1);
            boolean alreadyEnrolledMotoGroup = enrollmentRepository
                    .countByLearner_UserIdAndCategoryIn(currentUser.getUserId(), motorbikeGroup) > 0;
            if (alreadyEnrolledMotoGroup) {
                return new CourseEligibilityResponse("CATEGORY_BLOCKED", null);
            }
        }

        // Check PENDING_PAYMENT
        List<Transaction> pendingTx = transactionRepository.findByLearnerAndStatus(currentUser, TransactionStatus.PENDING_PAYMENT);
        if (!pendingTx.isEmpty()) {
            return new CourseEligibilityResponse("PENDING_PAYMENT", pendingTx.get(0).getOrderCode());
        }

        return new CourseEligibilityResponse("ELIGIBLE", null);
    }
}
