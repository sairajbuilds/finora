
import "dotenv/config";

import mongoose from "mongoose";

import connectDB from "../config/database.js";
import User from "../models/User.js";
import Transaction from "../models/Transaction.js";
import Habit from "../models/Habit.js";
import HabitLog from "../models/HabitLog.js";
import SavingsGoal from "../models/SavingsGoal.js";
import GoalContribution from "../models/GoalContribution.js";
import Holding from "../models/Holding.js";
import NetWorthSnapshot from "../models/NetWorthSnapshot.js";

const DEMO_EMAIL = "demo@finora.app";
const DEMO_NAME = "Alex Morgan";
const SEED_NOW = new Date();

const toPaise = (rupees: number): number =>
  Math.round(rupees * 100);

const dateAt = (
  year: number,
  month: number,
  day: number,
  hour = 12
): Date => {
  const date = new Date(Date.UTC(year, month, day, hour));

  return date > SEED_NOW ? SEED_NOW : date;
};

const monthStart = (offset: number): Date => {
  const now = new Date();
  return new Date(
    Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - offset, 1)
  );
};

const getPeriodKey = (
  date: Date,
  frequency: "daily" | "weekly" | "monthly"
): string => {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, "0");
  const day = String(date.getUTCDate()).padStart(2, "0");

  if (frequency === "daily") {
    return `${year}-${month}-${day}`;
  }

  if (frequency === "monthly") {
    return `${year}-${month}`;
  }

  const monday = new Date(date);
  const weekday = monday.getUTCDay() || 7;
  monday.setUTCDate(monday.getUTCDate() - weekday + 1);

  const weekYear = monday.getUTCFullYear();
  const weekMonth = String(monday.getUTCMonth() + 1).padStart(2, "0");
  const weekDay = String(monday.getUTCDate()).padStart(2, "0");

  return `${weekYear}-${weekMonth}-${weekDay}`;
};

