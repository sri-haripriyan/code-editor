package com.project.editor.auth.security;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.util.ReflectionTestUtils;

import static org.junit.jupiter.api.Assertions.*;

public class JwtUtilsTest {

    private JwtUtils jwtUtils;

    @BeforeEach
    public void setUp() {
        jwtUtils = new JwtUtils();
        // Use a test secret that is at least 256 bits (32 bytes)
        ReflectionTestUtils.setField(jwtUtils, "jwtSecret", "mySecretForTestingPurposesThatIsLongEnoughToAvoidExceptions123456!");
        ReflectionTestUtils.setField(jwtUtils, "jwtExpirationMs", 3600000); // 1 hour
    }

    @Test
    public void testGenerateAndValidateToken() {
        String username = "testuser";
        String token = jwtUtils.generateTokenFromUsername(username);
        
        assertNotNull(token);
        assertTrue(jwtUtils.validateJwtToken(token));
        assertEquals(username, jwtUtils.getUserNameFromJwtToken(token));
    }

    @Test
    public void testInvalidToken() {
        assertFalse(jwtUtils.validateJwtToken("invalid-token-format-string-test"));
    }
}
