package vn.sep490.backend.config;

import lombok.AccessLevel;
import lombok.RequiredArgsConstructor;
import lombok.experimental.FieldDefaults;
import lombok.experimental.NonFinal;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;
import vn.sep490.backend.repository.RoleRepository;
import vn.sep490.backend.repository.UserRepository;
import vn.sep490.backend.repository.LearnerProfileRepository;
import vn.sep490.backend.repository.CourseRepository;
import vn.sep490.backend.repository.EnrollmentRepository;
import vn.sep490.backend.repository.RegistrationFeePlanRepository;
import vn.sep490.backend.entity.Role;
import vn.sep490.backend.entity.User;
import vn.sep490.backend.entity.LearnerProfile;
import vn.sep490.backend.entity.Course;
import vn.sep490.backend.entity.Enrollment;
import vn.sep490.backend.entity.RegistrationFeePlan;
import vn.sep490.backend.enums.CourseStatus;
import vn.sep490.backend.constant.PredefinedRole;

@Configuration
@RequiredArgsConstructor
@FieldDefaults(level = AccessLevel.PRIVATE, makeFinal = true)
@Slf4j
public class ApplicationInitConfig {
        PasswordEncoder passwordEncoder;

        @NonFinal
        static final String OWNER_EMAIL = "owner@gmail.com";

        @NonFinal
        static final String OWNER_PASSWORD = "12345Aa@";

