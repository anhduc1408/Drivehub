package vn.sep490.backend.service;

import com.nimbusds.jose.JOSEException;
import vn.sep490.backend.dto.request.AuthenticationRequest;
import vn.sep490.backend.dto.request.IntrospectRequest;
import vn.sep490.backend.dto.request.LogoutRequest;
import vn.sep490.backend.dto.request.RefreshRequest;
import vn.sep490.backend.dto.request.ForgotPasswordRequest;
import vn.sep490.backend.dto.request.ResetPasswordRequest;
import vn.sep490.backend.dto.request.GoogleLoginRequest;
import vn.sep490.backend.dto.response.AuthenticationResponse;
import vn.sep490.backend.dto.response.IntrospectResponse;

import java.text.ParseException;

public interface AuthenticationService {
    AuthenticationResponse authenticate(AuthenticationRequest authenticationRequest);
    AuthenticationResponse authenticateGoogle(GoogleLoginRequest request);
    void logout(LogoutRequest logoutRequest);
    AuthenticationResponse refreshToken(RefreshRequest refreshRequest) throws ParseException, JOSEException;
    IntrospectResponse introspect(IntrospectRequest introspectRequest);
    void forgotPassword(ForgotPasswordRequest request);
    void resetPassword(ResetPasswordRequest request);
}