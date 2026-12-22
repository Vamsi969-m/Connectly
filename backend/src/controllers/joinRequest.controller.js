
const mongoose = require("mongoose");

const Event = require("../models/event");
const JoinRequest = require("../models/joinRequest");
const Conversation = require("../models/conversation");
const { createNotification } = require("../services/notification.service");
const NOTIFICATION_TYPES = require("../utils/notificationTypes");

const createJoinRequest = async (req, res) => {
  try {
    const { id } = req.params;
    const { message } = req.body;

    // Validate event ID
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid event ID."
      });
    }

    // Find event
    const event = await Event.findById(id);

    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found."
      });
    }

    if (event.status === "cancelled") {
      return res.status(400).json({
        success: false,
        message: "Cannot join a cancelled event",
      });
    }

    // Check event status
    if (event.status !== "upcoming" || event.date < new Date()) {
      return res.status(400).json({
        success: false,
        message: "This event is no longer available."
      });
    }

    // Organizer cannot join their own event
    if (event.organizer.toString() === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        message: "You cannot request to join your own event."
      });
    }

    // Check whether user is already a participant
    if (event.participants.some(
      (participant) => participant.toString() === req.user._id.toString()
    )) {
      return res.status(400).json({
        success: false,
        message: "You are already a participant."
      });
    }

    // Check available capacity
    if (event.participants.length >= event.maxParticipants) {
      return res.status(400).json({
        success: false,
        message: "This event has reached its participant limit."
      });
    }

    // Validate optional message
    if (
      message !== undefined &&
      (typeof message !== "string" || message.length > 500)
    ) {
      return res.status(400).json({
        success: false,
        message: "Message must be 500 characters or fewer."
      });
    }

    // Check for an existing request
    let joinRequest = await JoinRequest.findOne({
      event: id,
      user: req.user._id
    });

    if (joinRequest) {
      if (
        joinRequest.status === "pending" ||
        joinRequest.status === "accepted"
      ) {
        return res.status(409).json({
          success: false,
          message: "You already have an active join request."
        });
      }

      // Allow a new request after rejection or cancellation
      joinRequest.status = "pending";
      joinRequest.message = message?.trim() || "";
      joinRequest.reviewedAt = null;

      await joinRequest.save();
    } else {
      joinRequest = await JoinRequest.create({
        event: id,
        user: req.user._id,
        message: message?.trim() || "",
        status: "pending"
      });
    }

    await createNotification({
      io: req.app.get("io"),
      recipient: event.organizer,
      sender: req.user._id,
      type: NOTIFICATION_TYPES.JOIN_REQUEST,
      title: "New Event Join Request",
      message: `${req.user.name} wants to join your event: ${event.title}`,
      relatedEvent: event._id,
    });

    return res.status(201).json({
      success: true,
      message: "Join request sent successfully.",
      joinRequest
    });

  } catch (error) {
    console.error("Create join request error:", error);

    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "A join request already exists."
      });
    }

    return res.status(500).json({
      success: false,
      message: "Failed to send join request."
    });
  }
};


const getEventJoinRequests = async (req, res) => {
  try {
    const { id } = req.params;

    // Validate event ID
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid event ID."
      });
    }

    // Find event
    const event = await Event.findById(id);

    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found."
      });
    }

    // Only the organizer can view join requests
    if (event.organizer.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: "Only the event organizer can view join requests."
      });
    }

    // Get all requests for this event
    const requests = await JoinRequest.find({
      event: id
    })
      .populate("user", "name profilePicture bio interests")
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: requests.length,
      requests
    });

  } catch (error) {
    console.error("Get join requests error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch join requests."
    });
  }
};


