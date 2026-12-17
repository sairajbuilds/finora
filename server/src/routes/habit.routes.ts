
import { Router } from "express";

import {
  createHabit,
  getHabits,
  updateHabit,
  deleteHabit,
  completeHabit,
  undoHabitCompletion,
  getHabitHistory,
  getHabitSummary,
} from "../controllers/habit.controller.js";

import { protect } from "../middleware/auth.middleware.js";
import validate from "../middleware/validate.js";

import {
  createHabitSchema,
  updateHabitSchema,
  completeHabitSchema,
} from "../validators/habit.validator.js";

const router = Router();

router.use(protect);

// Keep summary before /:id to avoid route conflicts.
router.get("/summary", getHabitSummary);

router.route("/")
  .get(getHabits)
  .post(validate(createHabitSchema), createHabit);

router.post("/:id/complete", validate(completeHabitSchema), completeHabit);
router.delete("/:id/complete", undoHabitCompletion);
router.get("/:id/history", getHabitHistory);

router.route("/:id")
  .patch(validate(updateHabitSchema), updateHabit)
  .delete(deleteHabit);

export default router;
