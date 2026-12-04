import { Router } from "express";

import {
  getProfile,
  updateProfile,
  changePassword,
} from "../controllers/profile.controller.js";

import { protect } from "../middleware/auth.middleware.js";
import validate from "../middleware/validate.js";

import {
  updateProfileSchema,
  changePasswordSchema,
} from "../validators/profile.validator.js";

const router = Router();

router.use(protect);

router.get("/", getProfile);

router.patch(
  "/",
  validate(updateProfileSchema),
  updateProfile
);

router.patch(
  "/password",
  validate(changePasswordSchema),
  changePassword
);

export default router;