const reviewJoinRequest = async (req, res) => {
  try {
    const { id, requestId } = req.params;
    const { status } = req.body;

    // Validate IDs
    if (
      !mongoose.Types.ObjectId.isValid(id) ||
      !mongoose.Types.ObjectId.isValid(requestId)
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid event or request ID."
      });
    }

    // Validate decision
    if (!["accepted", "rejected"].includes(status)) {
      return res.status(400).json({
        success: false,
        message: "Status must be accepted or rejected."
      });
    }

    // Find event
    const event = await Event.findById(id);

    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found."
      });
    }

    if (event.status === "cancelled") {
      return res.status(400).json({
        success: false,
        message: "Cannot review requests for a cancelled event",
      });
    }

    // Verify organizer
    if (event.organizer.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: "Only the organizer can review requests."
      });
    }

    // Find and update only a pending request
    const joinRequest = await JoinRequest.findOneAndUpdate(
      {
        _id: requestId,
        event: id,
        status: "pending"
      },
      {
        $set: {
          status,
          reviewedAt: new Date()
        }
      },
      {
        new: true,
        runValidators: true
      }
    );

    if (!joinRequest) {
      return res.status(404).json({
        success: false,
        message: "Pending join request not found."
      });
    }

    // If rejected, no participant is added
    if (status === "rejected") {
      await createNotification({
        io: req.app.get("io"),
        recipient: joinRequest.user,
        sender: req.user._id,
        type: NOTIFICATION_TYPES.REQUEST_REJECTED,
        title: "Join Request Rejected",
        message: `Your request to join ${event.title} was rejected.`,
        relatedEvent: event._id,
      });

      return res.status(200).json({
        success: true,
        message: "Join request rejected successfully.",
        joinRequest
      });
    }

    // Check event availability before accepting
    if (
      event.status !== "upcoming" ||
      event.date < new Date()
    ) {
      await JoinRequest.updateOne(
        { _id: joinRequest._id, status: "accepted" },
        { $set: { status: "pending", reviewedAt: null } }
      );

      return res.status(400).json({
        success: false,
        message: "This event is no longer available."
      });
    }

    // Atomically add participant only if capacity is available
    const updatedEvent = await Event.findOneAndUpdate(
      {
        _id: id,
        status: "upcoming",
        $expr: {
          $lt: [
            { $size: "$participants" },
            "$maxParticipants"
          ]
        }
      },
      {
        $addToSet: {
          participants: joinRequest.user
        }
      },
      {
        new: true
      }
    );

    if (!updatedEvent) {
      await JoinRequest.updateOne(
        { _id: joinRequest._id, status: "accepted" },
        { $set: { status: "pending", reviewedAt: null } }
      );

      return res.status(400).json({
        success: false,
        message: "Event is full or no longer available."
      });
    }

    // Create or update the event group conversation
    await Conversation.findOneAndUpdate(
      {
        event: event._id,
        type: "event_group",
      },
      {
        $addToSet: {
          participants: {
            $each: [event.organizer, joinRequest.user],
          },
        },
      },
      {
        new: true,
        upsert: true,
        setDefaultsOnInsert: true,
      }
    );

    await createNotification({
      io: req.app.get("io"),
      recipient: joinRequest.user,
      sender: req.user._id,
      type: NOTIFICATION_TYPES.REQUEST_ACCEPTED,
      title: "Join Request Accepted",
      message: `Your request to join ${event.title} has been accepted!`,
      relatedEvent: event._id,
    });

    return res.status(200).json({
      success: true,
      message: "Join request accepted successfully.",
      joinRequest,
      participantCount: updatedEvent.participants.length
    });

  } catch (error) {
    console.error("Review join request error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to review join request."
    });
  }
};


const cancelJoinRequest = async (req, res) => {
  try {
    const { requestId } = req.params;

    // Validate request ID
    if (!mongoose.Types.ObjectId.isValid(requestId)) {
      return res.status(400).json({
        success: false,
        message: "Invalid request ID."
      });
    }

    // Find and cancel only the user's own pending request
    const joinRequest = await JoinRequest.findOneAndUpdate(
      {
        _id: requestId,
        user: req.user._id,
        status: "pending"
      },
      {
        $set: {
          status: "cancelled"
        }
      },
      {
        new: true,
        runValidators: true
      }
    );

    if (!joinRequest) {
      return res.status(404).json({
        success: false,
        message: "Pending join request not found."
      });
    }

    return res.status(200).json({
      success: true,
      message: "Join request cancelled successfully.",
      joinRequest
    });

  } catch (error) {
    console.error("Cancel join request error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to cancel join request."
    });
  }
};



// Pending join requests across all upcoming events hosted by the organizer
const getOrganizerPendingRequests = async (req, res) => {
  try {
    const events = await Event.find({
      organizer: req.user._id,
      status: "upcoming",
    }).select("_id");

    const eventIds = events.map((event) => event._id);

    if (eventIds.length === 0) {
      return res.status(200).json({
        success: true,
        count: 0,
        requests: [],
      });
    }

    const requests = await JoinRequest.find({
      event: { $in: eventIds },
      status: "pending",
    })
      .populate("user", "name profilePicture bio interests")
      .populate("event", "title category image date startTime endTime location organizer")
      .sort({ createdAt: -1 })
      .limit(20);

    return res.status(200).json({
      success: true,
      count: requests.length,
      requests,
    });
  } catch (error) {
    console.error("Get organizer pending requests error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch pending join requests.",
    });
  }
};

module.exports = {
  createJoinRequest,
  getEventJoinRequests,
  reviewJoinRequest,
  cancelJoinRequest,
  getOrganizerPendingRequests
};
