package vn.sep490.backend.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import vn.sep490.backend.entity.Faq;
import vn.sep490.backend.enums.FaqStatus;

@Repository
public interface FaqRepository extends JpaRepository<Faq, Long> {
    Page<Faq> findAllByStatusAndIsActiveTrue(FaqStatus status, Pageable pageable);
    Page<Faq> findAllByIsActiveTrue(Pageable pageable);
}