        @Bean
        ApplicationRunner applicationRunner(
                        UserRepository userRepository,
                        RoleRepository roleRepository,
                        LearnerProfileRepository learnerProfileRepository,
                        CourseRepository courseRepository,
                        EnrollmentRepository enrollmentRepository,
                        RegistrationFeePlanRepository registrationFeePlanRepository,
                        vn.sep490.backend.repository.BookingRepository bookingRepository,
                        vn.sep490.backend.repository.InstructorProfileRepository instructorProfileRepository,
                        vn.sep490.backend.repository.LearningLocationRepository learningLocationRepository) {

                return args -> {
                        java.util.regex.Pattern bcryptPattern = java.util.regex.Pattern.compile("^\\$2[ayb]\\$.{56}$");

                        if (!userRepository.existsByEmail(OWNER_EMAIL)) {
                                roleRepository.save(Role.builder()
                                                .name(PredefinedRole.USER_ROLE)
                                                .description("User role")
                                                .build());

                                roleRepository.save(Role.builder()
                                                .name(PredefinedRole.MANAGER_ROLE)
                                                .description("Manager role")
                                                .build());

                                roleRepository.save(Role.builder()
                                                .name(PredefinedRole.INSTRUCTOR_ROLE)
                                                .description("Instructor role")
                                                .build());

                                roleRepository.save(Role.builder()
                                                .name(PredefinedRole.SALE_ROLE)
                                                .description("Sale role")
                                                .build());

                                roleRepository.save(Role.builder()
                                                .name(PredefinedRole.LEARNER_ROLE)
                                                .description("Learner role")
                                                .build());

                                Role ownerRole = roleRepository.save(Role.builder()
                                                .name(PredefinedRole.OWNER_ROLE)
                                                .description("Owner role")
                                                .build());

                                User owner = User.builder()
                                                .email(OWNER_EMAIL)
                                                .phone("0000000000") // ensure not null fields
                                                .password(passwordEncoder.encode(OWNER_PASSWORD))
                                                .roles(new java.util.HashSet<>(java.util.Set.of(ownerRole)))
                                                .build();

                                userRepository.save(owner);
                                log.warn(
                                                "owner has been created with default email:'owner@gamil.com', password: '12345Aa@', please change it");
                        }

                        // Seed LearnerProfile and LEARNER role for owner if missing
                        userRepository.findByEmail(OWNER_EMAIL).ifPresent(owner -> {
                                Role learnerRole = roleRepository.findById(PredefinedRole.LEARNER_ROLE).orElse(null);
                                if (learnerRole != null) {
                                        boolean hasLearnerRole = owner.getRoles().stream()
                                                        .anyMatch(r -> r.getName().equals(PredefinedRole.LEARNER_ROLE));
                                        if (!hasLearnerRole) {
                                                owner.getRoles().add(learnerRole);
                                                userRepository.save(owner);
                                                log.info("Assigned LEARNER role to owner@gmail.com");
                                        }
                                }
                                if (!learnerProfileRepository.findByUser_UserId(owner.getUserId()).isPresent()) {
                                        LearnerProfile profile = LearnerProfile.builder()
                                                        .user(owner)
                                                        .cccdNumber("123456789012")
                                                        .isDatCompleted(false)
                                                        .practiceQuota(40)
                                                        .usedSlots(0)
                                                        .build();
                                        learnerProfileRepository.save(profile);
                                        log.info("Seeded LearnerProfile for owner@gmail.com");
                                }
                        });

                        // Seed LearnerProfile, Registration, and Fee Plans for anhduc140804@gmail.com
                        String targetEmail = "anhduc140804@gmail.com";
                        if (!userRepository.existsByEmail(targetEmail)) {
                                Role learnerRole = roleRepository.findById(PredefinedRole.LEARNER_ROLE)
                                                .orElseThrow(() -> new RuntimeException("Role LEARNER not found"));

                                User learner = User.builder()
                                                .email(targetEmail)
                                                .fullName("Anh Đức")
                                                .phone("0987654321")
                                                .password(passwordEncoder.encode("12345Aa@"))
                                                .roles(new java.util.HashSet<>(java.util.Set.of(learnerRole)))
                                                .build();

                                learner = userRepository.save(learner);
                                log.info("Created user anhduc140804@gmail.com");
                        }

                        userRepository.findByEmail(targetEmail).ifPresent(learner -> {
                                // Assign role LEARNER if missing
                                Role learnerRole = roleRepository.findById(PredefinedRole.LEARNER_ROLE).orElse(null);
                                if (learnerRole != null) {
                                        boolean hasLearnerRole = learner.getRoles().stream()
                                                        .anyMatch(r -> r.getName().equals(PredefinedRole.LEARNER_ROLE));
                                        if (!hasLearnerRole) {
                                                learner.getRoles().add(learnerRole);
                                                userRepository.save(learner);
                                                log.info("Assigned LEARNER role to anhduc140804@gmail.com");
                                        }
                                }

                                // Create LearnerProfile if missing
                                if (!learnerProfileRepository.findByUser_UserId(learner.getUserId()).isPresent()) {
                                        LearnerProfile profile = LearnerProfile.builder()
                                                        .user(learner)
                                                        .cccdNumber("012345678901")
                                                        .isDatCompleted(false)
                                                        .practiceQuota(40)
                                                        .usedSlots(0)
                                                        .build();
                                        learnerProfileRepository.save(profile);
                                        log.info("Seeded LearnerProfile for anhduc140804@gmail.com");
                                }

                                // Check if registration exists for this learner
                                java.util.List<Enrollment> regs = enrollmentRepository
                                                .findByLearner_UserId(learner.getUserId());
                                if (regs.isEmpty()) {
                                        // Find any published course, or create one if none exists
                                        Course course = courseRepository.findAll().stream()
                                                        .filter(c -> c.getStatus() == CourseStatus.PUBLISHED
                                                                        && c.getLiveCourse() == null)
                                                        .findFirst()
                                                        .orElseGet(() -> {
                                                                Course c = Course.builder()
                                                                                .name("Khóa học hạng B2")
                                                                                .description("Khóa học thực hành lái xe hạng B2 tiêu chuẩn")
                                                                                .content("Chi tiết nội dung đào tạo B2")
                                                                                .duration("3 tháng")
                                                                                .totalCost(new java.math.BigDecimal(
                                                                                                "15000000"))
                                                                                .status(CourseStatus.PUBLISHED)
                                                                                .category(vn.sep490.backend.enums.CourseCategory.B)
                                                                                .build();
                                                                return courseRepository.save(c);
                                                        });

                                        Enrollment reg = Enrollment.builder()
                                                        .learner(learner)
                                                        .course(course)
                                                        .paymentPlanType(
                                                                        vn.sep490.backend.enums.PaymentPlanType.INSTALLMENT)
                                                        .firstPaymentDate(java.time.LocalDate.now())
                                                        .category(course.getCategory() != null ? course.getCategory() : vn.sep490.backend.enums.CourseCategory.B)
                                                        .build();

                                        reg = enrollmentRepository.save(reg);
                                        log.info("Created Registration for anhduc140804@gmail.com with course: {}",
                                                        course.getName());

                                        // Create tuition fee plans (các đợt nộp tiền)
                                        RegistrationFeePlan plan1 = RegistrationFeePlan.builder()
                                                        .enrollment(reg)
                                                        .name("Học phí Đợt 1")
                                                        .amount(new java.math.BigDecimal("5000000"))
                                                        .balanceDue(new java.math.BigDecimal("5000000"))
                                                        .dueDate(java.time.LocalDate.now().plusWeeks(1))
                                                        .paymented(false)
                                                        .submission(1)
                                                        .build();

                                        RegistrationFeePlan plan2 = RegistrationFeePlan.builder()
                                                        .enrollment(reg)
                                                        .name("Học phí Đợt 2")
                                                        .amount(new java.math.BigDecimal("5000000"))
                                                        .balanceDue(new java.math.BigDecimal("5000000"))
                                                        .dueDate(java.time.LocalDate.now().plusMonths(1))
                                                        .paymented(false)
                                                        .submission(2)
                                                        .build();

                                        RegistrationFeePlan plan3 = RegistrationFeePlan.builder()
                                                        .enrollment(reg)
                                                        .name("Học phí Đợt 3")
                                                        .amount(new java.math.BigDecimal("5000000"))
                                                        .balanceDue(new java.math.BigDecimal("5000000"))
                                                        .dueDate(java.time.LocalDate.now().plusMonths(2))
                                                        .paymented(false)
                                                        .submission(3)
                                                        .build();

                                        registrationFeePlanRepository.save(plan1);
                                        registrationFeePlanRepository.save(plan2);
                                        registrationFeePlanRepository.save(plan3);
                                        log.info("Seeded 3 RegistrationFeePlans for anhduc140804@gmail.com");
                                }
                        });

                        // Seed instructor@gmail.com and past bookings for testing
                        String instructorEmail = "instructor@gmail.com";
                        if (!userRepository.existsByEmail(instructorEmail)) {
                                Role instructorRole = roleRepository.findById(PredefinedRole.INSTRUCTOR_ROLE)
                                                .orElseThrow(() -> new RuntimeException("Role INSTRUCTOR not found"));

                                User instructor = User.builder()
                                                .email(instructorEmail)
                                                .fullName("Thầy Hoàng")
                                                .phone("0987654322")
                                                .password(passwordEncoder.encode("12345Aa@"))
                                                .roles(new java.util.HashSet<>(java.util.Set.of(instructorRole)))
                                                .build();

                                userRepository.save(instructor);
                                log.info("Created user instructor@gmail.com");
                        }

                        userRepository.findByEmail(instructorEmail).ifPresent(instructor -> {
                                Role instructorRole = roleRepository.findById(PredefinedRole.INSTRUCTOR_ROLE)
                                                .orElse(null);
                                if (instructorRole != null) {
                                        boolean hasInstructorRole = instructor.getRoles().stream()
                                                        .anyMatch(r -> r.getName()
                                                                        .equals(PredefinedRole.INSTRUCTOR_ROLE));
                                        if (!hasInstructorRole) {
                                                instructor.getRoles().add(instructorRole);
                                                userRepository.save(instructor);
                                                log.info("Assigned INSTRUCTOR role to instructor@gmail.com");
                                        }
                                }

                                vn.sep490.backend.entity.LearningLocation location = learningLocationRepository
                                                .findAll().stream().findFirst().orElseGet(() -> {
                                                        vn.sep490.backend.entity.LearningLocation loc = vn.sep490.backend.entity.LearningLocation
                                                                        .builder()
                                                                        .areaName("Khu vực Hà Nội")
                                                                        .yardName("Sân tập Nhổn")
                                                                        .address("Nhổn, Bắc Từ Liêm, Hà Nội")
                                                                        .googleMapUrl("https://maps.google.com")
                                                                        .morningShift("07:00 - 12:00")
                                                                        .afternoonShift("13:00 - 18:00")
                                                                        .build();
                                                        return learningLocationRepository.save(loc);
                                                });

                                Course course = courseRepository.findAll().stream().findFirst().orElse(null);

                                if (!instructorProfileRepository.findByUser_UserId(instructor.getUserId())
                                                .isPresent()) {
                                        vn.sep490.backend.entity.InstructorProfile profile = vn.sep490.backend.entity.InstructorProfile
                                                        .builder()
                                                        .user(instructor)
                                                        .learningLocation(location)
                                                        .course(course)
                                                        .build();
                                        instructorProfileRepository.save(profile);
                                        log.info("Seeded InstructorProfile for instructor@gmail.com");
                                }
                        });

                        // Seed past bookings for testing
                        userRepository.findByEmail("anhduc140804@gmail.com").ifPresent(learner -> {
                                userRepository.findByEmail(instructorEmail).ifPresent(instructor -> {
                                        java.time.LocalDate yesterday = java.time.LocalDate.now().minusDays(1);
                                        java.time.LocalDate today = java.time.LocalDate.now();

                                        // Booking 1: Yesterday Ca 2 (8-9h)
                                        if (!bookingRepository.findByInstructor_UserIdAndBookingDateBetween(
                                                        instructor.getUserId(), yesterday, yesterday).stream()
                                                        .anyMatch(b -> b.getTimeSlot() == 2)) {
                                                vn.sep490.backend.entity.Booking b1 = vn.sep490.backend.entity.Booking
                                                                .builder()
                                                                .learner(learner)
                                                                .instructor(instructor)
                                                                .bookingDate(yesterday)
                                                                .timeSlot(2)
                                                                .status(vn.sep490.backend.enums.BookingStatus.BOOKED)
                                                                .attendance(vn.sep490.backend.enums.AttendanceStatus.PENDING)
                                                                .build();
                                                bookingRepository.save(b1);
                                                log.info("Seeded past booking b1 for yesterday Ca 2");
                                        }

                                        // Booking 2: Yesterday Ca 8 (14-15h)
                                        if (!bookingRepository.findByInstructor_UserIdAndBookingDateBetween(
                                                        instructor.getUserId(), yesterday, yesterday).stream()
                                                        .anyMatch(b -> b.getTimeSlot() == 8)) {
                                                vn.sep490.backend.entity.Booking b2 = vn.sep490.backend.entity.Booking
                                                                .builder()
                                                                .learner(learner)
                                                                .instructor(instructor)
                                                                .bookingDate(yesterday)
                                                                .timeSlot(8)
                                                                .status(vn.sep490.backend.enums.BookingStatus.BOOKED)
                                                                .attendance(vn.sep490.backend.enums.AttendanceStatus.PENDING)
                                                                .build();
                                                bookingRepository.save(b2);
                                                log.info("Seeded past booking b2 for yesterday Ca 8");
                                        }

                                        // Booking 3: Today Ca 1 (7-8h)
                                        if (!bookingRepository.findByInstructor_UserIdAndBookingDateBetween(
                                                        instructor.getUserId(), today, today).stream()
                                                        .anyMatch(b -> b.getTimeSlot() == 1)) {
                                                vn.sep490.backend.entity.Booking b3 = vn.sep490.backend.entity.Booking
                                                                .builder()
                                                                .learner(learner)
                                                                .instructor(instructor)
                                                                .bookingDate(today)
                                                                .timeSlot(1)
                                                                .status(vn.sep490.backend.enums.BookingStatus.BOOKED)
                                                                .attendance(vn.sep490.backend.enums.AttendanceStatus.PENDING)
                                                                .build();
                                                bookingRepository.save(b3);
                                                log.info("Seeded past booking b3 for today Ca 1");
                                        }
                                });
                        });

                        log.info("Application initialization completed .....");
                };
        }
}