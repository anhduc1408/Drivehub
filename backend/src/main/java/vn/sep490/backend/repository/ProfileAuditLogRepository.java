package vn.sep490.backend.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import vn.sep490.backend.entity.ProfileAuditLog;

@Repository
public interface ProfileAuditLogRepository extends JpaRepository<ProfileAuditLog, Long> {
    java.util.List<ProfileAuditLog> findByEnrollment_EnrollmentIdOrderByTimestampDesc(Long enrollmentId);
}
