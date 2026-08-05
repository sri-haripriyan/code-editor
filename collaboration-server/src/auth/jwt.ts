import jwt from "jsonwebtoken";
import { config } from "../config";

export interface TokenPayload {
  sub: string; // Username is placed in subject claims
  iat: number;
  exp: number;
}

export const verifyToken = (token: string): TokenPayload => {
  try {
    return jwt.verify(token, config.jwtSecret) as TokenPayload;
  } catch (error: any) {
    throw new Error(`JWT Verification Failed: ${error.message}`);
  }
};
