const mongoose = require("mongoose");
const Connection = require("../models/connnection");
const User = require("../models/user");
const Block = require("../models/block");
const { createNotification } = require("../services/notification.service");
const NOTIFICATION_TYPES = require("../utils/notificationTypes");

const getBlockedUserIds = async (currentUserId) => {
  const blocks = await Block.find({
    $or: [{ blocker: currentUserId }, { blockedUser: currentUserId }],
  }).select("blocker blockedUser");

  const blockedSet = new Set();
  blocks.forEach((b) => {
    if (b.blocker.toString() !== currentUserId.toString()) {
      blockedSet.add(b.blocker.toString());
    }
    if (b.blockedUser.toString() !== currentUserId.toString()) {
      blockedSet.add(b.blockedUser.toString());
    }
  });
  return Array.from(blockedSet);
};

const getAcceptedFriendSet = async (userId) => {
  const accepted = await Connection.find({
    status: "accepted",
    $or: [{ sender: userId }, { receiver: userId }],
  }).select("sender receiver");

  const set = new Set();
  accepted.forEach((conn) => {
    const otherId =
      conn.sender.toString() === userId.toString()
        ? conn.receiver.toString()
        : conn.sender.toString();
    set.add(otherId);
  });
  return set;
};

// DISCOVER PEOPLE (excludes self & blocked users; never exposes email or coordinates)
const discoverPeople = async (req, res) => {
  try {
    const currentUserId = req.user._id;
    const blockedIds = await getBlockedUserIds(currentUserId);
    const excludeIds = [currentUserId, ...blockedIds];

    const [users, myConnections, myFriendsSet] = await Promise.all([
      User.find({
        _id: { $nin: excludeIds },
        isActive: true,
      })
        .select("name profilePicture bio interests createdAt")
        .sort({ createdAt: -1 })
        .limit(50),
      Connection.find({
        $or: [{ sender: currentUserId }, { receiver: currentUserId }],
      }),
      getAcceptedFriendSet(currentUserId),
    ]);

    // Map each other user to their current connection status with req.user
    const connectionByUser = new Map();
    myConnections.forEach((conn) => {
      const isSender = conn.sender.toString() === currentUserId.toString();
      const otherId = isSender
        ? conn.receiver.toString()
        : conn.sender.toString();

      let relationStatus = "none";
      if (conn.status === "accepted") {
        relationStatus = "accepted";
      } else if (conn.status === "pending") {
        relationStatus = isSender ? "pending_sent" : "pending_received";
      }

      if (relationStatus !== "none") {
        connectionByUser.set(otherId, {
          status: relationStatus,
          connectionId: conn._id,
        });
      }
    });

    // Compute mutual connection counts for discovered users
    const people = await Promise.all(
      users.map(async (person) => {
        const personFriendsSet = await getAcceptedFriendSet(person._id);
        let mutualCount = 0;
        myFriendsSet.forEach((friendId) => {
          if (personFriendsSet.has(friendId)) {
            mutualCount += 1;
          }
        });

        const rel = connectionByUser.get(person._id.toString()) || {
          status: "none",
          connectionId: null,
        };

        return {
          ...person.toObject(),
          connectionStatus: rel.status,
          connectionId: rel.connectionId,
          mutualConnections: mutualCount,
        };
      })
    );

    return res.status(200).json({
      success: true,
      count: people.length,
      people,
    });
  } catch (error) {
    console.error("Discover people error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to load people discovery.",
    });
  }
};

// GET MY CONNECTIONS & REQUESTS
const getMyConnections = async (req, res) => {
  try {
    const currentUserId = req.user._id.toString();
    const blockedIds = new Set(await getBlockedUserIds(currentUserId));

    const records = await Connection.find({
      status: { $in: ["accepted", "pending"] },
      $or: [{ sender: req.user._id }, { receiver: req.user._id }],
    })
      .populate("sender", "name profilePicture bio interests")
      .populate("receiver", "name profilePicture bio interests")
      .sort({ updatedAt: -1 });

    const connections = [];
    const incomingRequests = [];
    const outgoingRequests = [];

    records.forEach((record) => {
      if (!record.sender || !record.receiver) return;
      const senderId = record.sender._id.toString();
      const receiverId = record.receiver._id.toString();
      const isSender = senderId === currentUserId;
      const otherUser = isSender ? record.receiver : record.sender;

      if (blockedIds.has(otherUser._id.toString())) return;

      if (record.status === "accepted") {
        connections.push({
          _id: record._id,
          user: otherUser,
          connectedAt: record.respondedAt || record.updatedAt,
        });
      } else if (record.status === "pending") {
        if (isSender) {
          outgoingRequests.push({
            _id: record._id,
            user: otherUser,
            createdAt: record.createdAt,
          });
        } else {
          incomingRequests.push({
            _id: record._id,
            user: otherUser,
            createdAt: record.createdAt,
          });
        }
      }
    });

    return res.status(200).json({
      success: true,
      connections,
      incomingRequests,
      outgoingRequests,
    });
  } catch (error) {
    console.error("Get connections error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch connections.",
    });
  }
};

