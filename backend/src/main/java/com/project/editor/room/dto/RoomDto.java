package com.project.editor.room.dto;

import com.project.editor.auth.dto.UserDto;
import lombok.*;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class RoomDto {
    private String uuid;
    private String roomCode;
    private String name;
    private String description;
    private String visibility;
    private Integer maxParticipants;
    private Long participantCount;
    private UserDto createdBy;
    private String status;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private LocalDateTime lastActivity;
}
