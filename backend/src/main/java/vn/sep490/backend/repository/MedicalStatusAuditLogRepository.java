// d:\SE_GRA_ELE\drivehub\backend\src\main\java\vn\sep490\backend\repository\MedicalStatusAuditLogRepository.java
package vn.sep490.backend.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import vn.sep490.backend.entity.MedicalStatusAuditLog;

@Repository
public interface MedicalStatusAuditLogRepository extends JpaRepository<MedicalStatusAuditLog, Long> {
}
