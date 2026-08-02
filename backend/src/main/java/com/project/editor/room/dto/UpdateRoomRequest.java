package com.project.editor.room.dto;

import com.project.editor.room.entity.RoomVisibility;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class UpdateRoomRequest {

    @NotBlank(message = "Room name is required")
    @Size(min = 3, max = 100, message = "Room name must be between 3 and 100 characters")
    private String name;

    @Size(max = 500, message = "Description must not exceed 500 characters")
    private String description;

    @NotNull(message = "Visibility is required")
    private RoomVisibility visibility;

    @NotNull(message = "Maximum participants is required")
    @Min(value = 2, message = "Maximum participants must be at least 2")
    @Max(value = 50, message = "Maximum participants must not exceed 50")
    private Integer maxParticipants;

    private String password; // Optional update, can be null or empty to keep existing or disable
}
