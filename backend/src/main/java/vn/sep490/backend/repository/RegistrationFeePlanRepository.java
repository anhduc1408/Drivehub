package vn.sep490.backend.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import vn.sep490.backend.entity.RegistrationFeePlan;

import java.util.List;

@Repository
public interface RegistrationFeePlanRepository extends JpaRepository<RegistrationFeePlan, Long> {
    List<RegistrationFeePlan> findByEnrollment_EnrollmentIdOrderBySubmissionAsc(Long enrollmentId);

    @org.springframework.data.jpa.repository.Lock(jakarta.persistence.LockModeType.PESSIMISTIC_WRITE)
    @org.springframework.data.jpa.repository.Query("SELECT r FROM RegistrationFeePlan r WHERE r.registrationFeePlanId = :id")
    java.util.Optional<RegistrationFeePlan> findByIdForUpdate(@org.springframework.data.repository.query.Param("id") Long id);
}
