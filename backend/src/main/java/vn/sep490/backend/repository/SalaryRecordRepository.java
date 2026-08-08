// c:/Code/DoAn/backend/src/main/java/vn/sep490/backend/repository/SalaryRecordRepository.java
package vn.sep490.backend.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import vn.sep490.backend.entity.SalaryRecord;

@Repository
public interface SalaryRecordRepository extends JpaRepository<SalaryRecord, Long> {
}
