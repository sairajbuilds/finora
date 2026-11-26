
import "dotenv/config";

import mongoose from "mongoose";

import Transaction from "../models/Transaction.js";
import Holding from "../models/Holding.js";
import SavingsGoal from "../models/SavingsGoal.js";
import GoalContribution from "../models/GoalContribution.js";
import NetWorthSnapshot from "../models/NetWorthSnapshot.js";
import User from "../models/User.js";

interface FieldMigration {
  collectionName: string;
  oldField: string;
  newField: string;
  allowNegative?: boolean;
}

const getNestedValue = (
  document: Record<string, unknown>,
  path: string
): unknown => {
  return path.split(".").reduce<unknown>((current, key) => {
    if (
      typeof current !== "object" ||
      current === null
    ) {
      return undefined;
    }

    return (current as Record<string, unknown>)[key];
  }, document);
};

const convertToPaise = (
  value: unknown,
  allowNegative = false
): number => {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new Error(`Invalid monetary value: ${String(value)}`);
  }

  if (!allowNegative && value < 0) {
    throw new Error(`Negative monetary value encountered: ${value}`);
  }

  const paise = Math.round(value * 100);

  if (!Number.isSafeInteger(paise)) {
    throw new Error(`Amount exceeds the safe paise limit: ${value}`);
  }

  return paise;
};

const main = async (): Promise<void> => {
  const mongoUri = process.env.MONGODB_URI;

  if (!mongoUri) {
    throw new Error("MONGODB_URI is not configured");
  }

  await mongoose.connect(mongoUri);

  console.log("Connected to MongoDB.");
  console.log("Preparing financial data migration...\n");

  const db = mongoose.connection.db;

  if (!db) {
    throw new Error("MongoDB database connection is unavailable");
  }

  const migrations: FieldMigration[] = [
    {
      collectionName: Transaction.collection.collectionName,
      oldField: "amount",
      newField: "amountPaise",
    },
    {
      collectionName: Holding.collection.collectionName,
      oldField: "value",
      newField: "valuePaise",
    },
    {
      collectionName: SavingsGoal.collection.collectionName,
      oldField: "targetAmount",
      newField: "targetAmountPaise",
    },
    {
      collectionName: SavingsGoal.collection.collectionName,
      oldField: "currentAmount",
      newField: "currentAmountPaise",
    },
    {
      collectionName: GoalContribution.collection.collectionName,
      oldField: "amount",
      newField: "amountPaise",
    },
    {
      collectionName: NetWorthSnapshot.collection.collectionName,
      oldField: "totalAssets",
      newField: "totalAssetsPaise",
    },
    {
      collectionName: NetWorthSnapshot.collection.collectionName,
      oldField: "totalLiabilities",
      newField: "totalLiabilitiesPaise",
    },
    {
      collectionName: NetWorthSnapshot.collection.collectionName,
      oldField: "netWorth",
      newField: "netWorthPaise",
      allowNegative: true,
    },
    {
      collectionName: User.collection.collectionName,
      oldField: "profile.monthlyIncome",
      newField: "profile.monthlyIncomePaise",
    },
  ];

  // PRE-FLIGHT CHECK
  // Validate all records before changing anything.

  console.log("Running pre-migration checks...");

  for (const migration of migrations) {
    const collection = db.collection(migration.collectionName);

    const conflictFilter = {
      [migration.oldField]: { $exists: true },
      [migration.newField]: { $exists: true },
    };

    const conflicts = await collection.countDocuments(conflictFilter);

    if (conflicts > 0) {
      throw new Error(
        `${migration.collectionName}: ${conflicts} records contain both ` +
        `${migration.oldField} and ${migration.newField}. ` +
        "Resolve these records before migrating."
      );
    }

    const filter = {
      [migration.oldField]: { $exists: true },
      [migration.newField]: { $exists: false },
    };

    const cursor = collection.find(filter, {
      projection: { [migration.oldField]: 1 },
    });

    for await (const document of cursor) {
      const value = getNestedValue(
        document,
        migration.oldField
      );

      convertToPaise(value, migration.allowNegative);
    }
  }

  // Prevent silently reinterpreting non-INR income as INR.
  const users = db.collection(User.collection.collectionName);

  const nonINRUsers = await users.countDocuments({
    "profile.currency": { $exists: true, $ne: "INR" },
    $or: [
      { "profile.monthlyIncome": { $exists: true } },
      { "profile.monthlyIncomePaise": { $exists: true } },
    ],
  });

  if (nonINRUsers > 0) {
    throw new Error(
      `Found ${nonINRUsers} users with non-INR currency and monetary data. ` +
      "Resolve their currency values before proceeding."
    );
  }

  console.log("Pre-migration checks passed.\n");

  // MIGRATION
  // Each update is atomic and safe to retry.
  // The old field is removed only after its new value is written.

  let totalMigrated = 0;

  for (const migration of migrations) {
    const collection = db.collection(migration.collectionName);

    const filter = {
      [migration.oldField]: { $exists: true },
      [migration.newField]: { $exists: false },
    };

    const cursor = collection.find(filter, {
      projection: { [migration.oldField]: 1 },
    });

    let migrated = 0;

    for await (const document of cursor) {
      const value = getNestedValue(
        document,
        migration.oldField
      );

      const paise = convertToPaise(
        value,
        migration.allowNegative
      );

      const result = await collection.updateOne(
        {
          _id: document._id,
          ...filter,
        },
        {
          $set: {
            [migration.newField]: paise,
          },
          $unset: {
            [migration.oldField]: "",
          },
        }
      );

      if (result.modifiedCount === 1) {
        migrated++;
        totalMigrated++;
      }
    }

    console.log(
      `${migration.collectionName}: ${migration.oldField} -> ` +
      `${migration.newField}: ${migrated} records migrated`
    );
  }

  // All accounts now use INR.
  const currencyResult = await users.updateMany(
    { "profile.currency": { $ne: "INR" } },
    { $set: { "profile.currency": "INR" } }
  );

  console.log(
    `\nUser currencies normalized to INR: ${currencyResult.modifiedCount}`
  );

  console.log(`Total field migrations: ${totalMigrated}`);
  console.log("\nFinancial migration completed successfully.");
};

main()
  .catch((error: unknown) => {
    console.error("\nFinancial migration failed:");

    if (error instanceof Error) {
      console.error(error.message);
    } else {
      console.error(error);
    }

    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
  });
