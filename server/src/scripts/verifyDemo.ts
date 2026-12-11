
import "dotenv/config";
import mongoose from "mongoose";

import User from "../models/User.js";
import Transaction from "../models/Transaction.js";
import Habit from "../models/Habit.js";
import HabitLog from "../models/HabitLog.js";
import SavingsGoal from "../models/SavingsGoal.js";
import GoalContribution from "../models/GoalContribution.js";
import Holding from "../models/Holding.js";
import NetWorthSnapshot from "../models/NetWorthSnapshot.js";

async function verifyDemo(): Promise<void> {
  try {
    await mongoose.connect(process.env.MONGODB_URI!);

    const user = await User.findOne({
      email: "demo@finora.app",
    });

    if (!user) {
      throw new Error("Demo user not found");
    }

    console.log("\n========== FINORA DEMO VERIFICATION ==========");
    console.log("Demo account:", user.email);
    console.log("Account active:", user.isActive);

    const userFilter = { user: user._id };

    console.log("Transactions:          ", await Transaction.countDocuments(userFilter));
    console.log("Habits:                ", await Habit.countDocuments(userFilter));
    console.log("Habit logs:            ", await HabitLog.countDocuments(userFilter));
    console.log("Savings goals:         ", await SavingsGoal.countDocuments(userFilter));
    console.log("Contributions:         ", await GoalContribution.countDocuments(userFilter));
    console.log("Holdings:              ", await Holding.countDocuments(userFilter));
    console.log("Net-worth snapshots:   ", await NetWorthSnapshot.countDocuments(userFilter));

    console.log("===============================================\n");
  } catch (error) {
    console.error("Verification failed:", error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
}

void verifyDemo();
