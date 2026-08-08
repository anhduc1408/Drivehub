// c:\Code\DoAn\backend\src\main\java\vn\sep490\backend\repository\ScheduleSwapRepository.java
package vn.sep490.backend.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import vn.sep490.backend.entity.ScheduleSwapRequest;
import vn.sep490.backend.enums.RequestStatus;
import vn.sep490.backend.enums.SwapType;

import java.time.LocalDate;
import java.util.List;

@Repository
public interface ScheduleSwapRepository extends JpaRepository<ScheduleSwapRequest, Long> {

    @Query("SELECT COUNT(s) > 0 FROM ScheduleSwapRequest s " +
           "WHERE s.sender.userId = :senderId " +
           "AND s.swapType = :swapType " +
           "AND s.targetDate = :targetDate " +
           "AND (:timeSlot IS NULL OR s.timeSlot = :timeSlot) " +
           "AND s.status = :status")
    boolean existsPendingRequest(
            @Param("senderId") int senderId,
            @Param("swapType") SwapType swapType,
            @Param("targetDate") LocalDate targetDate,
            @Param("timeSlot") Integer timeSlot,
            @Param("status") RequestStatus status
    );

    @Query("SELECT s FROM ScheduleSwapRequest s WHERE s.sender.userId = :senderId OR s.receiver.userId = :receiverId ORDER BY s.createdAt DESC")
    List<ScheduleSwapRequest> findBySenderUserIdOrReceiverUserIdOrderByCreatedAtDesc(
            @Param("senderId") int senderId,
            @Param("receiverId") int receiverId
    );

    List<ScheduleSwapRequest> findBySenderEmailOrReceiverEmailOrderByCreatedAtDesc(String senderEmail, String receiverEmail);
}
