const { Server } = require("socket.io");
const jwt = require("jsonwebtoken");
const User = require("../models/user");
const Conversation = require("../models/conversation");
const Event = require("../models/event");
const mongoose = require("mongoose");
const Message = require("../models/message.js");
const Block = require("../models/block.js");
const Connection = require("../models/connnection.js");
const { isAllowedOrigin } = require("../config/cors");

const canJoinConversation = async (conversationId, userId) => {
  if (!mongoose.Types.ObjectId.isValid(conversationId)) {
    return false;
  }

  const conversation = await Conversation.findById(conversationId);

  if (!conversation || !conversation.isActive) {
    return false;
  }

  const isMember = conversation.participants.some(
    (participantId) => participantId.toString() === userId.toString()
  );

  if (!isMember) {
    return false;
  }

  if (conversation.type === "private") {
    const otherId = conversation.participants.find(
      (participantId) => participantId.toString() !== userId.toString()
    );
    if (otherId) {
      const blocked = await Block.findOne({
        $or: [
          { blocker: userId, blockedUser: otherId },
          { blocker: otherId, blockedUser: userId },
        ],
      });
      if (blocked) return false;

      const connected = await Connection.exists({
        status: "accepted",
        $or: [
          { sender: userId, receiver: otherId },
          { sender: otherId, receiver: userId },
        ],
      });
      if (!connected) return false;
    }
  }

  if (conversation.type === "event_group") {
    const event = await Event.findById(conversation.event);

    if (!event) {
      return false;
    }

    const isOrganizer =
      event.organizer.toString() === userId.toString();

    const isParticipant = event.participants.some(
      (participantId) => participantId.toString() === userId.toString()
    );

    return isOrganizer || isParticipant;
  }

  return true;
};

const initializeSocket = (httpServer) => {
  const io = new Server(httpServer, {
    cors: {
      origin: (origin, callback) => callback(null, isAllowedOrigin(origin)),
      methods: ["GET", "POST"],
      credentials: true,
    },
  });

  // Authenticate every Socket.IO connection
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth.token;

      if (!token) {
        return next(new Error("Authentication token required"));
      }

      const decoded = jwt.verify(token, process.env.JWT_SECRET);

      const user = await User.findById(decoded.id);

      if (!user || !user.isActive || user.emailVerified === false) {
        return next(new Error("User not authorized"));
      }

      socket.user = user;

      next();
    } catch (error) {
      next(new Error("Invalid or expired token"));
    }
  });

  io.on("connection", (socket) => {
    console.log(`User connected: ${socket.user._id}`);

    const userRoom = `user:${socket.user._id.toString()}`;

    socket.join(userRoom);

    console.log(`User connected to notification room: ${userRoom}`);
    // Mark messages as read
socket.on("mark_messages_read", async (conversationId) => {
  try {
    const allowed = await canJoinConversation(
      conversationId,
      socket.user._id
    );

    if (!allowed) {
      return socket.emit("chat_error", {
        message: "You are not authorized to read these messages",
      });
    }

    const roomId = `conversation:${conversationId}`;

    if (!socket.rooms.has(roomId)) return;

    // Mark other users' messages as read
    await Message.updateMany(
      {
        conversation: conversationId,
        sender: { $ne: socket.user._id },
        isDeleted: false,
        readBy: { $ne: socket.user._id },
      },
      {
        $addToSet: {
          readBy: socket.user._id,
        },
      }
    );

    // Notify other members
    socket.to(roomId).emit("messages_read", {
      conversationId,
      userId: socket.user._id,
      readAt: new Date(),
    });

  } catch (error) {
    console.error("Mark messages read error:", error);
  }
});

    socket.on("send_message", async (data) => {
  try {
    const { conversationId, content } = data || {};

    if (!mongoose.Types.ObjectId.isValid(conversationId)) {
      return socket.emit("chat_error", {
        message: "Invalid conversation ID",
      });
    }

    if (
      typeof content !== "string" ||
      !content.trim() ||
      content.trim().length > 2000
    ) {
      return socket.emit("chat_error", {
        message: "Message must contain 1–2000 characters",
      });
    }

    // Verify conversation membership
    const allowed = await canJoinConversation(
      conversationId,
      socket.user._id
    );

    if (!allowed) {
      return socket.emit("chat_error", {
        message: "You are not authorized to send messages",
      });
    }

    const roomId = `conversation:${conversationId}`;

    // Confirm this socket has joined the room
    if (!socket.rooms.has(roomId)) {
      return socket.emit("chat_error", {
        message: "Join the conversation before sending messages",
      });
    }

    // Save message in MongoDB
    const message = await Message.create({
      conversation: conversationId,
      sender: socket.user._id,
      content: content.trim(),
      messageType: "text",
    });

    // Update latest message
    await Conversation.findByIdAndUpdate(conversationId, {
      lastMessage: message._id,
    });

    const populatedMessage = await Message.findById(message._id)
      .populate("sender", "name profilePicture");

    // Broadcast to everyone in the room
    io.to(roomId).emit("new_message", populatedMessage);

  } catch (error) {
    console.error("Socket send message error:", error);

    socket.emit("chat_error", {
      message: "Failed to send message",
    });
  }
});

// User starts typing
socket.on("typing_start", async (conversationId) => {
  try {
    const allowed = await canJoinConversation(
      conversationId,
      socket.user._id
    );

    if (!allowed) return;

    const roomId = `conversation:${conversationId}`;

    if (!socket.rooms.has(roomId)) return;

    socket.to(roomId).emit("user_typing", {
      userId: socket.user._id,
      name: socket.user.name,
      conversationId,
    });
  } catch (error) {
    console.error("Typing start error:", error);
  }
});

// User stops typing
socket.on("typing_stop", async (conversationId) => {
  try {
    const allowed = await canJoinConversation(
      conversationId,
      socket.user._id
    );

    if (!allowed) return;

    const roomId = `conversation:${conversationId}`;

    if (!socket.rooms.has(roomId)) return;

    socket.to(roomId).emit("user_stopped_typing", {
      userId: socket.user._id,
      conversationId,
    });
  } catch (error) {
    console.error("Typing stop error:", error);
  }
});

    // Join conversation room
    socket.on("join_conversation", async (conversationId) => {
      try {
        const allowed = await canJoinConversation(
          conversationId,
          socket.user._id
        );

        if (!allowed) {
          socket.emit("chat_error", {
            message: "You are not allowed to join this conversation",
          });
          return;
        }

        const roomId = `conversation:${conversationId}`;

        await socket.join(roomId);

        socket.emit("conversation_joined", {
          conversationId,
          message: "Successfully joined conversation",
        });

        console.log(`${socket.user._id} joined ${roomId}`);
      } catch (error) {
        console.error("Join conversation error:", error);

        socket.emit("chat_error", {
          message: "Unable to join conversation",
        });
      }
    });

    // Leave conversation room
    socket.on("leave_conversation", async (conversationId) => {
      try {
        if (!mongoose.Types.ObjectId.isValid(conversationId)) {
          return;
        }

        const roomId = `conversation:${conversationId}`;

        await socket.leave(roomId);

        socket.emit("conversation_left", {
          conversationId,
          message: "Successfully left conversation",
        });

        console.log(`${socket.user._id} left ${roomId}`);
      } catch (error) {
        console.error("Leave conversation error:", error);
      }
    });

    socket.on("disconnect", () => {
      console.log(`User disconnected: ${socket.user._id}`);
    });
  });

  return io;
};

module.exports = initializeSocket;