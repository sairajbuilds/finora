
import type { RequestHandler } from "express";
import jwt from "jsonwebtoken";

import User from "../models/User.js";

interface JwtPayload {
  userId: string;
}

export const protect: RequestHandler = async (
  req,
  res,
  next
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;

    // Check whether the Authorization header exists
    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      res.status(401).json({
        success: false,
        message: "Authentication required",
      });
      return;
    }

    const token = authHeader.split(" ")[1];

    const secret = process.env.JWT_SECRET;

    if (!secret) {
      throw new Error("JWT_SECRET is not configured");
    }

    // Verify the token
    const decoded = jwt.verify(token, secret) as JwtPayload;

    // Find the user associated with this token
    const user = await User.findById(decoded.userId);

    if (!user || user.isActive === false) {
      res.status(401).json({
        success: false,
        message: "Account is inactive or no longer exists",
      });
      return;
    }

    // Attach user to the request
    req.user = user;

    next();
  } catch (error: unknown) {
    if (error instanceof jwt.JsonWebTokenError) {
      res.status(401).json({
        success: false,
        message: "Invalid or expired token",
      });
      return;
    }

    console.error("Authentication middleware error:", error);

    res.status(500).json({
      success: false,
      message: "Authentication failed",
    });
  }
};

// Restrict access to administrators
export const adminOnly: RequestHandler = (req, res, next): void => {
  if (!req.user || req.user.role !== "admin") {
    res.status(403).json({
      success: false,
      message: "Access denied. Administrator privileges required.",
    });
    return;
  }

  next();
};
