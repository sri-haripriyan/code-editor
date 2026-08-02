package com.project.editor.room.dto;

import lombok.*;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class RoomActivityDto {
    private Long id;
    private String actorUsername;
    private String actorName;
    private String type;
    private String details;
    private LocalDateTime timestamp;
}
