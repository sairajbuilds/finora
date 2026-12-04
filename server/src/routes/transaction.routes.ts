
import { Router } from "express";

import {
  createTransaction,
  getTransactions,
  getTransaction,
  updateTransaction,
  deleteTransaction,
  getTransactionSummary,
  getMonthlySpendingReport,
} from "../controllers/transaction.controller.js";

import { protect } from "../middleware/auth.middleware.js";
import validate from "../middleware/validate.js";

import {
  createTransactionSchema,
  updateTransactionSchema,
} from "../validators/transaction.validator.js";

const router = Router();

// All transaction routes require authentication
router.use(protect);

// Summary must come before /:id
router.get("/summary", getTransactionSummary);
router.get("/monthly-report", getMonthlySpendingReport);

router.route("/")
  .get(getTransactions)
  .post(validate(createTransactionSchema), createTransaction);

router.route("/:id")
  .get(getTransaction)
  .patch(validate(updateTransactionSchema), updateTransaction)
  .delete(deleteTransaction);

export default router;
