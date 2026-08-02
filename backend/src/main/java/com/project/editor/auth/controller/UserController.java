package com.project.editor.auth.controller;

import com.project.editor.auth.dto.ApiResponse;
import com.project.editor.auth.dto.ChangePasswordRequest;
import com.project.editor.auth.dto.UpdateProfileRequest;
import com.project.editor.auth.dto.UserDto;
import com.project.editor.auth.security.UserDetailsImpl;
import com.project.editor.auth.service.UserService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/users")
public class UserController {

    @Autowired
    private UserService userService;

    @GetMapping("/me")
    public ResponseEntity<ApiResponse<UserDto>> getMyProfile(@AuthenticationPrincipal UserDetailsImpl userPrincipal) {
        UserDto profile = userService.getProfile(userPrincipal.getUuid());
        return ResponseEntity.ok(ApiResponse.success("Profile fetched successfully", profile));
    }

    @PutMapping("/me")
    public ResponseEntity<ApiResponse<UserDto>> updateMyProfile(
            @AuthenticationPrincipal UserDetailsImpl userPrincipal,
            @Valid @RequestBody UpdateProfileRequest request) {
        UserDto updatedProfile = userService.updateProfile(userPrincipal.getUuid(), request);
        return ResponseEntity.ok(ApiResponse.success("Profile updated successfully", updatedProfile));
    }

    @PutMapping("/change-password")
    public ResponseEntity<ApiResponse<Void>> changeMyPassword(
            @AuthenticationPrincipal UserDetailsImpl userPrincipal,
            @Valid @RequestBody ChangePasswordRequest request) {
        userService.changePassword(userPrincipal.getUuid(), request);
        return ResponseEntity.ok(ApiResponse.success("Password changed successfully"));
    }
}
