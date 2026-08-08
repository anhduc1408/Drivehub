package vn.sep490.backend.service.impl;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vn.sep490.backend.entity.Otp;
import vn.sep490.backend.enums.OtpStatus;
import vn.sep490.backend.enums.OtpType;
import vn.sep490.backend.exception.AppException;
import vn.sep490.backend.exception.ErrorCode;
import vn.sep490.backend.repository.OtpRepository;
import vn.sep490.backend.repository.UserRepository;
import vn.sep490.backend.service.EmailService;
import vn.sep490.backend.service.OtpService;

import java.time.LocalDateTime;
import java.util.Optional;
import java.util.Random;

@Service
@RequiredArgsConstructor
@Slf4j
public class OtpServiceImpl implements OtpService {

    private final OtpRepository otpRepository;
    private final EmailService emailService;
    private final UserRepository userRepository;

    @Override
    @Transactional
    public void sendOtp(String email) {
        if (userRepository.existsByEmail(email)) {
            throw new AppException(ErrorCode.USER_EXISTED);
        }

        // Disable any previous active OTPs for registration
        Optional<Otp> prevOtp = otpRepository.findByEmailAndStatusAndType(email, OtpStatus.PENDING, OtpType.REGISTER);
        prevOtp.ifPresent(otp -> {
            otp.setStatus(OtpStatus.EXPIRED);
            otpRepository.save(otp);
        });

        String otpCode = String.format("%06d", new Random().nextInt(999999));
        
        Otp otp = Otp.builder()
                .email(email)
                .code(otpCode)
                .type(OtpType.REGISTER)
                .status(OtpStatus.PENDING)
                .expiredAt(LocalDateTime.now().plusMinutes(2))
                .build();
        
        otpRepository.save(otp);
        emailService.sendOtpEmail(email, otpCode);
        log.info("Sent OTP for registration to email: {}", email);
    }

    @Override
    @Transactional
    public void verifyOtp(String email, String otpCode) {
        Otp otp = otpRepository.findByEmailAndCodeAndStatusAndType(email, otpCode, OtpStatus.PENDING, OtpType.REGISTER)
                .orElseThrow(() -> new AppException(ErrorCode.OTP_INVALID));

        if (otp.getExpiredAt().isBefore(LocalDateTime.now())) {
            otp.setStatus(OtpStatus.EXPIRED);
            otpRepository.save(otp);
            throw new AppException(ErrorCode.OTP_EXPIRED);
        }

        otp.setStatus(OtpStatus.VERIFIED);
        otpRepository.save(otp);
    }
}