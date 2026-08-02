package com.project.editor.room.mapper;

import com.project.editor.auth.mapper.UserMapper;
import com.project.editor.room.dto.*;
import com.project.editor.room.entity.*;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

@Mapper(componentModel = "spring", uses = {UserMapper.class})
public interface RoomMapper {

    @Mapping(target = "participantCount", ignore = true)
    @Mapping(target = "visibility", expression = "java(room.getVisibility() != null ? room.getVisibility().name() : null)")
    @Mapping(target = "status", expression = "java(room.getStatus() != null ? room.getStatus().name() : null)")
    RoomDto toDto(Room room);

    @Mapping(target = "role", expression = "java(member.getRole() != null ? member.getRole().name() : null)")
    @Mapping(target = "status", expression = "java(member.getStatus() != null ? member.getStatus().name() : null)")
    RoomMemberDto toDto(RoomMember member);

    @Mapping(target = "actorUsername", source = "actor.username")
    @Mapping(target = "actorName", source = "actor.name")
    @Mapping(target = "type", expression = "java(activity.getType() != null ? activity.getType().name() : null)")
    RoomActivityDto toDto(RoomActivity activity);
}
