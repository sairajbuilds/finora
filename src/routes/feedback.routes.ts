import { Router } from "express";

import {
  createFeedback,
  getMyFeedback,
  getAllFeedback,
  updateFeedbackStatus,
} from "../controllers/feedback.controller.js";

import { protect, adminOnly } from "../middleware/auth.middleware.js";
import validate from "../middleware/validate.js";

import {
  createFeedbackSchema,
  updateFeedbackStatusSchema,
} from "../validators/feedback.validator.js";

const router = Router();

router.use(protect);

// Regular user endpoints
router.route("/")
  .post(validate(createFeedbackSchema), createFeedback)
  .get(getMyFeedback);

// Admin-only endpoints
router.get("/admin", adminOnly, getAllFeedback);

router.patch(
  "/admin/:id/status",
  adminOnly,
  validate(updateFeedbackStatusSchema),
  updateFeedbackStatus
);

export default router;