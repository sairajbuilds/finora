import jwt, { type SignOptions } from "jsonwebtoken";

const generateToken = (userId: string): string => {
  const secret = process.env.JWT_SECRET;

  if (!secret) {
    throw new Error("JWT_SECRET is not configured");
  }

  const expiresIn = (
    process.env.JWT_EXPIRES_IN || "1d"
  ) as SignOptions["expiresIn"];

  return jwt.sign({ userId }, secret, { expiresIn });
};

export default generateToken;
