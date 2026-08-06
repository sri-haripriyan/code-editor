package com.project.editor.room.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.project.editor.auth.security.AuthEntryPointJwt;
import com.project.editor.auth.security.JwtUtils;
import com.project.editor.auth.security.UserDetailsServiceImpl;
import com.project.editor.auth.security.UserDetailsImpl;
import com.project.editor.room.dto.*;
import com.project.editor.room.entity.RoomVisibility;
import com.project.editor.room.service.RoomService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.boot.test.mock.mockito.MockBean;
import org.springframework.http.MediaType;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.user;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(RoomController.class)
public class RoomControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockBean
    private RoomService roomService;

    @MockBean
    private UserDetailsServiceImpl userDetailsService;

    @MockBean
    private AuthEntryPointJwt authEntryPointJwt;

    @MockBean
    private JwtUtils jwtUtils;

    @Autowired
    private ObjectMapper objectMapper;

    private UserDetailsImpl createMockUser(String username) {
        return new UserDetailsImpl(
                1L,
                "user-uuid",
                "Mock User",
                username,
                username + "@example.com",
                "password",
                java.util.Collections.singletonList(new org.springframework.security.core.authority.SimpleGrantedAuthority("ROLE_USER")),
                true
        );
    }

    @Test
    public void testCreateRoom() throws Exception {
        CreateRoomRequest request = new CreateRoomRequest("Test Room Workspace", "Desc", RoomVisibility.PUBLIC, 10, null);
        RoomDto expectedDto = RoomDto.builder()
                .uuid("room-uuid-string")
                .roomCode("ABCDEF")
                .name(request.getName())
                .status("ACTIVE")
                .build();

        when(roomService.createRoom(any(CreateRoomRequest.class), any())).thenReturn(expectedDto);

        mockMvc.perform(post("/rooms")
                        .with(csrf())
                        .with(user(createMockUser("owner")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.roomCode").value("ABCDEF"))
                .andExpect(jsonPath("$.data.name").value("Test Room Workspace"));
    }

    @Test
    public void testJoinRoom() throws Exception {
        JoinRoomRequest request = new JoinRoomRequest("ABCDEF", null);
        RoomDto expectedDto = RoomDto.builder()
                .uuid("room-uuid-string")
                .roomCode("ABCDEF")
                .name("Test Room Workspace")
                .status("ACTIVE")
                .build();

        when(roomService.joinRoom(any(JoinRoomRequest.class), any())).thenReturn(expectedDto);

        mockMvc.perform(post("/rooms/join")
                        .with(csrf())
                        .with(user(createMockUser("guest")))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.success").value(true))
                .andExpect(jsonPath("$.data.roomCode").value("ABCDEF"));
    }
}
