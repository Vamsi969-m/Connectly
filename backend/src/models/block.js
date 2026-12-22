
const mongoose = require("mongoose");

const blockSchema = new mongoose.Schema(
  {
    blocker: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    blockedUser: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    reason: {
      type: String,
      trim: true,
      maxlength: 300,
      default: "",
    },
  },
  {
    timestamps: true,
  }
);

// Prevent duplicate blocking records.
blockSchema.index(
  { blocker: 1, blockedUser: 1 },
  { unique: true }
);

// Find all users blocked by a particular user.
blockSchema.index({ blocker: 1 });

const Block = mongoose.model("Block", blockSchema);

module.exports = Block;
