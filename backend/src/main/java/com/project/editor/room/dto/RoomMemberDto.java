package com.project.editor.room.dto;

import com.project.editor.auth.dto.UserDto;
import lombok.*;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class RoomMemberDto {
    private Long id;
    private UserDto user;
    private String role;
    private LocalDateTime joinedAt;
    private LocalDateTime lastSeen;
    private String status;
}