const seedDemo = async (): Promise<void> => {
  const password = process.env.DEMO_USER_PASSWORD;

if (!password || password.length < 8) {
  throw new Error(
    "Set DEMO_USER_PASSWORD in server/.env (minimum 8 characters)"
  );
}

const mongoUri = process.env.MONGODB_URI;

if (!mongoUri) {
  throw new Error("MONGODB_URI must be configured");
}

const parsedUri = new URL(mongoUri);
const databaseName = parsedUri.pathname.replace(/^\/+/, "").split("/")[0];

const isLocalDatabase = ["localhost", "127.0.0.1", "::1"].includes(
  parsedUri.hostname
);

const isApprovedAtlasDev =
  parsedUri.hostname === "cluster0.n6tipco.mongodb.net" &&
  databaseName === "finora_dev" &&
  process.env.DEMO_SEED_ALLOW_ATLAS === "true";

if (!isLocalDatabase && !isApprovedAtlasDev) {
  throw new Error(
    "Demo seeding is restricted to local MongoDB or explicitly approved finora_dev Atlas database."
  );
}

if (
  !databaseName ||
  process.env.DEMO_SEED_CONFIRM_DATABASE !== databaseName
) {
  throw new Error(
    `Set DEMO_SEED_CONFIRM_DATABASE=${databaseName || "<database-name>"} to confirm the target database.`
  );
}

await connectDB();

console.log("Preparing the dedicated demo account...");

let user = await User.findOne({
  email: {
    $regex: "^\\s*demo@finora\\.app\\s*$",
    $options: "i",
  },
});

  if (user && user.role !== "user") {
    throw new Error(
      "The demo email belongs to a non-user account. No data was changed."
    );
  }

  if (!user) {
    user = await User.create({
      name: DEMO_NAME,
      email: DEMO_EMAIL,
      password,
      role: "user",
      isActive: true,
      profile: {
        currency: "INR",
        monthlyIncomePaise: toPaise(65000),
      },
    });
  } else {
    user.name = DEMO_NAME;
    user.password = password;
    user.isActive = true;
    user.profile = {
      currency: "INR",
      monthlyIncomePaise: toPaise(65000),
    };
    await user.save();
  }

  const userId = user._id;

  // Refresh only records owned by this dedicated demo user.
  await HabitLog.deleteMany({ user: userId });
  await GoalContribution.deleteMany({ user: userId });
  await Transaction.deleteMany({ user: userId });
  await Habit.deleteMany({ user: userId });
  await SavingsGoal.deleteMany({ user: userId });
  await Holding.deleteMany({ user: userId });
  await NetWorthSnapshot.deleteMany({ user: userId });

  // --------------------------------------------------
  // Transactions: six months of realistic activity
  // --------------------------------------------------

  const transactions: Array<Record<string, unknown>> = [];

  for (let offset = 5; offset >= 0; offset--) {
    const start = monthStart(offset);
    const year = start.getUTCFullYear();
    const month = start.getUTCMonth();

    transactions.push(
      {
        user: userId,
        type: "income",
        title: "Monthly salary",
        amountPaise: toPaise(65000),
        category: "Salary",
        description: "Monthly employment income",
        date: dateAt(year, month, 1),
      },
      {
        user: userId,
        type: "expense",
        title: "Monthly rent",
        amountPaise: toPaise(15000),
        category: "Rent",
        description: "Monthly accommodation expense",
        date: dateAt(year, month, 3),
      },
      {
        user: userId,
        type: "expense",
        title: "Groceries",
        amountPaise: toPaise(6500),
        category: "Food",
        description: "Monthly groceries and essentials",
        date: dateAt(year, month, 8),
      },
      {
        user: userId,
        type: "expense",
        title: "Transport",
        amountPaise: toPaise(2800),
        category: "Transport",
        description: "Local travel and commuting",
        date: dateAt(year, month, 12),
      },
      {
        user: userId,
        type: "expense",
        title: "Utilities and internet",
        amountPaise: toPaise(3200),
        category: "Bills",
        description: "Electricity, internet and utilities",
        date: dateAt(year, month, 18),
      }
    );

    if (offset % 2 === 0) {
      transactions.push({
        user: userId,
        type: "income",
        title: "Freelance project",
        amountPaise: toPaise(8000),
        category: "Freelance",
        description: "Additional freelance income",
        date: dateAt(year, month, 22),
      });
    }

    transactions.push({
      user: userId,
      type: "expense",
      title: "Dining and entertainment",
      amountPaise: toPaise(2500),
      category: "Entertainment",
      description: "Dining out and leisure",
      date: dateAt(year, month, 24),
    });
  }

  await Transaction.insertMany(transactions);

  // --------------------------------------------------
  // Habits and completion history
  // --------------------------------------------------

  const habitDefinitions = [
    {
      name: "Save money daily",
      description: "Set aside money for future goals.",
      frequency: "daily" as const,
      targetAmount: 200,
      reminderTime: "20:00",
    },
    {
      name: "Review weekly expenses",
      description: "Review spending and identify unnecessary expenses.",
      frequency: "weekly" as const,
      reminderTime: "19:00",
    },
    {
      name: "Invest every month",
      description: "Make a consistent monthly investment contribution.",
      frequency: "monthly" as const,
      targetAmount: 3000,
      reminderTime: "10:00",
    },
  ];

  const createdHabits = [];

  for (const definition of habitDefinitions) {
    const habit = await Habit.create({
      user: userId,
      ...definition,
      isActive: true,
    });

    createdHabits.push(habit);
  }

  const habitLogs: Array<Record<string, unknown>> = [];
  const now = new Date();

  // Daily habit: recent completed days, with occasional missed days.
  for (let daysAgo = 0; daysAgo < 21; daysAgo++) {
    if (daysAgo % 7 === 5) continue;

    const completedAt = new Date(now);
    completedAt.setUTCDate(completedAt.getUTCDate() - daysAgo);
    completedAt.setUTCHours(18, 30, 0, 0);

    habitLogs.push({
      user: userId,
      habit: createdHabits[0]._id,
      completedAt,
      periodKey: getPeriodKey(completedAt, "daily"),
      note: "Daily savings contribution completed",
    });
  }

  // Weekly habit: six of the last seven weekly periods.
  for (let weeksAgo = 0; weeksAgo < 7; weeksAgo++) {
    if (weeksAgo === 4) continue;

    const completedAt = new Date(now);
    completedAt.setUTCDate(completedAt.getUTCDate() - weeksAgo * 7);
    completedAt.setUTCHours(18, 0, 0, 0);

    habitLogs.push({
      user: userId,
      habit: createdHabits[1]._id,
      completedAt,
      periodKey: getPeriodKey(completedAt, "weekly"),
      note: "Weekly expense review completed",
    });
  }

  // Monthly habit: completed in each of the last six months.
  for (let monthsAgo = 0; monthsAgo < 6; monthsAgo++) {
    const start = monthStart(monthsAgo);
    const completedAt = dateAt(
      start.getUTCFullYear(),
      start.getUTCMonth(),
      15,
      10
    );

    habitLogs.push({
      user: userId,
      habit: createdHabits[2]._id,
      completedAt,
      periodKey: getPeriodKey(completedAt, "monthly"),
      note: "Monthly investment contribution completed",
    });
  }

  await HabitLog.insertMany(habitLogs);

  // --------------------------------------------------
  // Savings goals and matching contributions
  // --------------------------------------------------

  const goalDefinitions = [
    {
      name: "Emergency fund",
      description: "Build a financial safety net.",
      target: 150000,
      contributions: [10000, 12000, 15000, 10000, 8000, 10000],
      daysUntilDeadline: 240,
    },
    {
      name: "New laptop",
      description: "Save for a development laptop upgrade.",
      target: 90000,
      contributions: [8000, 7000, 9000, 6000, 5000, 5000],
      daysUntilDeadline: 150,
    },
    {
      name: "Vacation fund",
      description: "Save for a planned holiday.",
      target: 60000,
      contributions: [4000, 5000, 4000, 6000, 5000],
      daysUntilDeadline: 120,
    },
  ];

  for (const definition of goalDefinitions) {
    const currentAmount = definition.contributions.reduce(
      (total, amount) => total + amount,
      0
    );

    const goal = await SavingsGoal.create({
      user: userId,
      name: definition.name,
      description: definition.description,
      targetAmountPaise: toPaise(definition.target),
      currentAmountPaise: toPaise(currentAmount),
      deadline: new Date(
        now.getTime() + definition.daysUntilDeadline * 86400000
      ),
      status: "active",
    });

    const contributions = definition.contributions.map(
      (amount, index) => ({
        user: userId,
        goal: goal._id,
        amountPaise: toPaise(amount),
        note: "Regular savings contribution",
        contributedAt: dateAt(
          monthStart(Math.min(index, 5)).getUTCFullYear(),
          monthStart(Math.min(index, 5)).getUTCMonth(),
          20
        ),
      })
    );

    await GoalContribution.insertMany(contributions);
  }

  // --------------------------------------------------
  // Current assets and liabilities
  // --------------------------------------------------

  await Holding.insertMany([
    {
      user: userId,
      name: "Primary bank account",
      type: "asset",
      category: "bank_account",
      valuePaise: toPaise(350000),
      description: "Savings account balance",
    },
    {
      user: userId,
      name: "Mutual fund investments",
      type: "asset",
      category: "investment",
      valuePaise: toPaise(250000),
      description: "Long-term mutual fund investments",
    },
    {
      user: userId,
      name: "Emergency cash",
      type: "asset",
      category: "cash",
      valuePaise: toPaise(50000),
      description: "Cash reserves",
    },
    {
      user: userId,
      name: "Education loan",
      type: "liability",
      category: "loan",
      valuePaise: toPaise(100000),
      description: "Outstanding education loan",
    },
    {
      user: userId,
      name: "Credit card outstanding",
      type: "liability",
      category: "credit_card",
      valuePaise: toPaise(20000),
      description: "Current credit card balance",
    },
  ]);

  // --------------------------------------------------
  // Six monthly net-worth snapshots
  // --------------------------------------------------

  const history = [
    { assets: 420000, liabilities: 160000 },
    { assets: 455000, liabilities: 152000 },
    { assets: 490000, liabilities: 145000 },
    { assets: 535000, liabilities: 138000 },
    { assets: 590000, liabilities: 128000 },
    { assets: 650000, liabilities: 120000 },
  ];

  const snapshots = history.map((item, index) => {
    const snapshotDate =
      index === history.length - 1
        ? now
        : new Date(
            monthStart(history.length - 1 - index).getTime() -
              86400000
          );

    const totalAssetsPaise = toPaise(item.assets);
    const totalLiabilitiesPaise = toPaise(item.liabilities);

    return {
      user: userId,
      totalAssetsPaise,
      totalLiabilitiesPaise,
      netWorthPaise: totalAssetsPaise - totalLiabilitiesPaise,
      snapshotDate,
    };
  });

  await NetWorthSnapshot.insertMany(snapshots);

  console.log("\nDemo data seeded successfully.");
  console.log(`Demo email: ${DEMO_EMAIL}`);
  console.log("Demo password: value configured in DEMO_USER_PASSWORD");
  console.log(`Transactions: ${transactions.length}`);
  console.log(`Habits: ${createdHabits.length}`);
  console.log(`Habit logs: ${habitLogs.length}`);
  console.log(`Savings goals: ${goalDefinitions.length}`);
  console.log("Holdings: 5");
  console.log(`Net-worth snapshots: ${snapshots.length}`);
};

seedDemo()
  .catch((error: unknown) => {
    console.error("Demo seeding failed:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
