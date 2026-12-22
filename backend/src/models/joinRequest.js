
const mongoose = require("mongoose");

const joinRequestSchema = new mongoose.Schema(
  {
    event: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Event",
      required: true,
    },

    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    message: {
      type: String,
      trim: true,
      maxlength: 300,
      default: "",
    },

    status: {
      type: String,
      enum: ["pending", "accepted", "rejected", "cancelled"],
      default: "pending",
    },

    reviewedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Prevent duplicate requests for the same event and user.
joinRequestSchema.index(
  { event: 1, user: 1 },
  { unique: true }
);

// Help organizers find pending requests.
joinRequestSchema.index({ event: 1, status: 1 });

const JoinRequest = mongoose.model(
  "JoinRequest",
  joinRequestSchema
);

module.exports = JoinRequest;
