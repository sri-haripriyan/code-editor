package com.project.editor.room.service;

import com.project.editor.auth.entity.User;
import com.project.editor.auth.repository.UserRepository;
import com.project.editor.exceptions.BadRequestException;
import com.project.editor.room.dto.*;
import com.project.editor.room.entity.*;
import com.project.editor.room.mapper.RoomMapper;
import com.project.editor.room.repository.RoomActivityRepository;
import com.project.editor.room.repository.RoomMemberRepository;
import com.project.editor.room.repository.RoomRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.MockitoAnnotations;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.LocalDateTime;
import java.util.Collections;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

public class RoomServiceTest {

    @InjectMocks
    private RoomService roomService;

    @Mock
    private RoomRepository roomRepository;

    @Mock
    private RoomMemberRepository roomMemberRepository;

    @Mock
    private RoomActivityRepository roomActivityRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Mock
    private RoomMapper roomMapper;

    private User testUser;
    private Room testRoom;

    @BeforeEach
    public void setUp() {
        MockitoAnnotations.openMocks(this);
        testUser = User.builder()
                .id(1L)
                .uuid("user-uuid")
                .username("testowner")
                .email("owner@example.com")
                .password("hashed_password")
                .build();

        testRoom = Room.builder()
                .id(1L)
                .uuid("room-uuid")
                .roomCode("ABCDEF")
                .name("Test Room")
                .visibility(RoomVisibility.PUBLIC)
                .maxParticipants(10)
                .createdBy(testUser)
                .status(RoomStatus.ACTIVE)
                .build();
    }

    @Test
    public void testCreateRoom_Success() {
        CreateRoomRequest request = new CreateRoomRequest("Test Room", "Desc", RoomVisibility.PUBLIC, 10, null);
        RoomDto expectedDto = RoomDto.builder().roomCode("ABCDEF").name("Test Room").status("ACTIVE").build();

        when(userRepository.findById(1L)).thenReturn(Optional.of(testUser));
        when(roomRepository.save(any(Room.class))).thenReturn(testRoom);
        when(roomMapper.toDto(any(Room.class))).thenReturn(expectedDto);

        RoomDto result = roomService.createRoom(request, 1L);

        assertNotNull(result);
        assertEquals("Test Room", result.getName());
        verify(roomRepository, times(1)).save(any(Room.class));
        verify(roomMemberRepository, times(1)).save(any(RoomMember.class));
        verify(roomActivityRepository, times(1)).save(any(RoomActivity.class));
    }

    @Test
    public void testJoinRoom_FullCapacityException() {
        JoinRoomRequest request = new JoinRoomRequest("ABCDEF", null);

        when(userRepository.findById(2L)).thenReturn(Optional.of(testUser));
        when(roomRepository.findByRoomCode("ABCDEF")).thenReturn(Optional.of(testRoom));
        // Mock member count matches max participants limit (10)
        when(roomMemberRepository.countByRoomAndStatus(testRoom, MemberStatus.ACTIVE)).thenReturn(10L);

        assertThrows(BadRequestException.class, () -> roomService.joinRoom(request, 2L));
        verify(roomMemberRepository, never()).save(any(RoomMember.class));
    }
}
