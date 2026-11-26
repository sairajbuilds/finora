
import { Router } from "express";

import {
  createGoal,
  getGoals,
  getGoal,
  updateGoal,
  deleteGoal,
  addContribution,
  getContributions,
} from "../controllers/goal.controller.js";

import { protect } from "../middleware/auth.middleware.js";
import validate from "../middleware/validate.js";

import {
  createGoalSchema,
  updateGoalSchema,
  contributionSchema,
} from "../validators/goal.validator.js";

const router = Router();

router.use(protect);

router.route("/")
  .get(getGoals)
  .post(validate(createGoalSchema), createGoal);

router.post(
  "/:id/contributions",
  validate(contributionSchema),
  addContribution
);

router.get("/:id/contributions", getContributions);

router.route("/:id")
  .get(getGoal)
  .patch(validate(updateGoalSchema), updateGoal)
  .delete(deleteGoal);

export default router;
