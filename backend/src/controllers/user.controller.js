
const User = require("../models/user.js");
const bcrypt = require("bcrypt");
const Event = require("../models/event");
const JoinRequest = require("../models/joinRequest");
const Connection = require("../models/connnection");
const Block = require("../models/block");
const Report = require("../models/report");
const Notification = require("../models/notification");
const Message = require("../models/message");
const Conversation = require("../models/conversation");


// GET LOGGED-IN USER PROFILE
const getMyProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user._id).select(
      "-password"
    );

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    res.status(200).json({
      success: true,
      user,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Unable to fetch profile",
    });
  }
};

// UPDATE LOGGED-IN USER PROFILE
const updateProfile = async (req, res) => {
  try {
    const { name, bio, interests, profilePicture } = req.body;

    const updates = {};

    if (name !== undefined) {
      if (typeof name !== "string" || name.trim().length < 2) {
        return res.status(400).json({
          success: false,
          message: "Name must contain at least 2 characters",
        });
      }

      updates.name = name.trim();
    }

    if (bio !== undefined) {
      if (typeof bio !== "string" || bio.length > 300) {
        return res.status(400).json({
          success: false,
          message: "Bio cannot exceed 300 characters",
        });
      }

      updates.bio = bio;
    }

    if (interests !== undefined) {
      if (
        !Array.isArray(interests) ||
        interests.length > 20 ||
        !interests.every(
          (interest) =>
            typeof interest === "string" &&
            interest.trim().length > 0 &&
            interest.length <= 50
        )
      ) {
        return res.status(400).json({
          success: false,
          message: "Please provide valid interests",
        });
      }

      updates.interests = interests.map((item) => item.trim());
    }

    if (profilePicture !== undefined) {
      if (typeof profilePicture !== "string") {
        return res.status(400).json({
          success: false,
          message: "Invalid profile picture URL",
        });
      }

      updates.profilePicture = profilePicture;
    }

    const user = await User.findByIdAndUpdate(
      req.user._id,
      { $set: updates },
      {
        new: true,
        runValidators: true,
      }
    ).select("-password");

    res.status(200).json({
      success: true,
      message: "Profile updated successfully",
      user,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Unable to update profile",
    });
  }
};

// GET ANOTHER USER'S PUBLIC PROFILE
const getPublicProfile = async (req, res) => {
  try {
    const user = await User.findOne({
      _id: req.params.id,
      isActive: true,
    }).select("name profilePicture bio interests createdAt");

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    res.status(200).json({
      success: true,
      user,
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      message: "Unable to fetch user profile",
    });
  }
};

// CHANGE LOGGED-IN USER PASSWORD
const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!currentPassword || !newPassword) {
      return res.status(400).json({
        success: false,
        message: "Current password and new password are required",
      });
    }

    if (typeof newPassword !== "string" || newPassword.length < 8) {
      return res.status(400).json({
        success: false,
        message: "New password must contain at least 8 characters",
      });
    }

    const user = await User.findById(req.user._id).select("+password");
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const isMatch = await bcrypt.compare(currentPassword, user.password);
    if (!isMatch) {
      return res.status(401).json({
        success: false,
        message: "Current password is incorrect",
      });
    }

    user.password = await bcrypt.hash(newPassword, 12);
    await user.save();

    return res.status(200).json({
      success: true,
      message: "Password updated successfully",
    });
  } catch (error) {
    console.error("Change password error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to change password",
    });
  }
};


// DELETE LOGGED-IN USER ACCOUNT AND RELATED DATA
const deleteMyAccount = async (req, res) => {
  try {
    const userId = req.user._id;

    const hostedEvents = await Event.find({ organizer: userId }).select("_id");
    const hostedEventIds = hostedEvents.map((event) => event._id);
    const conversations = await Conversation.find({ participants: userId }).select(
      "_id type"
    );
    const privateConversationIds = conversations
      .filter((conversation) => conversation.type === "private")
      .map((conversation) => conversation._id);
    const groupConversationIds = conversations
      .filter((conversation) => conversation.type !== "private")
      .map((conversation) => conversation._id);

    await Promise.all([
      Event.deleteMany({ organizer: userId }),
      Event.updateMany(
        { participants: userId },
        { $pull: { participants: userId } }
      ),
      JoinRequest.deleteMany({
        $or: [{ user: userId }, { event: { $in: hostedEventIds } }],
      }),
      Connection.deleteMany({
        $or: [{ sender: userId }, { receiver: userId }],
      }),
      Block.deleteMany({
        $or: [{ blocker: userId }, { blockedUser: userId }],
      }),
      Report.deleteMany({ reporter: userId }),
      Notification.deleteMany({
        $or: [{ recipient: userId }, { sender: userId }],
      }),
      Conversation.deleteMany({ _id: { $in: privateConversationIds } }),
      Message.deleteMany({
        $or: [
          { conversation: { $in: privateConversationIds } },
          { sender: userId },
        ],
      }),
      Conversation.updateMany(
        { _id: { $in: groupConversationIds } },
        { $pull: { participants: userId } }
      ),
    ]);

    await User.findByIdAndDelete(userId);

    return res.status(200).json({
      success: true,
      message: "Account deleted successfully",
    });
  } catch (error) {
    console.error("Delete account error:", error);
    return res.status(500).json({
      success: false,
      message: "Unable to delete account",
    });
  }
};

module.exports = {
  getMyProfile,
  updateProfile,
  getPublicProfile,
  changePassword,
  deleteMyAccount,
};
