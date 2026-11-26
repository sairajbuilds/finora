import { Router } from "express";

import {
  getDashboardOverview,
  getCashflow,
  getRecentTransactions,
  getHabitProgress,
  getGoalsProgress,
} from "../controllers/dashboard.controller.js";

import { protect } from "../middleware/auth.middleware.js";

const router = Router();

router.use(protect);

router.get("/overview", getDashboardOverview);
router.get("/cashflow", getCashflow);
router.get("/recent-transactions", getRecentTransactions);
router.get("/habit-progress", getHabitProgress);
router.get("/goals-progress", getGoalsProgress);

export default router;