package com.project.editor.auth.service;

import com.project.editor.auth.dto.*;
import com.project.editor.auth.entity.Role;
import com.project.editor.auth.entity.User;
import com.project.editor.auth.mapper.UserMapper;
import com.project.editor.auth.repository.PasswordResetTokenRepository;
import com.project.editor.auth.repository.RefreshTokenRepository;
import com.project.editor.auth.repository.UserRepository;
import com.project.editor.exceptions.BadRequestException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.MockitoAnnotations;
import org.springframework.security.crypto.password.PasswordEncoder;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

public class AuthServiceTest {

    @InjectMocks
    private AuthService authService;

    @Mock
    private UserRepository userRepository;

    @Mock
    private RefreshTokenRepository refreshTokenRepository;

    @Mock
    private PasswordResetTokenRepository passwordResetTokenRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Mock
    private UserMapper userMapper;

    @BeforeEach
    public void setUp() {
        MockitoAnnotations.openMocks(this);
    }

    @Test
    public void testRegisterUser_Success() {
        RegisterRequest request = new RegisterRequest(
                "John Doe", "johndoe", "john@example.com", "Password123!", "Password123!");

        User expectedUser = User.builder()
                .id(1L)
                .name(request.getName())
                .username(request.getUsername())
                .email(request.getEmail())
                .password("hashed_password")
                .role(Role.USER)
                .build();

        UserDto expectedDto = UserDto.builder()
                .uuid("uuid-string")
                .name(request.getName())
                .username(request.getUsername())
                .email(request.getEmail())
                .role("USER")
                .build();

        when(userRepository.existsByUsername(request.getUsername())).thenReturn(false);
        when(userRepository.existsByEmail(request.getEmail())).thenReturn(false);
        when(passwordEncoder.encode(request.getPassword())).thenReturn("hashed_password");
        when(userRepository.save(any(User.class))).thenReturn(expectedUser);
        when(userMapper.toDto(any(User.class))).thenReturn(expectedDto);

        UserDto result = authService.registerUser(request);

        assertNotNull(result);
        assertEquals(request.getUsername(), result.getUsername());
        assertEquals(request.getEmail(), result.getEmail());
        verify(userRepository, times(1)).save(any(User.class));
    }

    @Test
    public void testRegisterUser_MismatchedPasswords() {
        RegisterRequest request = new RegisterRequest(
                "John Doe", "johndoe", "john@example.com", "Password123!", "Different123!");

        assertThrows(BadRequestException.class, () -> authService.registerUser(request));
        verify(userRepository, never()).save(any(User.class));
    }

    @Test
    public void testRegisterUser_DuplicateUsername() {
        RegisterRequest request = new RegisterRequest(
                "John Doe", "johndoe", "john@example.com", "Password123!", "Password123!");

        when(userRepository.existsByUsername(request.getUsername())).thenReturn(true);

        assertThrows(BadRequestException.class, () -> authService.registerUser(request));
        verify(userRepository, never()).save(any(User.class));
    }
}
