const mongoose = require("mongoose");
const Conversation = require("../models/conversation.js");
const Event = require("../models/event.js");
const Message = require("../models/message.js");
const User = require("../models/user.js");
const Block = require("../models/block.js");
const Connection = require("../models/connnection.js");

const areConnected = async (userA, userB) =>
  Boolean(
    await Connection.exists({
      status: "accepted",
      $or: [
        { sender: userA, receiver: userB },
        { sender: userB, receiver: userA },
      ],
    })
  );

const getMyConversations = async (req, res) => {
  try {
    const userId = req.user._id;

    const conversations = await Conversation.find({
      participants: userId,
      isActive: true,
    })
      .populate("participants", "name profilePicture")
      .populate("event", "title category image date status")
      .populate({
        path: "lastMessage",
        select: "content sender createdAt messageType",
        populate: { path: "sender", select: "name" },
      })
      .sort({ updatedAt: -1 });

    // Hide private chats with people who are no longer connections.
    const acceptedConnections = await Connection.find({
      status: "accepted",
      $or: [{ sender: userId }, { receiver: userId }],
    }).select("sender receiver");

    const connectedIds = new Set(
      acceptedConnections.map((conn) =>
        (conn.sender.toString() === userId.toString()
          ? conn.receiver
          : conn.sender
        ).toString()
      )
    );

    const visibleConversations = conversations.filter((conv) => {
      if (conv.type !== "private") return true;
      const other = conv.participants.find(
        (participant) => participant._id.toString() !== userId.toString()
      );
      return Boolean(other) && connectedIds.has(other._id.toString());
    });

    const enriched = await Promise.all(
      visibleConversations.map(async (conv) => {
        const unreadCount = await Message.countDocuments({
          conversation: conv._id,
          sender: { $ne: userId },
          isDeleted: false,
          readBy: { $ne: userId },
        });

        return {
          ...conv.toObject(),
          unreadCount,
        };
      })
    );

    return res.status(200).json({
      success: true,
      count: enriched.length,
      conversations: enriched,
    });
  } catch (error) {
    console.error("Get my conversations error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch conversations",
    });
  }
};

const getOrCreatePrivateConversation = async (req, res) => {
  try {
    const { userId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID",
      });
    }

    if (userId === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        message: "You cannot start a private conversation with yourself",
      });
    }

    const targetUser = await User.findOne({ _id: userId, isActive: true });
    if (!targetUser) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const blocked = await Block.findOne({
      $or: [
        { blocker: req.user._id, blockedUser: userId },
        { blocker: userId, blockedUser: req.user._id },
      ],
    });

    if (blocked) {
      return res.status(403).json({
        success: false,
        message: "Messaging is unavailable between blocked users",
      });
    }

    const connected = await areConnected(req.user._id, userId);

    if (!connected) {
      return res.status(403).json({
        success: false,
        message: "You can only message people you are connected with",
      });
    }

    let conversation = await Conversation.findOne({
      type: "private",
      participants: { $all: [req.user._id, userId], $size: 2 },
    })
      .populate("participants", "name profilePicture")
      .populate("lastMessage");

    if (!conversation) {
      conversation = await Conversation.create({
        type: "private",
        participants: [req.user._id, userId],
        isActive: true,
      });

      conversation = await Conversation.findById(conversation._id)
        .populate("participants", "name profilePicture")
        .populate("lastMessage");
    }

    return res.status(200).json({
      success: true,
      conversation,
    });
  } catch (error) {
    console.error("Private conversation error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to start conversation",
    });
  }
};

const getEventConversation = async (req, res) => {
  try {
    const { eventId } = req.params;

    // Validate event ID
    if (!mongoose.Types.ObjectId.isValid(eventId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid event ID",
      });
    }

    // Find event
    const event = await Event.findById(eventId);

    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found",
      });
    }

    // Check organizer or accepted participant
    const isOrganizer =
      event.organizer.toString() === req.user._id.toString();

    const isParticipant = event.participants.some(
      (participantId) =>
        participantId.toString() === req.user._id.toString()
    );

    if (!isOrganizer && !isParticipant) {
      return res.status(403).json({
        success: false,
        message: "You are not allowed to access this event chat",
      });
    }

    // Find existing event group conversation
    let conversation = await Conversation.findOne({
      event: eventId,
      type: "event_group",
    }).populate("participants", "name profilePicture");

    // Create conversation if it does not exist
    if (!conversation) {
      const participants = [event.organizer, ...event.participants];

      conversation = await Conversation.create({
        type: "event_group",
        event: eventId,
        participants,
        isActive: true,
      });

      conversation = await Conversation.findById(conversation._id).populate(
        "participants",
        "name profilePicture"
      );
    }

    return res.status(200).json({
      success: true,
      conversation,
    });
  } catch (error) {
    console.error("Get event conversation error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve event conversation",
    });
  }
};

module.exports = {
  getMyConversations,
  getOrCreatePrivateConversation,
  getEventConversation,
};
