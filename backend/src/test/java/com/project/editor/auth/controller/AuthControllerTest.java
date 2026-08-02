package com.project.editor.auth.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.project.editor.auth.dto.AuthResponse;
import com.project.editor.auth.dto.LoginRequest;
import com.project.editor.auth.dto.RegisterRequest;
import com.project.editor.auth.dto.UserDto;
import com.project.editor.auth.service.AuthService;
import com.project.editor.auth.security.JwtUtils;
import com.project.editor.auth.security.UserDetailsServiceImpl;
import com.project.editor.auth.security.AuthEntryPointJwt;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(AuthController.class)
public class AuthControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private AuthService authService;

    @MockBean
    private UserDetailsServiceImpl userDetailsService;

    @MockBean
    private AuthEntryPointJwt authEntryPointJwt;

    @MockBean
    private JwtUtils jwtUtils;

    @Autowired
    private ObjectMapper objectMapper;

    @Test
    @WithMockUser
    public void testRegisterUser() throws Exception {
        RegisterRequest request = new RegisterRequest(
                "John Doe", "johndoe", "john@example.com", "Password123!", "Password123!");

        UserDto expectedDto = UserDto.builder()
                .uuid("uuid-string")
                .name(request.getName())
                .username(request.getUsername())
                .email(request.getEmail())
                .role("USER")
                .build();

        when(authService.registerUser(any(RegisterRequest.class))).thenReturn(expectedDto);

        mockMvc.perform(post("/auth/register")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.username").value("johndoe"));
    }

    @Test
    @WithMockUser
    public void testLoginUser() throws Exception {
        LoginRequest request = new LoginRequest("johndoe", "Password123!");

        UserDto userDto = UserDto.builder()
                .uuid("uuid-string")
                .name("John Doe")
                .username("johndoe")
                .email("john@example.com")
                .role("USER")
                .build();

        AuthResponse authResponse = AuthResponse.builder()
                .accessToken("access_token_mock")
                .refreshToken("refresh_token_mock")
                .user(userDto)
                .build();

        when(authService.loginUser(any(LoginRequest.class))).thenReturn(authResponse);

        mockMvc.perform(post("/auth/login")
                        .with(csrf())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.accessToken").value("access_token_mock"));
    }
}
