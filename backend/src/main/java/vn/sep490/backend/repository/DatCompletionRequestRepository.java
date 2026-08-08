// c:/Code/DoAn/backend/src/main/java/vn/sep490/backend/repository/DatCompletionRequestRepository.java
package vn.sep490.backend.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import vn.sep490.backend.entity.DatCompletionRequest;
import vn.sep490.backend.enums.RequestStatus;

import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;

@Repository
public interface DatCompletionRequestRepository extends JpaRepository<DatCompletionRequest, Long> {
    
    List<DatCompletionRequest> findByInstructor_UserId(int instructorId);
    
    Page<DatCompletionRequest> findByInstructor_UserIdOrderByCreatedAtDesc(int instructorId, Pageable pageable);

    Optional<DatCompletionRequest> findByEnrollment_EnrollmentIdAndStatus(Long enrollmentId, RequestStatus status);

    boolean existsByEnrollment_EnrollmentIdAndStatusIn(Long enrollmentId, List<RequestStatus> statuses);

    @Query("SELECT r FROM DatCompletionRequest r WHERE " +
           "(:search IS NULL OR " +
           "LOWER(r.learner.fullName) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           "LOWER(r.learner.email) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           "LOWER(r.learner.phone) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           "LOWER(r.instructor.fullName) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           "LOWER(r.instructor.email) LIKE LOWER(CONCAT('%', :search, '%')) OR " +
           "LOWER(r.instructor.phone) LIKE LOWER(CONCAT('%', :search, '%'))) AND " +
           "(:status IS NULL OR r.status = :status)")
    Page<DatCompletionRequest> searchRequests(
            @Param("search") String search,
            @Param("status") RequestStatus status,
            Pageable pageable);
    @Query("SELECT r FROM DatCompletionRequest r WHERE r.instructor.userId = :instructorId " +
           "AND r.status = vn.sep490.backend.enums.RequestStatus.APPROVED " +
           "AND FUNCTION('MONTH', r.approvedAt) = :month " +
           "AND FUNCTION('YEAR', r.approvedAt) = :year")
    List<DatCompletionRequest> findApprovedByInstructorAndMonth(
            @Param("instructorId") Integer instructorId,
            @Param("month") int month,
            @Param("year") int year);
}
