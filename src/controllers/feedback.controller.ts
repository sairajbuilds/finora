
import type { RequestHandler } from "express";

import Feedback from "../models/Feedback.js";
import { feedbackQuerySchema } from "../validators/feedback.validator.js";

// Submit feedback
export const createFeedback: RequestHandler = async (
  req,
  res
): Promise<void> => {
  try {
    const { type, subject, message } = req.body;

    const feedback = await Feedback.create({
      user: req.user!._id,
      type,
      subject,
      message,
    });

    res.status(201).json({
      success: true,
      message: "Feedback submitted successfully",
      data: feedback,
    });
  } catch (error: unknown) {
    console.error("Create feedback error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to submit feedback",
    });
  }
};

// Get feedback submitted by the authenticated user
export const getMyFeedback: RequestHandler = async (
  req,
  res
): Promise<void> => {
  try {
    const feedback = await Feedback.find({
      user: req.user!._id,
    }).sort({ createdAt: -1 });

    res.status(200).json({
      success: true,
      count: feedback.length,
      data: feedback,
    });
  } catch (error: unknown) {
    console.error("Get my feedback error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch feedback",
    });
  }
};

// Admin: Get all feedback with filters and pagination
export const getAllFeedback: RequestHandler = async (
  req,
  res
): Promise<void> => {
  try {
    const parsed = feedbackQuerySchema.safeParse(req.query);

    if (!parsed.success) {
      res.status(400).json({
        success: false,
        message: "Invalid query parameters",
        errors: parsed.error.issues,
      });
      return;
    }

    const { status, type, page, limit } = parsed.data;

    const filter: {
      status?: "pending" | "reviewed" | "resolved" | "dismissed";
      type?: "bug" | "feature" | "general";
    } = {};

    if (status) filter.status = status;
    if (type) filter.type = type;

    const [feedback, total] = await Promise.all([
      Feedback.find(filter)
        .populate("user", "name email")
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      Feedback.countDocuments(filter),
    ]);

    res.status(200).json({
      success: true,
      count: feedback.length,
      pagination: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
      },
      data: feedback,
    });
  } catch (error: unknown) {
    console.error("Get all feedback error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch feedback",
    });
  }
};

// Admin: Update feedback status
export const updateFeedbackStatus: RequestHandler = async (
  req,
  res
): Promise<void> => {
  try {
    const id = req.params.id;

    if (typeof id !== "string") {
      res.status(400).json({
        success: false,
        message: "Invalid feedback ID",
      });
      return;
    }

    const feedback = await Feedback.findByIdAndUpdate(
      id,
      { status: req.body.status },
      { new: true, runValidators: true }
    );

    if (!feedback) {
      res.status(404).json({
        success: false,
        message: "Feedback not found",
      });
      return;
    }

    res.status(200).json({
      success: true,
      message: "Feedback status updated successfully",
      data: feedback,
    });
  } catch (error: unknown) {
    console.error("Update feedback status error:", error);
    res.status(500).json({
      success: false,
      message: "Failed to update feedback status",
    });
  }
};
