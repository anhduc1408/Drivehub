package vn.sep490.backend.service.impl;

import com.nimbusds.jose.*;
import com.nimbusds.jose.crypto.MACSigner;
import com.nimbusds.jose.crypto.MACVerifier;
import com.nimbusds.jwt.JWTClaimsSet;
import com.nimbusds.jwt.SignedJWT;
import lombok.RequiredArgsConstructor;
import lombok.experimental.NonFinal;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestTemplate;
import vn.sep490.backend.dto.request.GoogleLoginRequest;
import vn.sep490.backend.dto.request.AuthenticationRequest;
import vn.sep490.backend.dto.request.IntrospectRequest;
import vn.sep490.backend.dto.request.LogoutRequest;
import vn.sep490.backend.dto.request.RefreshRequest;
import vn.sep490.backend.dto.request.ForgotPasswordRequest;
import vn.sep490.backend.dto.request.ResetPasswordRequest;
import vn.sep490.backend.dto.response.AuthenticationResponse;
import vn.sep490.backend.dto.response.GoogleTokenPayload;
import vn.sep490.backend.dto.response.IntrospectResponse;
import vn.sep490.backend.entity.InvalidToken;
import vn.sep490.backend.entity.User;
import vn.sep490.backend.enums.UserStatus;
import vn.sep490.backend.exception.AppException;
import vn.sep490.backend.exception.ErrorCode;
import vn.sep490.backend.repository.InvalidTokenRepository;
import vn.sep490.backend.repository.UserRepository;
import org.springframework.cache.CacheManager;
import vn.sep490.backend.service.AuthenticationService;
import vn.sep490.backend.service.EmailService;

