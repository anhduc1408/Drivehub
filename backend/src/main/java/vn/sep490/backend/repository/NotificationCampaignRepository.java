package vn.sep490.backend.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import vn.sep490.backend.entity.NotificationCampaign;

@Repository
public interface NotificationCampaignRepository extends JpaRepository<NotificationCampaign, Long> {
    Page<NotificationCampaign> findAllByOrderByCreatedAtDesc(Pageable pageable);
}
