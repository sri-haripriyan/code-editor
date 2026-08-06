import jwt from "jsonwebtoken";
import axios from "axios";
import { verifyToken } from "../src/auth/jwt";
import { authorizeUserForRoom } from "../src/middleware/auth";
import { config } from "../src/config";

jest.mock("axios");
const mockedAxios = axios as jest.Mocked<typeof axios>;

describe("Collaboration Server Auth Tests", () => {
  const testSecret = config.jwtSecret;

  it("should successfully verify a valid JWT token", () => {
    const payload = { sub: "testowner" };
    const token = jwt.sign(payload, testSecret, { expiresIn: "1h" });

    const decoded = verifyToken(token);
    expect(decoded.sub).toBe("testowner");
  });

  it("should throw an error for an expired JWT token", () => {
    const payload = { sub: "testowner" };
    const token = jwt.sign(payload, testSecret, { expiresIn: "-1s" });

    expect(() => verifyToken(token)).toThrow("JWT Verification Failed");
  });

  it("should throw an error for a token signed with a different key", () => {
    const payload = { sub: "testowner" };
    const token = jwt.sign(payload, "wrong_secret_key", { expiresIn: "1h" });

    expect(() => verifyToken(token)).toThrow("JWT Verification Failed");
  });
});

describe("Room Authorization via REST Tests", () => {
  afterEach(() => {
    jest.clearAllMocks();
  });

  it("should successfully authorize an active room editor", async () => {
    // Mock room details response
    mockedAxios.get.mockResolvedValueOnce({
      data: {
        success: true,
        data: {
          roomCode: "K3WQH83N",
          status: "ACTIVE",
        },
      },
    });

    // Mock members list response
    mockedAxios.get.mockResolvedValueOnce({
      data: {
        success: true,
        data: [
          {
            user: { username: "sri" },
            role: "EDITOR",
            status: "ACTIVE",
          },
        ],
      },
    });

    const result = await authorizeUserForRoom("K3WQH83N", "mock-token", "sri");
    expect(result.username).toBe("sri");
    expect(result.role).toBe("EDITOR");
    expect(result.isReadOnly).toBe(false);
  });

  it("should block and mark as read-only an active room viewer", async () => {
    // Mock room details response
    mockedAxios.get.mockResolvedValueOnce({
      data: {
        success: true,
        data: {
          roomCode: "K3WQH83N",
          status: "ACTIVE",
        },
      },
    });

    // Mock members list response
    mockedAxios.get.mockResolvedValueOnce({
      data: {
        success: true,
        data: [
          {
            user: { username: "sri" },
            role: "VIEWER",
            status: "ACTIVE",
          },
        ],
      },
    });

    const result = await authorizeUserForRoom("K3WQH83N", "mock-token", "sri");
    expect(result.username).toBe("sri");
    expect(result.role).toBe("VIEWER");
    expect(result.isReadOnly).toBe(true);
  });

  it("should reject if the room is closed", async () => {
    // Mock room details response indicating closed status
    mockedAxios.get.mockResolvedValueOnce({
      data: {
        success: true,
        data: {
          roomCode: "K3WQH83N",
          status: "CLOSED",
        },
      },
    });

    await expect(authorizeUserForRoom("K3WQH83N", "mock-token", "sri"))
      .rejects.toThrow("Room Authorization Rejected: Room workspace is CLOSED or inactive");
  });
});
