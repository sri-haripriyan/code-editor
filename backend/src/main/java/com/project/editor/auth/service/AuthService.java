package com.project.editor.auth.service;

import com.project.editor.auth.dto.*;
import com.project.editor.auth.entity.PasswordResetToken;
import com.project.editor.auth.entity.RefreshToken;
import com.project.editor.auth.entity.Role;
import com.project.editor.auth.entity.User;
import com.project.editor.auth.mapper.UserMapper;
import com.project.editor.auth.repository.PasswordResetTokenRepository;
import com.project.editor.auth.repository.RefreshTokenRepository;
import com.project.editor.auth.repository.UserRepository;
import com.project.editor.auth.security.JwtUtils;
import com.project.editor.auth.security.UserDetailsImpl;
import com.project.editor.exceptions.BadRequestException;
import com.project.editor.exceptions.ResourceNotFoundException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.time.LocalDateTime;
import java.util.Optional;
import java.util.UUID;

@Service
@Slf4j
public class AuthService {

    @Autowired
    private AuthenticationManager authenticationManager;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private RefreshTokenRepository refreshTokenRepository;

    @Autowired
    private PasswordResetTokenRepository passwordResetTokenRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private JwtUtils jwtUtils;

    @Autowired
    private UserMapper userMapper;

    @Value("${app.jwt.refresh-expiration-ms:604800000}") // 7 days
    private Long refreshTokenDurationMs;

    @Transactional
    public UserDto registerUser(RegisterRequest request) {
        if (!request.getPassword().equals(request.getConfirmPassword())) {
            throw new BadRequestException("Passwords do not match");
        }

        if (userRepository.existsByUsername(request.getUsername())) {
            throw new BadRequestException("Username is already taken");
        }

        if (userRepository.existsByEmail(request.getEmail())) {
            throw new BadRequestException("Email is already in use");
        }

        User user = User.builder()
                .name(request.getName())
                .username(request.getUsername())
                .email(request.getEmail())
                .password(passwordEncoder.encode(request.getPassword()))
                .role(Role.USER)
                .emailVerified(false)
                .verificationToken(UUID.randomUUID().toString())
                .isActive(true)
                .build();

        User savedUser = userRepository.save(user);
        
        // Log the token so development testing is possible without email integration
        log.info("User registered successfully. Verification token for {}: {}", savedUser.getEmail(), savedUser.getVerificationToken());

        return userMapper.toDto(savedUser);
    }

    @Transactional
    public AuthResponse loginUser(LoginRequest request) {
        Authentication authentication = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(request.getUsernameOrEmail(), request.getPassword()));

        SecurityContextHolder.getContext().setAuthentication(authentication);

        UserDetailsImpl userPrincipal = (UserDetailsImpl) authentication.getPrincipal();
        String accessToken = jwtUtils.generateJwtToken(userPrincipal);

        // Update last login timestamp
        User user = userRepository.findById(userPrincipal.getId())
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        user.setLastLogin(LocalDateTime.now());
        userRepository.save(user);

        // Manage refresh token
        RefreshToken refreshToken = createRefreshToken(user);

