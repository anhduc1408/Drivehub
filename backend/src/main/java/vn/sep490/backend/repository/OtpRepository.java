package vn.sep490.backend.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import vn.sep490.backend.entity.Otp;
import vn.sep490.backend.enums.OtpStatus;
import vn.sep490.backend.enums.OtpType;

import java.util.Optional;

@Repository
public interface OtpRepository extends JpaRepository<Otp, Long> {
    Optional<Otp> findByEmailAndCodeAndStatusAndType(String email, String code, OtpStatus status, OtpType type);
    
    Optional<Otp> findByEmailAndStatusAndType(String email, OtpStatus status, OtpType type);
}