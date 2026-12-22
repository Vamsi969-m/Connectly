const mongoose = require("mongoose");
const Block = require("../models/block");
const Report = require("../models/report");
const User = require("../models/user");
const Connection = require("../models/connnection");

const VALID_REPORT_CATEGORIES = [
  "harassment",
  "fake_profile",
  "spam",
  "inappropriate_content",
  "fake_event",
  "safety_concern",
  "other",
];

// BLOCK A USER
const blockUser = async (req, res) => {
  try {
    const { userId } = req.params;
    const { reason } = req.body || {};

    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID",
      });
    }

    if (userId === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        message: "You cannot block yourself",
      });
    }

    const target = await User.findById(userId);
    if (!target) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const block = await Block.findOneAndUpdate(
      { blocker: req.user._id, blockedUser: userId },
      {
        $set: {
          reason: typeof reason === "string" ? reason.trim().slice(0, 300) : "",
        },
      },
      { upsert: true, new: true, setDefaultsOnInsert: true }
    );

    // Clean up any existing connections between these two users
    await Connection.deleteMany({
      $or: [
        { sender: req.user._id, receiver: userId },
        { sender: userId, receiver: req.user._id },
      ],
    });

    return res.status(200).json({
      success: true,
      message: "User blocked successfully",
      block,
    });
  } catch (error) {
    console.error("Block user error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to block user",
    });
  }
};

// UNBLOCK A USER
const unblockUser = async (req, res) => {
  try {
    const { userId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID",
      });
    }

    await Block.findOneAndDelete({
      blocker: req.user._id,
      blockedUser: userId,
    });

    return res.status(200).json({
      success: true,
      message: "User unblocked successfully",
    });
  } catch (error) {
    console.error("Unblock user error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to unblock user",
    });
  }
};

// GET MY BLOCKED USERS
const getBlockedUsers = async (req, res) => {
  try {
    const blocks = await Block.find({ blocker: req.user._id })
      .populate("blockedUser", "name profilePicture")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      blocks,
    });
  } catch (error) {
    console.error("Get blocked users error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch blocked users",
    });
  }
};

// SUBMIT A REPORT (user, event, or message)
const createReport = async (req, res) => {
  try {
    const {
      reportedUser = null,
      reportedEvent = null,
      reportedMessage = null,
      category,
      description,
    } = req.body;

    if (!reportedUser && !reportedEvent && !reportedMessage) {
      return res.status(400).json({
        success: false,
        message: "Please specify what you are reporting",
      });
    }

    if (!VALID_REPORT_CATEGORIES.includes(category)) {
      return res.status(400).json({
        success: false,
        message: "Invalid report category",
      });
    }

    if (
      !description ||
      typeof description !== "string" ||
      description.trim().length < 5
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide a brief description (at least 5 characters)",
      });
    }

    const report = await Report.create({
      reporter: req.user._id,
      reportedUser,
      reportedEvent,
      reportedMessage,
      category,
      description: description.trim().slice(0, 1000),
    });

    return res.status(201).json({
      success: true,
      message: "Report submitted. Thank you for keeping Connectly safe.",
      report,
    });
  } catch (error) {
    console.error("Create report error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to submit report",
    });
  }
};

module.exports = {
  blockUser,
  unblockUser,
  getBlockedUsers,
  createReport,
};