// SEND CONNECTION REQUEST
const sendConnectionRequest = async (req, res) => {
  try {
    const { userId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(userId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid user ID.",
      });
    }

    if (userId === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        message: "You cannot connect with yourself.",
      });
    }

    const targetUser = await User.findOne({ _id: userId, isActive: true });
    if (!targetUser) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    const isBlocked = await Block.findOne({
      $or: [
        { blocker: req.user._id, blockedUser: userId },
        { blocker: userId, blockedUser: req.user._id },
      ],
    });
    if (isBlocked) {
      return res.status(403).json({
        success: false,
        message: "You cannot connect with this user.",
      });
    }

    const existing = await Connection.findOne({
      $or: [
        { sender: req.user._id, receiver: userId },
        { sender: userId, receiver: req.user._id },
      ],
    });

    if (existing) {
      if (existing.status === "accepted") {
        return res.status(409).json({
          success: false,
          message: "You are already connected with this user.",
        });
      }
      if (existing.status === "pending") {
        return res.status(409).json({
          success: false,
          message: "A connection request already exists.",
        });
      }

      // Reuse record if previously rejected or cancelled
      existing.sender = req.user._id;
      existing.receiver = userId;
      existing.status = "pending";
      existing.respondedAt = null;
      await existing.save();

      await createNotification({
        io: req.app.get("io"),
        recipient: userId,
        sender: req.user._id,
        type: NOTIFICATION_TYPES.CONNECTION_REQUEST,
        title: "New Connection Request",
        message: `${req.user.name} sent you a connection request.`,
      });

      return res.status(201).json({
        success: true,
        message: "Connection request sent.",
        connection: existing,
      });
    }

    const connection = await Connection.create({
      sender: req.user._id,
      receiver: userId,
      status: "pending",
    });

    await createNotification({
      io: req.app.get("io"),
      recipient: userId,
      sender: req.user._id,
      type: NOTIFICATION_TYPES.CONNECTION_REQUEST,
      title: "New Connection Request",
      message: `${req.user.name} sent you a connection request.`,
    });

    return res.status(201).json({
      success: true,
      message: "Connection request sent.",
      connection,
    });
  } catch (error) {
    console.error("Send connection request error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to send connection request.",
    });
  }
};

// ACCEPT OR REJECT INCOMING CONNECTION REQUEST
const respondToConnectionRequest = async (req, res) => {
  try {
    const { connectionId } = req.params;
    const { status } = req.body;

    if (!mongoose.Types.ObjectId.isValid(connectionId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid connection ID.",
      });
    }

    if (!["accepted", "rejected"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Status must be accepted or rejected.",
      });
    }

    const connection = await Connection.findOneAndUpdate(
      {
        _id: connectionId,
        receiver: req.user._id,
        status: "pending",
      },
      {
        $set: {
          status,
          respondedAt: new Date(),
        },
      },
      { new: true }
    );

    if (!connection) {
      return res.status(404).json({
        success: false,
        message: "Pending connection request not found.",
      });
    }

    if (status === "accepted") {
      await createNotification({
        io: req.app.get("io"),
        recipient: connection.sender,
        sender: req.user._id,
        type: NOTIFICATION_TYPES.CONNECTION_ACCEPTED,
        title: "Connection Request Accepted",
        message: `${req.user.name} accepted your connection request.`,
      });
    }

    return res.status(200).json({
      success: true,
      message:
        status === "accepted"
          ? "Connection accepted."
          : "Connection request declined.",
      connection,
    });
  } catch (error) {
    console.error("Respond connection error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update connection request.",
    });
  }
};

// CANCEL OUTGOING CONNECTION REQUEST
const cancelConnectionRequest = async (req, res) => {
  try {
    const { connectionId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(connectionId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid connection ID.",
      });
    }

    const connection = await Connection.findOneAndUpdate(
      {
        _id: connectionId,
        sender: req.user._id,
        status: "pending",
      },
      {
        $set: { status: "cancelled" },
      },
      { new: true }
    );

    if (!connection) {
      return res.status(404).json({
        success: false,
        message: "Pending outgoing request not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Connection request cancelled.",
      connection,
    });
  } catch (error) {
    console.error("Cancel connection error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to cancel connection request.",
    });
  }
};

// REMOVE EXISTING CONNECTION
const removeConnection = async (req, res) => {
  try {
    const { connectionId } = req.params;

    if (!mongoose.Types.ObjectId.isValid(connectionId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid connection ID.",
      });
    }

    const deleted = await Connection.findOneAndDelete({
      _id: connectionId,
      status: "accepted",
      $or: [{ sender: req.user._id }, { receiver: req.user._id }],
    });

    if (!deleted) {
      return res.status(404).json({
        success: false,
        message: "Connection not found.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Connection removed.",
    });
  } catch (error) {
    console.error("Remove connection error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to remove connection.",
    });
  }
};

module.exports = {
  discoverPeople,
  getMyConnections,
  sendConnectionRequest,
  respondToConnectionRequest,
  cancelConnectionRequest,
  removeConnection,
};
