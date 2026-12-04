import { Router } from "express";

import {
  getAdminOverview,
  getAdminUsers,
  getAdminUserById,
  updateUserStatus,
} from "../controllers/admin.controller.js";

import { protect, adminOnly } from "../middleware/auth.middleware.js";
import validate from "../middleware/validate.js";

import { updateUserStatusSchema } from "../validators/admin.validator.js";

const router = Router();

// All routes require authentication and administrator privileges
router.use(protect, adminOnly);

router.get("/overview", getAdminOverview);
router.get("/users", getAdminUsers);
router.get("/users/:id", getAdminUserById);

router.patch(
  "/users/:id/status",
  validate(updateUserStatusSchema),
  updateUserStatus
);

export default router;