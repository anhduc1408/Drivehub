package vn.sep490.backend.repository;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import vn.sep490.backend.entity.SystemRule;

import java.util.Optional;

@Repository
public interface SystemRuleRepository extends JpaRepository<SystemRule, Long> {
    Optional<SystemRule> findByCodeAndIsActiveTrue(String code);
    Optional<SystemRule> findBySystemRuleIdAndIsActiveTrue(Long systemRuleId);
    Page<SystemRule> findAllByIsActiveTrue(Pageable pageable);
    boolean existsByCodeAndIsActiveTrue(String code);
}

