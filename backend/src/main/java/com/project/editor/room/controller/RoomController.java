package com.project.editor.room.controller;

import com.project.editor.auth.dto.ApiResponse;
import com.project.editor.auth.security.UserDetailsImpl;
import com.project.editor.room.dto.*;
import com.project.editor.room.service.RoomService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/rooms")
@RequiredArgsConstructor
public class RoomController {

    private final RoomService roomService;

    @PostMapping
    public ResponseEntity<ApiResponse<RoomDto>> createRoom(
            @Valid @RequestBody CreateRoomRequest request,
            @AuthenticationPrincipal UserDetailsImpl userPrincipal) {
        RoomDto room = roomService.createRoom(request, userPrincipal.getId());
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.success("Room created successfully", room));
    }

    @PostMapping("/join")
    public ResponseEntity<ApiResponse<RoomDto>> joinRoom(
            @Valid @RequestBody JoinRoomRequest request,
            @AuthenticationPrincipal UserDetailsImpl userPrincipal) {
        RoomDto room = roomService.joinRoom(request, userPrincipal.getId());
        return ResponseEntity.ok(ApiResponse.success("Joined room successfully", room));
    }

    @PostMapping("/leave/{roomCode}")
    public ResponseEntity<ApiResponse<Void>> leaveRoom(
            @PathVariable String roomCode,
            @AuthenticationPrincipal UserDetailsImpl userPrincipal) {
        roomService.leaveRoom(roomCode, userPrincipal.getId());
        return ResponseEntity.ok(ApiResponse.success("Left room successfully"));
    }

    @PutMapping("/{roomCode}")
    public ResponseEntity<ApiResponse<RoomDto>> updateRoom(
            @PathVariable String roomCode,
            @Valid @RequestBody UpdateRoomRequest request,
            @AuthenticationPrincipal UserDetailsImpl userPrincipal) {
        RoomDto room = roomService.updateRoom(roomCode, request, userPrincipal.getId());
        return ResponseEntity.ok(ApiResponse.success("Room updated successfully", room));
    }

    @DeleteMapping("/{roomCode}")
    public ResponseEntity<ApiResponse<Void>> closeRoom(
            @PathVariable String roomCode,
            @AuthenticationPrincipal UserDetailsImpl userPrincipal) {
        roomService.closeRoom(roomCode, userPrincipal.getId());
        return ResponseEntity.ok(ApiResponse.success("Room closed successfully"));
    }

    @GetMapping("/my")
    public ResponseEntity<ApiResponse<Page<RoomDto>>> getMyRooms(
            @RequestParam(required = false) String search,
            @RequestParam(required = false, defaultValue = "ALL") String type,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @AuthenticationPrincipal UserDetailsImpl userPrincipal) {
        Page<RoomDto> rooms = roomService.getMyRooms(userPrincipal.getId(), search, type, page, size);
        return ResponseEntity.ok(ApiResponse.success("Rooms retrieved successfully", rooms));
    }

    @GetMapping("/{roomCode}")
    public ResponseEntity<ApiResponse<RoomDto>> getRoomDetails(
            @PathVariable String roomCode,
            @AuthenticationPrincipal UserDetailsImpl userPrincipal) {
        RoomDto room = roomService.getRoomDetails(roomCode, userPrincipal.getId());
        return ResponseEntity.ok(ApiResponse.success("Room details retrieved successfully", room));
    }

    @GetMapping("/{roomCode}/members")
    public ResponseEntity<ApiResponse<List<RoomMemberDto>>> getRoomMembers(
            @PathVariable String roomCode,
            @AuthenticationPrincipal UserDetailsImpl userPrincipal) {
        List<RoomMemberDto> members = roomService.getRoomMembers(roomCode, userPrincipal.getId());
        return ResponseEntity.ok(ApiResponse.success("Room members retrieved successfully", members));
    }

    @GetMapping("/{roomCode}/activities")
    public ResponseEntity<ApiResponse<List<RoomActivityDto>>> getRoomActivities(
            @PathVariable String roomCode,
            @AuthenticationPrincipal UserDetailsImpl userPrincipal) {
        List<RoomActivityDto> activities = roomService.getRoomActivities(roomCode, userPrincipal.getId());
        return ResponseEntity.ok(ApiResponse.success("Room activities retrieved successfully", activities));
    }

    @PutMapping("/{roomCode}/members/{username}/role")
    public ResponseEntity<ApiResponse<Void>> updateMemberRole(
            @PathVariable String roomCode,
            @PathVariable String username,
            @RequestParam String role,
            @AuthenticationPrincipal UserDetailsImpl userPrincipal) {
        roomService.updateMemberRole(roomCode, username, role, userPrincipal.getId());
        return ResponseEntity.ok(ApiResponse.success("Member role updated successfully"));
    }
}
