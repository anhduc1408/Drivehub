// c:\Code\DoAn\backend\src\main\java\vn\sep490\backend\entity\ScheduleSwapRequest.java
package vn.sep490.backend.entity;

import jakarta.persistence.*;
import lombok.*;
import vn.sep490.backend.enums.RequestStatus;
import vn.sep490.backend.enums.SwapType;

import java.time.LocalDate;

@Entity
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
@Table(name = "schedule_swap_requests")
public class ScheduleSwapRequest extends AuditModel {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "swap_request_id")
    private Long swapRequestId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "sender_id", nullable = false)
    private User sender;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "receiver_id", nullable = false)
    private User receiver;

    @Enumerated(EnumType.STRING)
    @Column(name = "swap_type", nullable = false, length = 20)
    private SwapType swapType;

    @Column(name = "target_date", nullable = false)
    private LocalDate targetDate;

    @Column(name = "time_slot")
    private Integer timeSlot;

    @Column(name = "note", length = 255)
    private String note;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 20)
    @Builder.Default
    private RequestStatus status = RequestStatus.PENDING;
}
