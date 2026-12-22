
const mongoose = require("mongoose");

const connectionSchema = new mongoose.Schema(
  {
    sender: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    receiver: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    status: {
      type: String,
      enum: ["pending", "accepted", "rejected", "cancelled"],
      default: "pending",
    },

    respondedAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

// Prevent duplicate requests in the same direction.
connectionSchema.index(
  { sender: 1, receiver: 1 },
  { unique: true }
);

// Quickly find incoming requests.
connectionSchema.index({ receiver: 1, status: 1 });

const Connection = mongoose.model(
  "Connection",
  connectionSchema
);

module.exports = Connection;
