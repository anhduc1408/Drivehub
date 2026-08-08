package vn.sep490.backend.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import vn.sep490.backend.entity.Booking;
import vn.sep490.backend.enums.AttendanceStatus;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface BookingRepository extends JpaRepository<Booking, Long> {

    boolean existsByLearner_UserIdAndBookingDateAndTimeSlot(Integer learnerId, LocalDate bookingDate, int timeSlot);

    boolean existsByInstructor_UserIdAndBookingDateAndTimeSlot(Integer instructorId, LocalDate bookingDate,
            int timeSlot);

    List<Booking> findByLearner_UserIdAndBookingDateBetween(Integer learnerId, LocalDate startDate, LocalDate endDate);

    List<Booking> findByLearner_UserIdOrderByBookingDateDescTimeSlotDesc(Integer learnerId);

    List<Booking> findByInstructor_UserIdAndBookingDateBetween(Integer instructorId, LocalDate startDate,
            LocalDate endDate);

    @org.springframework.data.jpa.repository.Lock(jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
    @org.springframework.data.jpa.repository.Query("SELECT b FROM Booking b WHERE b.bookingId = :bookingId")
    java.util.Optional<Booking> findByIdWithPessimisticLock(
            @org.springframework.data.repository.query.Param("bookingId") Long bookingId);

    List<Booking> findByStatusAndBookingDateBefore(vn.sep490.backend.enums.BookingStatus status, LocalDate date);

    List<Booking> findByStatus(vn.sep490.backend.enums.BookingStatus status);

    List<Booking> findByBookingDateBetweenAndStatus(LocalDate startDate, LocalDate endDate,
            vn.sep490.backend.enums.BookingStatus status);

    List<Booking> findByBookingDateBetweenAndStatusIn(LocalDate startDate, LocalDate endDate,
            List<vn.sep490.backend.enums.BookingStatus> statuses);

    /** Đếm số buổi theo trạng thái điểm danh của học viên */
    long countByLearner_UserIdAndAttendance(Integer learnerId, AttendanceStatus attendance);

    /**
     * UC 3.3.1.70: Tìm các booking của một timeSlot cụ thể trong ngày cần xử lý email.
     * Query cực kỳ hẹp: chỉ lấy đúng 1 ngày + 1 timeSlot → rất nhanh, không lag.
     * Điều kiện: status=BOOKED, và chưa gửi ít nhất 1 trong 2 loại email.
     */
    @org.springframework.data.jpa.repository.Query(
        "SELECT b FROM Booking b " +
        "WHERE b.bookingDate = :bookingDate " +
        "AND b.timeSlot = :timeSlot " +
        "AND b.status = vn.sep490.backend.enums.BookingStatus.BOOKED " +
        "AND (b.attendanceReminderSent = false OR b.feedbackEmailSent = false)"
    )
    List<Booking> findBookingsForReminderByDateAndSlot(
        @org.springframework.data.repository.query.Param("bookingDate") LocalDate bookingDate,
        @org.springframework.data.repository.query.Param("timeSlot") int timeSlot
    );
    @org.springframework.data.jpa.repository.Query(
        "SELECT b FROM Booking b " +
        "WHERE b.instructor.userId = :instructorId " +
        "AND FUNCTION('MONTH', b.bookingDate) = :month " +
        "AND FUNCTION('YEAR', b.bookingDate) = :year " +
        "AND b.attendance = vn.sep490.backend.enums.AttendanceStatus.PRESENT"
    )
    List<Booking> findPresentBookingsByInstructorAndMonth(
        @org.springframework.data.repository.query.Param("instructorId") Integer instructorId,
        @org.springframework.data.repository.query.Param("month") int month,
        @org.springframework.data.repository.query.Param("year") int year
    );

    /** Lấy booking mới nhất của enrollment (dùng để xác định vehicleType khi submit DAT) */
    java.util.Optional<Booking> findTopByEnrollment_EnrollmentIdOrderByBookingDateDescTimeSlotDesc(
        Long enrollmentId
    );
}


