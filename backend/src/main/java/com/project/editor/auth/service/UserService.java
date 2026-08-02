package com.project.editor.auth.service;

import com.project.editor.auth.dto.ChangePasswordRequest;
import com.project.editor.auth.dto.UpdateProfileRequest;
import com.project.editor.auth.dto.UserDto;
import com.project.editor.auth.entity.User;
import com.project.editor.auth.mapper.UserMapper;
import com.project.editor.auth.repository.UserRepository;
import com.project.editor.exceptions.BadRequestException;
import com.project.editor.exceptions.ResourceNotFoundException;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class UserService {

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @Autowired
    private UserMapper userMapper;

    @Transactional(readOnly = true)
    public UserDto getProfile(String uuid) {
        User user = userRepository.findByUuid(uuid)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with ID: " + uuid));
        return userMapper.toDto(user);
    }

    @Transactional(readOnly = true)
    public UserDto getProfileByUsername(String username) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with username: " + username));
        return userMapper.toDto(user);
    }

    @Transactional
    public UserDto updateProfile(String uuid, UpdateProfileRequest request) {
        User user = userRepository.findByUuid(uuid)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with ID: " + uuid));

        // Check if username changed and if the new username is already taken
        if (!user.getUsername().equalsIgnoreCase(request.getUsername())) {
            if (userRepository.existsByUsername(request.getUsername())) {
                throw new BadRequestException("Username '" + request.getUsername() + "' is already taken");
            }
            user.setUsername(request.getUsername());
        }

        user.setName(request.getName());
        user.setAvatarUrl(request.getAvatarUrl());
        user.setBio(request.getBio());

        User updatedUser = userRepository.save(user);
        return userMapper.toDto(updatedUser);
    }

    @Transactional
    public void changePassword(String uuid, ChangePasswordRequest request) {
        if (!request.getNewPassword().equals(request.getConfirmNewPassword())) {
            throw new BadRequestException("Passwords do not match");
        }

        User user = userRepository.findByUuid(uuid)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with ID: " + uuid));

        // Validate old password matches
        if (!passwordEncoder.matches(request.getOldPassword(), user.getPassword())) {
            throw new BadRequestException("Incorrect old password");
        }

        // Hash and save new password
        user.setPassword(passwordEncoder.encode(request.getNewPassword()));
        userRepository.save(user);
    }
}