        return AuthResponse.builder()
                .accessToken(accessToken)
                .refreshToken(refreshToken.getToken())
                .user(userMapper.toDto(user))
                .build();
    }

    @Transactional
    public RefreshToken createRefreshToken(User user) {
        Optional<RefreshToken> existingTokenOpt = refreshTokenRepository.findByUserId(user.getId());

        if (existingTokenOpt.isPresent()) {
            RefreshToken existingToken = existingTokenOpt.get();
            if (existingToken.getExpiryDate().compareTo(Instant.now()) >= 0) {
                // Not expired, reuse it for the new device login
                log.info("Reusing existing unexpired refresh token for user {}", user.getUsername());
                return existingToken;
            } else {
                // Expired, update in-place to avoid duplicate key violations
                log.info("Updating expired refresh token in-place for user {}", user.getUsername());
                existingToken.setToken(UUID.randomUUID().toString());
                existingToken.setExpiryDate(Instant.now().plusMillis(refreshTokenDurationMs));
                return refreshTokenRepository.save(existingToken);
            }
        }

        // No token exists, create a new one
        RefreshToken refreshToken = RefreshToken.builder()
                .user(user)
                .token(UUID.randomUUID().toString())
                .expiryDate(Instant.now().plusMillis(refreshTokenDurationMs))
                .build();

        return refreshTokenRepository.save(refreshToken);
    }

    @Transactional
    public AuthResponse refreshAccessToken(TokenRefreshRequest request) {
        String requestRefreshToken = request.getRefreshToken();

        RefreshToken token = refreshTokenRepository.findByToken(requestRefreshToken)
                .orElseThrow(() -> new BadRequestException("Refresh token is not in database"));

        // Validate expiration
        if (token.getExpiryDate().compareTo(Instant.now()) < 0) {
            refreshTokenRepository.delete(token);
            throw new BadRequestException("Refresh token was expired. Please make a new signin request");
        }

        User user = token.getUser();
        String accessToken = jwtUtils.generateTokenFromUsername(user.getUsername());

        // Standard token rotation: update the refresh token on every usage
        RefreshToken rotatedToken = createRefreshToken(user);

        return AuthResponse.builder()
                .accessToken(accessToken)
                .refreshToken(rotatedToken.getToken())
                .user(userMapper.toDto(user))
                .build();
    }

    @Transactional
    public void logoutUser(String refreshTokenValue) {
        refreshTokenRepository.findByToken(refreshTokenValue)
                .ifPresent(token -> refreshTokenRepository.deleteByUser(token.getUser()));
    }

    @Transactional
    public void verifyEmail(String token) {
        User user = userRepository.findByEmail(token) // standard search or search via token column
                .orElseGet(() -> userRepository.findAll().stream()
                        .filter(u -> token.equals(u.getVerificationToken()))
                        .findFirst()
                        .orElseThrow(() -> new BadRequestException("Invalid or expired verification token")));

        user.setEmailVerified(true);
        user.setVerificationToken(null);
        userRepository.save(user);
    }

    @Transactional
    public String forgotPassword(ForgotPasswordRequest request) {
        User user = userRepository.findByEmail(request.getEmail())
                .orElseThrow(() -> new ResourceNotFoundException("User not found with email: " + request.getEmail()));

        // Delete any existing password reset token for the user and flush immediately to avoid constraint conflicts
        passwordResetTokenRepository.findByUser(user).ifPresent(existingToken -> {
            passwordResetTokenRepository.delete(existingToken);
            passwordResetTokenRepository.flush();
        });

        PasswordResetToken resetToken = PasswordResetToken.builder()
                .user(user)
                .token(UUID.randomUUID().toString())
                .expiryDate(Instant.now().plusMillis(3600000)) // 1 hour validity
                .build();

        passwordResetTokenRepository.save(resetToken);

        log.info("Password reset token generated for {}: {}", user.getEmail(), resetToken.getToken());
        return resetToken.getToken();
    }

    @Transactional
    public void resetPassword(ResetPasswordRequest request) {
        if (!request.getNewPassword().equals(request.getConfirmNewPassword())) {
            throw new BadRequestException("Passwords do not match");
        }

        PasswordResetToken token = passwordResetTokenRepository.findByToken(request.getToken())
                .orElseThrow(() -> new BadRequestException("Invalid reset token"));

        if (token.getExpiryDate().compareTo(Instant.now()) < 0) {
            passwordResetTokenRepository.delete(token);
            throw new BadRequestException("Reset token has expired");
        }

        // Fetch the full User entity from repository to avoid proxy merge/insert anomalies
        User user = userRepository.findById(token.getUser().getId())
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));
        user.setPassword(passwordEncoder.encode(request.getNewPassword()));
        userRepository.save(user);

        passwordResetTokenRepository.delete(token);
    }
}
