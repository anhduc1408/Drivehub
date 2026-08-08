package vn.sep490.backend.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import vn.sep490.backend.entity.SystemHoliday;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface SystemHolidayRepository extends JpaRepository<SystemHoliday, Long> {
    
    @Query("SELECT h FROM SystemHoliday h WHERE h.startDate <= :endDate AND h.endDate >= :startDate")
    List<SystemHoliday> findOverlappingHolidays(@Param("startDate") LocalDate startDate, @Param("endDate") LocalDate endDate);

    Page<SystemHoliday> findAllByIsActiveTrue(Pageable pageable);

    Optional<SystemHoliday> findBySystemHolidayIdAndIsActiveTrue(Long systemHolidayId);

    boolean existsByTitleAndIsActiveTrue(String title);
}