import java.text.ParseException;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Date;
import java.util.StringJoiner;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Slf4j
public class AuthenticationServiceImpl implements AuthenticationService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final InvalidTokenRepository invalidTokenRepository;
    private final EmailService emailService;
    private final CacheManager cacheManager;

    @NonFinal
    @Value("${jwt.signerKey}")
    private String SIGNER_KEY;

    @NonFinal
    @Value("${app.frontend.url:http://localhost:5173}")
    private String frontendUrl;

    @NonFinal
    @Value("${app.google.client-id}")
    private String googleClientId;

    @Override
    public AuthenticationResponse authenticate(AuthenticationRequest authenticationRequest) {
        User user = userRepository.findByEmail(authenticationRequest.getEmail())
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));

        if (user.getStatus() == UserStatus.INACTIVE) {
            throw new AppException(ErrorCode.USER_INACTIVE);
        }

        boolean authenticated = passwordEncoder.matches(authenticationRequest.getPassword(), user.getPassword());
        if(!authenticated){
            throw new AppException(ErrorCode.UNAUTHENTICATED);
        }

        String accessToken = generateAccessToken(user);
        String refreshToken = generateRefreshToken(user);

        var roles = user.getRoles() != null ? user.getRoles().stream().map(vn.sep490.backend.entity.Role::getName).toList() : java.util.Collections.<String>emptyList();

        return AuthenticationResponse.builder()
                .accessToken(accessToken)
                .refreshToken(refreshToken)
                .authenticated(true)
                .roles(roles)
                .build();
    }

    @Override
    public AuthenticationResponse authenticateGoogle(GoogleLoginRequest request) {
        String tokenVerificationUrl = "https://oauth2.googleapis.com/tokeninfo?id_token=" + request.getIdToken();
        RestTemplate restTemplate = new RestTemplate();
        GoogleTokenPayload payload;
        try {
            payload = restTemplate.getForObject(tokenVerificationUrl, GoogleTokenPayload.class);
        } catch (Exception e) {
            log.error("Failed to verify Google token", e);
            throw new AppException(ErrorCode.UNAUTHENTICATED);
        }

        if (payload == null || payload.getEmail() == null) {
            log.error("Invalid Google token payload");
            throw new AppException(ErrorCode.UNAUTHENTICATED);
        }

        // Verify audience matches our Client ID
        if (!googleClientId.equals(payload.getAud())) {
            log.error("Google token audience mismatch. Expected: {}, Got: {}", googleClientId, payload.getAud());
            throw new AppException(ErrorCode.UNAUTHENTICATED);
        }

        // Verify issuer
        if (payload.getIss() == null || !payload.getIss().contains("accounts.google.com")) {
            log.error("Google token issuer mismatch: {}", payload.getIss());
            throw new AppException(ErrorCode.UNAUTHENTICATED);
        }

        String email = payload.getEmail();
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_REGISTERED_YET));

        if (user.getStatus() == UserStatus.INACTIVE) {
            throw new AppException(ErrorCode.USER_INACTIVE);
        }

        // Generate application tokens
        String accessToken = generateAccessToken(user);
        String refreshToken = generateRefreshToken(user);

        var roles = user.getRoles() != null 
                ? user.getRoles().stream().map(vn.sep490.backend.entity.Role::getName).toList() 
                : java.util.Collections.<String>emptyList();

        return AuthenticationResponse.builder()
                .accessToken(accessToken)
                .refreshToken(refreshToken)
                .authenticated(true)
                .roles(roles)
                .build();
    }

    @Override
    public void logout(LogoutRequest logoutRequest) {
        try {
            var signedAccessToken = verifyAccessToken(logoutRequest.getAccessToken());
            var signedRefreshToken = verifyRefreshToken(logoutRequest.getRefreshToken());

            String jtiAccessToken = signedAccessToken.getJWTClaimsSet().getJWTID();
            String jtiRefreshToken = signedRefreshToken.getJWTClaimsSet().getJWTID();

            Date accessTokenExpiry = signedAccessToken.getJWTClaimsSet().getExpirationTime();
            Date refreshTokenExpiry = signedRefreshToken.getJWTClaimsSet().getExpirationTime();

            InvalidToken invalidAccessToken = InvalidToken.builder()
                    .id(jtiAccessToken)
                    .expiryTime(accessTokenExpiry)
                    .build();
            
            InvalidToken invalidRefreshToken = InvalidToken.builder()
                    .id(jtiRefreshToken)
                    .expiryTime(refreshTokenExpiry)
                    .build();

            invalidTokenRepository.save(invalidAccessToken);
            invalidTokenRepository.save(invalidRefreshToken);

            var tokenCache = cacheManager.getCache("blacklistedTokens");
            if (tokenCache != null) {
                tokenCache.evict(jtiAccessToken);
                tokenCache.evict(jtiRefreshToken);
            }

            log.info("Successfully invalidated tokens.");

        } catch (Exception e) {
            log.error("Cannot logout user", e);
            throw new AppException(ErrorCode.UNAUTHENTICATED);
        }
    }

    @Override
    public AuthenticationResponse refreshToken(RefreshRequest refreshRequest) throws ParseException, JOSEException {
        var signedJWT = verifyRefreshToken(refreshRequest.getRefreshToken());

        if(new Date(Instant.now().plus(1, ChronoUnit.HOURS).toEpochMilli()).after(signedJWT.getJWTClaimsSet().getExpirationTime())){
            throw new AppException(ErrorCode.UNAUTHENTICATED);
        }

        String email = signedJWT.getJWTClaimsSet().getSubject();
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));

        String accessToken = generateAccessToken(user);

        var roles = user.getRoles() != null ? user.getRoles().stream().map(vn.sep490.backend.entity.Role::getName).toList() : java.util.Collections.<String>emptyList();

        return AuthenticationResponse.builder()
                .accessToken(accessToken)
                .refreshToken(refreshRequest.getRefreshToken())
                .authenticated(true)
                .roles(roles)
                .build();
    }

    @Override
    public IntrospectResponse introspect(IntrospectRequest introspectRequest) {
        String accessToken = introspectRequest.getAccessToken();
        boolean isValidToken = true;
        try {
            verifyAccessToken(accessToken);
        } catch (Exception e) {
            isValidToken = false;
        }
        return IntrospectResponse.builder()
                .isValid(isValidToken)
                .build();
    }

    @Override
    public void forgotPassword(ForgotPasswordRequest request) {
        User user = userRepository.findByEmail(request.getEmail())
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));

        String resetToken = generateResetToken(user);
        String resetLink = frontendUrl + "/reset-password?token=" + resetToken;

        emailService.sendResetPasswordEmail(user.getEmail(), resetLink);
    }

    @Override
    public void resetPassword(ResetPasswordRequest request) {
        if (!request.getNewPassword().equals(request.getConfirmPassword())) {
            throw new AppException(ErrorCode.PASSWORD_NOT_MATCH);
        }

        try {
            SignedJWT signedJWT = verifyResetToken(request.getToken());
            String email = signedJWT.getJWTClaimsSet().getSubject();

            User user = userRepository.findByEmail(email)
                    .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));

            user.setPassword(passwordEncoder.encode(request.getNewPassword()));
            userRepository.save(user);

            // Invalidate the token after using
            InvalidToken invalidToken = InvalidToken.builder()
                    .id(signedJWT.getJWTClaimsSet().getJWTID())
                    .expiryTime(signedJWT.getJWTClaimsSet().getExpirationTime())
                    .build();
            invalidTokenRepository.save(invalidToken);

            var tokenCache = cacheManager.getCache("blacklistedTokens");
            if (tokenCache != null) {
                tokenCache.evict(signedJWT.getJWTClaimsSet().getJWTID());
            }
            var userCache = cacheManager.getCache("users");
            if (userCache != null) {
                userCache.evict(user.getEmail());
            }

        } catch (ParseException | JOSEException e) {
            throw new AppException(ErrorCode.UNAUTHENTICATED);
        }
    }

    private SignedJWT verifyAccessToken(String accessToken) throws JOSEException, ParseException {
        if (accessToken == null || accessToken.isBlank()) {
            throw new AppException(ErrorCode.UNAUTHENTICATED);
        }
        JWSVerifier verifier = new MACVerifier(SIGNER_KEY.getBytes());
        SignedJWT signedJWT = SignedJWT.parse(accessToken);
        var verified = signedJWT.verify(verifier);

        Date expirationTime = signedJWT.getJWTClaimsSet().getExpirationTime();

        if(signedJWT.getJWTClaimsSet().getClaim("scope").toString().length() < 6  ){
            throw new AppException(ErrorCode.INVALID_KEY); // Or invalid token
        }

        if(!verified && expirationTime.after(new Date())){
            throw new AppException(ErrorCode.INVALID_KEY);
        }

        if (invalidTokenRepository.existsById(signedJWT.getJWTClaimsSet().getJWTID())) {
            throw new AppException(ErrorCode.UNAUTHENTICATED);
        }

        return signedJWT;
    }

    private SignedJWT verifyRefreshToken(String refreshToken) throws JOSEException, ParseException {
        if (refreshToken == null || refreshToken.isBlank()) {
            throw new AppException(ErrorCode.UNAUTHENTICATED);
        }
        JWSVerifier verifier = new MACVerifier(SIGNER_KEY.getBytes());
        SignedJWT signedJWT = SignedJWT.parse(refreshToken);
        Date expiryTime = signedJWT.getJWTClaimsSet().getExpirationTime();
        var verified = signedJWT.verify(verifier);

        if(signedJWT.getJWTClaimsSet().getClaim("scope").toString().length() > 6  ){
            throw new AppException(ErrorCode.INVALID_KEY);
        }

        if(!verified && expiryTime.after(new Date())){
            throw  new AppException(ErrorCode.UNAUTHENTICATED);
        }

        if (invalidTokenRepository.existsById(signedJWT.getJWTClaimsSet().getJWTID())) {
            throw new AppException(ErrorCode.UNAUTHENTICATED);
        }

        String email = signedJWT.getJWTClaimsSet().getSubject();
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new AppException(ErrorCode.USER_NOT_EXISTED));
        if (user.getStatus() == UserStatus.INACTIVE) {
            throw new AppException(ErrorCode.USER_INACTIVE);
        }

        return signedJWT;
    }

    private String generateAccessToken(User user) {
        JWSHeader header = new JWSHeader(JWSAlgorithm.HS512);

        JWTClaimsSet jwtClaimsSet = new JWTClaimsSet.Builder()
                .subject(user.getEmail())
                .issueTime(new Date())
                .issuer("sep490.vn")
                .expirationTime(new Date(Instant.now().plus(1, ChronoUnit.HOURS).toEpochMilli()))
                .jwtID(UUID.randomUUID().toString())
                .claim("scope", buildScope(user))
                .claim("userId", user.getUserId())
                .build();

        Payload payload = new Payload(jwtClaimsSet.toJSONObject());
        JWSObject jwsObject = new JWSObject(header, payload);

        try{
            jwsObject.sign(new MACSigner(SIGNER_KEY));
            return jwsObject.serialize();
        } catch (JOSEException e) {
            log.error("Cannot create access token", e);
            throw new RuntimeException(e);
        }
    }

    private String generateRefreshToken(User user) {
        JWSHeader header = new JWSHeader(JWSAlgorithm.HS512);

        JWTClaimsSet jwtClaimsSet = new JWTClaimsSet.Builder()
                .subject(user.getEmail())
                .issueTime(new Date())
                .issuer("sep490.vn")
                .expirationTime(new Date(Instant.now().plus(14, ChronoUnit.DAYS).toEpochMilli()))
                .jwtID(UUID.randomUUID().toString())
                .claim("scope","")
                .claim("userId", user.getUserId())
                .build();

        Payload payload = new Payload(jwtClaimsSet.toJSONObject());
        JWSObject jwsObject = new JWSObject(header,payload);

        try {
            jwsObject.sign(new MACSigner(SIGNER_KEY));
            return jwsObject.serialize();
        } catch (Exception e) {
            log.error("Cannot create refresh token", e);
            throw new RuntimeException(e);
        }
    }

    private String generateResetToken(User user) {
        JWSHeader header = new JWSHeader(JWSAlgorithm.HS512);

        JWTClaimsSet jwtClaimsSet = new JWTClaimsSet.Builder()
                .subject(user.getEmail())
                .issueTime(new Date())
                .issuer("sep490.vn")
                .expirationTime(new Date(Instant.now().plus(15, ChronoUnit.MINUTES).toEpochMilli()))
                .jwtID(UUID.randomUUID().toString())
                .build();

        Payload payload = new Payload(jwtClaimsSet.toJSONObject());
        JWSObject jwsObject = new JWSObject(header,payload);

        try {
            jwsObject.sign(new MACSigner(SIGNER_KEY));
            return jwsObject.serialize();
        } catch (Exception e) {
            log.error("Cannot create reset token", e);
            throw new RuntimeException(e);
        }
    }

    private SignedJWT verifyResetToken(String token) throws JOSEException, ParseException {
        if (token == null || token.isBlank()) {
            throw new AppException(ErrorCode.UNAUTHENTICATED);
        }
        JWSVerifier verifier = new MACVerifier(SIGNER_KEY.getBytes());
        SignedJWT signedJWT = SignedJWT.parse(token);
        Date expiryTime = signedJWT.getJWTClaimsSet().getExpirationTime();
        var verified = signedJWT.verify(verifier);

        if(!verified || expiryTime.before(new Date())){
            throw  new AppException(ErrorCode.UNAUTHENTICATED);
        }

        if (invalidTokenRepository.existsById(signedJWT.getJWTClaimsSet().getJWTID())) {
            throw new AppException(ErrorCode.UNAUTHENTICATED);
        }

        return signedJWT;
    }

    private Object buildScope(User user) {
        StringJoiner stringJoiner = new StringJoiner(" ");
        if(user.getRoles() != null && !user.getRoles().isEmpty()){
            user.getRoles().forEach(role -> {
                stringJoiner.add("ROLE_" + role.getName());
                if(role.getPermissions() != null && !role.getPermissions().isEmpty()){
                    role.getPermissions().forEach(permission -> stringJoiner.add(permission.getName()));
                }
            });
        }
        return stringJoiner.toString();
    }
}