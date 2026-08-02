package com.project.editor.auth.mapper;

import com.project.editor.auth.dto.UserDto;
import com.project.editor.auth.entity.User;
import org.mapstruct.Mapper;
import org.mapstruct.Mapping;

@Mapper(componentModel = "spring")
public interface UserMapper {

    @Mapping(target = "role", expression = "java(user.getRole() != null ? user.getRole().name() : null)")
    UserDto toDto(User user);

    @Mapping(target = "role", expression = "java(userDto.getRole() != null ? com.project.editor.auth.entity.Role.valueOf(userDto.getRole()) : null)")
    @Mapping(target = "password", ignore = true)
    @Mapping(target = "id", ignore = true)
    User toEntity(UserDto userDto);
}
