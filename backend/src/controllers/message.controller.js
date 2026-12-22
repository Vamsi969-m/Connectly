const mongoose = require("mongoose");

const Message = require("../models/message.js");
const Conversation = require("../models/conversation.js");
const Event = require("../models/event.js");
const Connection = require("../models/connnection.js");

const getPrivateOtherId = (conversation, userId) => {
  const other = conversation.participants.find(
    (participantId) => participantId.toString() !== userId.toString()
  );
  return other || null;
};

const canMessagePrivately = async (userA, userB) =>
  Boolean(
    await Connection.exists({
      status: "accepted",
      $or: [
        { sender: userA, receiver: userB },
        { sender: userB, receiver: userA },
      ],
    })
  );

const sendMessage = async (req, res) => {
  try {
    const { conversationId } = req.params;
    const { content } = req.body;

    // Validate conversation ID
    if (!mongoose.Types.ObjectId.isValid(conversationId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid conversation ID",
      });
    }

    // Validate message content
    if (!content || typeof content !== "string" || !content.trim()) {
      return res.status(400).json({
        success: false,
        message: "Message content is required",
      });
    }

    if (content.trim().length > 2000) {
      return res.status(400).json({
        success: false,
        message: "Message cannot exceed 2000 characters",
      });
    }

    // Find conversation
    const conversation = await Conversation.findById(conversationId);

    if (!conversation || !conversation.isActive) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found or inactive",
      });
    }

    // Check conversation membership
    const isMember = conversation.participants.some(
      (participantId) =>
        participantId.toString() === req.user._id.toString()
    );

    if (!isMember) {
      return res.status(403).json({
        success: false,
        message: "You are not a member of this conversation",
      });
    }

    // For event groups, verify current event membership too
    if (conversation.type === "event_group") {
      const event = await Event.findById(conversation.event);

      if (!event) {
        return res.status(404).json({
          success: false,
          message: "Event not found",
        });
      }

      const isOrganizer =
        event.organizer.toString() === req.user._id.toString();

      const isParticipant = event.participants.some(
        (participantId) =>
          participantId.toString() === req.user._id.toString()
      );

      if (!isOrganizer && !isParticipant) {
        return res.status(403).json({
          success: false,
          message: "You no longer have access to this event chat",
        });
      }
    }

    // For private chats, both users must still be connected
    if (conversation.type === "private") {
      const otherId = getPrivateOtherId(conversation, req.user._id);

      if (!otherId || !(await canMessagePrivately(req.user._id, otherId))) {
        return res.status(403).json({
          success: false,
          message: "You can only message people you are connected with",
        });
      }
    }

    // Create message
    const message = await Message.create({
      conversation: conversationId,
      sender: req.user._id,
      content: content.trim(),
      messageType: "text",
    });

    // Update conversation's latest message
    conversation.lastMessage = message._id;
    await conversation.save();

    // Return message with sender details
    const populatedMessage = await Message.findById(message._id)
      .populate("sender", "name profilePicture");

    return res.status(201).json({
      success: true,
      message: "Message sent successfully",
      data: populatedMessage,
    });
  } catch (error) {
    console.error("Send message error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to send message",
    });
  }
};

const getMessages = async (req, res) => {
  try {
    const { conversationId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(conversationId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid conversation ID",
      });
    }

    const conversation = await Conversation.findById(conversationId);

    if (!conversation || !conversation.isActive) {
      return res.status(404).json({
        success: false,
        message: "Conversation not found",
      });
    }

    const isMember = conversation.participants.some(
      (participantId) =>
        participantId.toString() === req.user._id.toString()
    );

    if (!isMember) {
      return res.status(403).json({
        success: false,
        message: "You are not allowed to view these messages",
      });
    }

    // Verify current event membership
    if (conversation.type === "event_group") {
      const event = await Event.findById(conversation.event);

      if (!event) {
        return res.status(404).json({
          success: false,
          message: "Event not found",
        });
      }

      const isOrganizer =
        event.organizer.toString() === req.user._id.toString();

      const isParticipant = event.participants.some(
        (participantId) =>
          participantId.toString() === req.user._id.toString()
      );

      if (!isOrganizer && !isParticipant) {
        return res.status(403).json({
          success: false,
          message: "You no longer have access to this chat",
        });
      }
    }

    // For private chats, both users must still be connected
    if (conversation.type === "private") {
      const otherId = getPrivateOtherId(conversation, req.user._id);

      if (!otherId || !(await canMessagePrivately(req.user._id, otherId))) {
        return res.status(403).json({
          success: false,
          message: "You can only view chats with people you are connected with",
        });
      }
    }

    const messages = await Message.find({
      conversation: conversationId,
      isDeleted: false,
    })
      .populate("sender", "name profilePicture")
      .sort({ createdAt: 1 })
      .limit(50);

    return res.status(200).json({
      success: true,
      count: messages.length,
      messages,
    });
  } catch (error) {
    console.error("Get messages error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to retrieve messages",
    });
  }
};

module.exports = {
  sendMessage,
  getMessages
};