import { Router } from "express";

import {
  getWealthOverview,
  getHoldings,
  createHolding,
  updateHolding,
  deleteHolding,
  createNetWorthSnapshot,
  getNetWorthHistory,
} from "../controllers/wealth.controller.js";

import { protect } from "../middleware/auth.middleware.js";
import validate from "../middleware/validate.js";

import {
  createHoldingSchema,
  updateHoldingSchema,
} from "../validators/wealth.validator.js";

const router = Router();

router.use(protect);

// Wealth overview
router.get("/overview", getWealthOverview);

// Net worth history
router.route("/history")
  .get(getNetWorthHistory)
  .post(createNetWorthSnapshot);

// Holdings
router.route("/holdings")
  .get(getHoldings)
  .post(validate(createHoldingSchema), createHolding);

router.route("/holdings/:id")
  .patch(validate(updateHoldingSchema), updateHolding)
  .delete(deleteHolding);

export default router;