import jwt from "jsonwebtoken";
import { verifyToken } from "../src/auth/jwt";
import { config } from "../src/config";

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
