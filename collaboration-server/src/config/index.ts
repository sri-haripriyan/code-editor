import dotenv from "dotenv";
import path from "path";

// Load environment variables from .env file
dotenv.config({ path: path.join(__dirname, "../../.env") });

export const config = {
  port: parseInt(process.env.PORT || "8081", 10),
  jwtSecret: process.env.JWT_SECRET || "my_ultra_secure_jwt_secret_key_2026_collaborative_code_editor_platform_production",
  springBootApiUrl: process.env.SPRING_BOOT_API_URL || "http://localhost:8080/api",
  documentDisposalTimeoutMs: parseInt(process.env.DOCUMENT_DISPOSAL_TIMEOUT_MS || "10000", 10),
};
