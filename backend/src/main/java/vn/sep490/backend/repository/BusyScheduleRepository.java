package vn.sep490.backend.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import vn.sep490.backend.entity.BusySchedule;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface BusyScheduleRepository extends JpaRepository<BusySchedule, Long> {
    
    List<BusySchedule> findByInstructor_UserIdAndScheduleDateBetween(Integer instructorId, LocalDate startDate, LocalDate endDate);

    java.util.Optional<BusySchedule> findByInstructor_UserIdAndScheduleDateAndTimeSlot(Integer instructorId, LocalDate scheduleDate, int timeSlot);

    boolean existsByInstructor_UserIdAndScheduleDateAndTimeSlot(Integer instructorId, LocalDate scheduleDate, int timeSlot);
}
