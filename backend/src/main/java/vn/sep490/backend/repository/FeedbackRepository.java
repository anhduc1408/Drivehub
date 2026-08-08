package vn.sep490.backend.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import vn.sep490.backend.entity.Feedback;

import java.util.List;
import java.util.Optional;

@Repository
public interface FeedbackRepository extends JpaRepository<Feedback, Long> {
    Optional<Feedback> findByBooking_BookingId(Long bookingId);
    boolean existsByBooking_BookingId(Long bookingId);

    // Get feedbacks submitted by a specific learner
    List<Feedback> findByLearner_UserIdOrderByCreatedAtDesc(int learnerId);

    // Get all feedbacks for a specific instructor
    List<Feedback> findByInstructor_UserIdOrderByCreatedAtDesc(int instructorId);
}
