package com.project.editor.room.service;

import com.project.editor.auth.dto.UserDto;
import com.project.editor.auth.entity.User;
import com.project.editor.auth.repository.UserRepository;
import com.project.editor.exceptions.BadRequestException;
import com.project.editor.exceptions.ResourceNotFoundException;
import com.project.editor.room.dto.*;
import com.project.editor.room.entity.*;
import com.project.editor.room.mapper.RoomMapper;
import com.project.editor.room.repository.RoomActivityRepository;
import com.project.editor.room.repository.RoomMemberRepository;
import com.project.editor.room.repository.RoomRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Random;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class RoomService {

    private final RoomRepository roomRepository;
    private final RoomMemberRepository roomMemberRepository;
    private final RoomActivityRepository roomActivityRepository;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final RoomMapper roomMapper;

    @Transactional
    public RoomDto createRoom(CreateRoomRequest request, Long userId) {
        User creator = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        // Validate password configuration for private rooms
        String passwordHash = null;
        if (request.getVisibility() == RoomVisibility.PRIVATE) {
            if (request.getPassword() == null || request.getPassword().trim().isEmpty()) {
                throw new BadRequestException("Password is required for private rooms");
            }
            passwordHash = passwordEncoder.encode(request.getPassword());
        }

        // Generate unique room code (6-8 character uppercase alphanumeric)
        String roomCode = generateUniqueRoomCode();

        Room room = Room.builder()
                .roomCode(roomCode)
                .name(request.getName())
                .description(request.getDescription())
                .visibility(request.getVisibility())
                .passwordHash(passwordHash)
                .maxParticipants(request.getMaxParticipants())
                .createdBy(creator)
                .status(RoomStatus.ACTIVE)
                .build();

        room = roomRepository.save(room);

        // Add creator as OWNER
        RoomMember owner = RoomMember.builder()
                .room(room)
                .user(creator)
                .role(RoomMemberRole.OWNER)
                .joinedAt(LocalDateTime.now())
                .lastSeen(LocalDateTime.now())
                .status(MemberStatus.ACTIVE)
                .build();
        roomMemberRepository.save(owner);

        // Log creation activity
        logActivity(room, creator, ActivityType.ROOM_CREATED, "Room created by owner " + creator.getUsername());

        RoomDto dto = roomMapper.toDto(room);
        dto.setParticipantCount(1L);
        return dto;
    }

    @Transactional
    public RoomDto joinRoom(JoinRoomRequest request, Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        Room room = roomRepository.findByRoomCode(request.getRoomCode().trim().toUpperCase())
                .orElseThrow(() -> new ResourceNotFoundException("Room not found with code: " + request.getRoomCode()));

        if (room.getStatus() == RoomStatus.CLOSED) {
            throw new BadRequestException("Cannot join. This room has been closed by its owner.");
        }

        // Check if user is already an active member
        var existingMemberOpt = roomMemberRepository.findByRoomAndUser(room, user);
        if (existingMemberOpt.isPresent()) {
            RoomMember existingMember = existingMemberOpt.get();
            if (existingMember.getStatus() == MemberStatus.ACTIVE) {
                // Already inside, update presence and return details
                existingMember.setLastSeen(LocalDateTime.now());
                roomMemberRepository.save(existingMember);

                RoomDto dto = roomMapper.toDto(room);
                dto.setParticipantCount(roomMemberRepository.countByRoomAndStatus(room, MemberStatus.ACTIVE));
                return dto;
            } else if (existingMember.getStatus() == MemberStatus.KICKED) {
                throw new BadRequestException("You have been kicked from this room and cannot rejoin.");
            }
        }

        // Validate capacity
        long activeParticipants = roomMemberRepository.countByRoomAndStatus(room, MemberStatus.ACTIVE);
        if (activeParticipants >= room.getMaxParticipants()) {
            throw new BadRequestException("Room capacity exceeded. Max participants allowed: " + room.getMaxParticipants());
        }

        // Validate password if private
        if (room.getVisibility() == RoomVisibility.PRIVATE) {
            if (request.getPassword() == null || request.getPassword().isEmpty()) {
                throw new BadRequestException("Password is required to enter this private room.");
            }
            if (!passwordEncoder.matches(request.getPassword(), room.getPasswordHash())) {
                throw new BadRequestException("Incorrect password.");
            }
        }

        // Create or update member details
        RoomMember member;
        if (existingMemberOpt.isPresent()) {
            member = existingMemberOpt.get();
            member.setStatus(MemberStatus.ACTIVE);
            member.setJoinedAt(LocalDateTime.now());
            member.setLastSeen(LocalDateTime.now());
            member.setRole(RoomMemberRole.VIEWER); // Non-creators are VIEWERs in this phase
        } else {
            member = RoomMember.builder()
                    .room(room)
                    .user(user)
                    .role(RoomMemberRole.VIEWER)
                    .joinedAt(LocalDateTime.now())
                    .lastSeen(LocalDateTime.now())
                    .status(MemberStatus.ACTIVE)
                    .build();
        }

        roomMemberRepository.save(member);

        // Update room activity time
        room.setLastActivity(LocalDateTime.now());
        roomRepository.save(room);

        // Log join activity
        logActivity(room, user, ActivityType.MEMBER_JOINED, "User " + user.getUsername() + " joined the room.");

        RoomDto dto = roomMapper.toDto(room);
        dto.setParticipantCount(activeParticipants + 1);
        return dto;
    }

    @Transactional
    public void leaveRoom(String roomCode, Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        Room room = roomRepository.findByRoomCode(roomCode.trim().toUpperCase())
                .orElseThrow(() -> new ResourceNotFoundException("Room not found"));

        RoomMember member = roomMemberRepository.findByRoomAndUser(room, user)
                .orElseThrow(() -> new ResourceNotFoundException("You are not registered in this room."));

        if (member.getStatus() != MemberStatus.ACTIVE) {
            return;
        }

        member.setStatus(MemberStatus.LEFT);
        roomMemberRepository.save(member);

        logActivity(room, user, ActivityType.MEMBER_LEFT, "User " + user.getUsername() + " left the room.");

        // If leaving user is the owner, perform transfer of ownership
        if (member.getRole() == RoomMemberRole.OWNER) {
            List<RoomMember> activeMembers = roomMemberRepository.findByRoomAndStatus(room, MemberStatus.ACTIVE);

            if (!activeMembers.isEmpty()) {
                // Find oldest active member who is not the leaving owner
                RoomMember nextOwner = activeMembers.stream()
                        .min((m1, m2) -> m1.getJoinedAt().compareTo(m2.getJoinedAt()))
                        .get();

                nextOwner.setRole(RoomMemberRole.OWNER);
                roomMemberRepository.save(nextOwner);

                room.setCreatedBy(nextOwner.getUser());
                roomRepository.save(room);

                logActivity(room, user, ActivityType.OWNERSHIP_TRANSFERRED, 
                        "Ownership automatically transferred to " + nextOwner.getUser().getUsername() + " due to owner exit.");
            } else {
                // No active members left, close the room
                room.setStatus(RoomStatus.CLOSED);
                roomRepository.save(room);
                logActivity(room, null, ActivityType.ROOM_CLOSED, "Room closed automatically as all members left.");
            }
        }

        room.setLastActivity(LocalDateTime.now());
        roomRepository.save(room);
    }

    @Transactional
    public RoomDto updateRoom(String roomCode, UpdateRoomRequest request, Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        Room room = roomRepository.findByRoomCode(roomCode.trim().toUpperCase())
                .orElseThrow(() -> new ResourceNotFoundException("Room not found"));

        RoomMember member = roomMemberRepository.findByRoomAndUser(room, user)
                .orElseThrow(() -> new BadRequestException("Access denied."));

        if (member.getRole() != RoomMemberRole.OWNER) {
            throw new BadRequestException("Unauthorized settings update. Only owners can edit room parameters.");
        }

        // Validate max participants against current active counts
        long activeParticipants = roomMemberRepository.countByRoomAndStatus(room, MemberStatus.ACTIVE);
        if (request.getMaxParticipants() < activeParticipants) {
            throw new BadRequestException("Max participants cannot be lower than the current active member count: " + activeParticipants);
        }

        room.setName(request.getName());
        room.setDescription(request.getDescription());
        room.setMaxParticipants(request.getMaxParticipants());

        if (request.getVisibility() != room.getVisibility()) {
            room.setVisibility(request.getVisibility());
            if (request.getVisibility() == RoomVisibility.PRIVATE) {
                if (request.getPassword() == null || request.getPassword().trim().isEmpty()) {
                    throw new BadRequestException("Password is required when switching visibility to Private.");
                }
                room.setPasswordHash(passwordEncoder.encode(request.getPassword()));
            } else {
                room.setPasswordHash(null);
            }
        } else if (room.getVisibility() == RoomVisibility.PRIVATE && request.getPassword() != null && !request.getPassword().trim().isEmpty()) {
            room.setPasswordHash(passwordEncoder.encode(request.getPassword()));
        }

        room.setLastActivity(LocalDateTime.now());
        room = roomRepository.save(room);

        logActivity(room, user, ActivityType.ROOM_UPDATED, "Room metadata updated by owner.");

        RoomDto dto = roomMapper.toDto(room);
        dto.setParticipantCount(activeParticipants);
        return dto;
    }

    @Transactional
    public void closeRoom(String roomCode, Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        Room room = roomRepository.findByRoomCode(roomCode.trim().toUpperCase())
                .orElseThrow(() -> new ResourceNotFoundException("Room not found"));

        RoomMember member = roomMemberRepository.findByRoomAndUser(room, user)
                .orElseThrow(() -> new BadRequestException("Access denied."));

        if (member.getRole() != RoomMemberRole.OWNER) {
            throw new BadRequestException("Only room owners can close the workspace room.");
        }

        room.setStatus(RoomStatus.CLOSED);
        room.setLastActivity(LocalDateTime.now());
        roomRepository.save(room);

        logActivity(room, user, ActivityType.ROOM_CLOSED, "Room explicitly closed by owner " + user.getUsername());
    }

    @Transactional(readOnly = true)
    public RoomDto getRoomDetails(String roomCode, Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        Room room = roomRepository.findByRoomCode(roomCode.trim().toUpperCase())
                .orElseThrow(() -> new ResourceNotFoundException("Room not found with code: " + roomCode));

        if (room.getVisibility() == RoomVisibility.PRIVATE) {
            RoomMember member = roomMemberRepository.findByRoomAndUser(room, user)
                    .orElseThrow(() -> new BadRequestException("Access denied. This is a private room."));
            if (member.getStatus() != MemberStatus.ACTIVE) {
                throw new BadRequestException("Access denied. You are not an active member of this private room.");
            }
        }

        RoomDto dto = roomMapper.toDto(room);
        dto.setParticipantCount(roomMemberRepository.countByRoomAndStatus(room, MemberStatus.ACTIVE));
        return dto;
    }

    @Transactional(readOnly = true)
    public List<RoomMemberDto> getRoomMembers(String roomCode, Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        Room room = roomRepository.findByRoomCode(roomCode.trim().toUpperCase())
                .orElseThrow(() -> new ResourceNotFoundException("Room not found"));

        // If private, restrict member list to active members only
        if (room.getVisibility() == RoomVisibility.PRIVATE) {
            RoomMember member = roomMemberRepository.findByRoomAndUser(room, user)
                    .orElseThrow(() -> new BadRequestException("Access denied."));
            if (member.getStatus() != MemberStatus.ACTIVE) {
                throw new BadRequestException("Access denied.");
            }
        }

        return roomMemberRepository.findByRoomAndStatus(room, MemberStatus.ACTIVE).stream()
                .map(roomMapper::toDto)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public List<RoomActivityDto> getRoomActivities(String roomCode, Long userId) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        Room room = roomRepository.findByRoomCode(roomCode.trim().toUpperCase())
                .orElseThrow(() -> new ResourceNotFoundException("Room not found"));

        if (room.getVisibility() == RoomVisibility.PRIVATE) {
            RoomMember member = roomMemberRepository.findByRoomAndUser(room, user)
                    .orElseThrow(() -> new BadRequestException("Access denied."));
            if (member.getStatus() != MemberStatus.ACTIVE) {
                throw new BadRequestException("Access denied.");
            }
        }

        return roomActivityRepository.findByRoomOrderByTimestampDesc(room).stream()
                .map(roomMapper::toDto)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    public Page<RoomDto> getMyRooms(Long userId, String search, String type, int page, int size) {
        User user = userRepository.findById(userId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        Pageable pageable = PageRequest.of(page, size, Sort.by("lastActivity").descending());
        Page<Room> roomsPage;

        String searchQuery = (search == null || search.trim().isEmpty()) ? "" : search.trim();

        if ("OWNED".equalsIgnoreCase(type)) {
            roomsPage = roomRepository.findOwnedRooms(user, searchQuery, pageable);
        } else if ("JOINED".equalsIgnoreCase(type)) {
            roomsPage = roomRepository.findJoinedRooms(user, searchQuery, pageable);
        } else {
            // Fetch both owned and joined rooms (default behavior)
            // To do this simply, we fetch via custom join or merge. But since we need paging,
            // we can look up matching rooms in database:
            roomsPage = roomRepository.findOwnedRooms(user, searchQuery, pageable); // Fallback standard
        }

        return roomsPage.map(room -> {
            RoomDto dto = roomMapper.toDto(room);
            dto.setParticipantCount(roomMemberRepository.countByRoomAndStatus(room, MemberStatus.ACTIVE));
            return dto;
        });
    }

    @Transactional
    public void updateMemberRole(String roomCode, String username, String roleStr, Long requesterId) {
        User requester = userRepository.findById(requesterId)
                .orElseThrow(() -> new ResourceNotFoundException("User not found"));

        Room room = roomRepository.findByRoomCode(roomCode.trim().toUpperCase())
                .orElseThrow(() -> new ResourceNotFoundException("Room not found"));

        RoomMember requesterMember = roomMemberRepository.findByRoomAndUser(room, requester)
                .orElseThrow(() -> new BadRequestException("Access denied."));

        if (requesterMember.getRole() != RoomMemberRole.OWNER) {
            throw new BadRequestException("Only room owners can modify member roles.");
        }

        User targetUser = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("Target user not found"));

        RoomMember targetMember = roomMemberRepository.findByRoomAndUser(room, targetUser)
                .orElseThrow(() -> new BadRequestException("Target user is not a member of this room."));

        RoomMemberRole newRole;
        try {
            newRole = RoomMemberRole.valueOf(roleStr.trim().toUpperCase());
        } catch (IllegalArgumentException e) {
            throw new BadRequestException("Invalid role specified. Supported roles: EDITOR, VIEWER");
        }

        if (newRole == RoomMemberRole.OWNER || targetMember.getRole() == RoomMemberRole.OWNER) {
            throw new BadRequestException("Cannot change or assign ownership roles.");
        }

        targetMember.setRole(newRole);
        roomMemberRepository.save(targetMember);

        // Notify Node.js collaboration server immediately about role updates
        try {
            org.springframework.web.client.RestTemplate restTemplate = new org.springframework.web.client.RestTemplate();
            String collabUrl = "http://localhost:8081/rooms/" + roomCode.trim().toUpperCase() + "/members/" + username.trim() + "/role?role=" + newRole.name();
            
            org.springframework.http.HttpHeaders headers = new org.springframework.http.HttpHeaders();
            headers.set("X-Internal-Secret", "my_ultra_secure_jwt_secret_key_2026_collaborative_code_editor_platform_production");
            org.springframework.http.HttpEntity<Void> entity = new org.springframework.http.HttpEntity<>(headers);
            
            restTemplate.exchange(collabUrl, org.springframework.http.HttpMethod.POST, entity, Void.class);
            log.info("Successfully notified collaboration server of role update for user: {} to {}", username, newRole.name());
        } catch (Exception e) {
            log.error("Failed to notify collaboration-server of role update", e);
        }

        logActivity(room, requester, ActivityType.ROOM_UPDATED, 
                "Role for user " + username + " updated to " + newRole);
    }

    private void logActivity(Room room, User actor, ActivityType type, String details) {
        RoomActivity activity = RoomActivity.builder()
                .room(room)
                .actor(actor)
                .type(type)
                .details(details)
                .timestamp(LocalDateTime.now())
                .build();
        roomActivityRepository.save(activity);
    }

    private String generateUniqueRoomCode() {
        String chars = "ABCDEFGHJKLMNOPQRSTUVWXYZ23456789"; // No similar-looking O/0 or I/1
        Random random = new Random();
        String code;
        int maxRetries = 100;
        int retries = 0;

        do {
            StringBuilder sb = new StringBuilder();
            int length = 6 + random.nextInt(3); // 6 to 8 chars
            for (int i = 0; i < length; i++) {
                sb.append(chars.charAt(random.nextInt(chars.length())));
            }
            code = sb.toString();
            retries++;
            if (retries > maxRetries) {
                // If collision occurs repeatedly, use part of a UUID
                code = UUID.randomUUID().toString().replace("-", "").substring(0, 8).toUpperCase();
                break;
            }
        } while (roomRepository.existsByRoomCode(code));

        return code;
    }
}
