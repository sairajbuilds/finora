
import express, { type Express } from "express";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";

import authRoutes from "./routes/auth.routes.js";
import transactionRoutes from "./routes/transaction.routes.js";
import habitRoutes from "./routes/habit.routes.js";
import goalRoutes from "./routes/goal.routes.js";
import wealthRoutes from "./routes/wealth.routes.js";
import dashboardRoutes from "./routes/dashboard.routes.js";
import feedbackRoutes from "./routes/feedback.routes.js";
import adminRoutes from "./routes/admin.routes.js";
import profileRoutes from "./routes/profile.routes.js";

const app: Express = express();

app.use(helmet());

app.use(
  cors({
    origin: process.env.CLIENT_URL,
    credentials: true,
  })
);

app.use(express.json({ limit: "10kb" }));

// Health check should remain accessible even when API limits are reached.
app.get("/api/v1/health", (_req, res) => {
  res.status(200).json({
    success: true,
    message: "Finora API is running",
    timestamp: new Date().toISOString(),
  });
});

// Temporary API performance monitoring
app.use("/api/v1", (req, res, next) => {
  const start = process.hrtime.bigint();

  res.on("finish", () => {
    const durationMs =
      Number(process.hrtime.bigint() - start) / 1_000_000;

    console.log(
      `[API] ${req.method} ${req.originalUrl} | ` +
      `Status: ${res.statusCode} | ` +
      `Duration: ${durationMs.toFixed(2)}ms`
    );
  });

  next();
});

// General API rate limiter
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 300,
  standardHeaders: "draft-8",
  legacyHeaders: false,
  message: {
    success: false,
    message: "Too many requests. Please try again later.",
  },
});

app.use("/api/v1", apiLimiter);

app.use("/api/v1/auth", authRoutes);
app.use("/api/v1/transactions", transactionRoutes);
app.use("/api/v1/habits", habitRoutes);
app.use("/api/v1/goals", goalRoutes);
app.use("/api/v1/wealth", wealthRoutes);
app.use("/api/v1/dashboard", dashboardRoutes);
app.use("/api/v1/feedback", feedbackRoutes);
app.use("/api/v1/admin", adminRoutes);
app.use("/api/v1/profile", profileRoutes);

export default app;
