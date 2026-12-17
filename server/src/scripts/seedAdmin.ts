
import "dotenv/config";

import mongoose from "mongoose";

import connectDB from "../config/database.js";
import User from "../models/User.js";

const seedAdmin = async (): Promise<void> => {
  try {
    const name = process.env.ADMIN_NAME;
    const email = process.env.ADMIN_EMAIL;
    const password = process.env.ADMIN_PASSWORD;

    if (!name || !email || !password) {
      throw new Error(
        "ADMIN_NAME, ADMIN_EMAIL and ADMIN_PASSWORD must be configured"
      );
    }

    if (password.length < 8) {
      throw new Error("Admin password must be at least 8 characters");
    }


    await connectDB();

    const normalizedEmail = email.trim().toLowerCase();

    const escapedEmail = normalizedEmail.replace(
      /[.*+?^${}()|[\]\\]/g,
      "\\$&"
    );

    const existingAdmin = await User.findOne({
      email: {
        $regex: `^\\s*${escapedEmail}\\s*$`,
        $options: "i",
      },
    });


    if (existingAdmin) {
      throw new Error(
        "An account with this email already exists. No changes were made."
      );
    }

    const admin = await User.create({
      name,
      email: normalizedEmail,
      password,
      role: "admin",
      isActive: true,
    });

    console.log("Administrator created successfully!");
    console.log(`Admin email: ${admin.email}`);
    console.log(`Admin ID: ${admin._id}`);
  } catch (error: unknown) {
    console.error("Admin seeding failed:", error);
    process.exitCode = 1;
  } finally {
    await mongoose.disconnect();
  }
};

seedAdmin();
