package vn.sep490.backend.entity;

import jakarta.persistence.*;
import lombok.*;
import lombok.experimental.SuperBuilder;

import java.time.LocalDate;

@Entity
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Table(name = "busy_schedules")
public class BusySchedule extends AuditModel {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "busy_schedule_id")
    private Long busyScheduleId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "instructor_id", referencedColumnName = "user_id", nullable = false)
    private User instructor;

    @Column(name = "schedule_date", nullable = false)
    private LocalDate scheduleDate;

    // Giữ nguyên kiểu int theo thống nhất của team bạn (VD: 8 = 7h-8h)
    @Column(name = "time_slot", nullable = false)
    private int timeSlot;
}