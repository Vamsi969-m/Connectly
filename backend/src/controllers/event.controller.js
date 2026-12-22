const Event = require("../models/event");
const mongoose=require("mongoose");
const calculateDistance = require("../utils/distance");
const JoinRequest = require("../models/joinRequest");
const {
  createNotification,
  createBulkNotifications,
} = require("../services/notification.service");
const NOTIFICATION_TYPES = require("../utils/notificationTypes");
const TIME_PATTERN = /^([01]\d|2[0-3]):[0-5]\d$/;

// CREATE A NEW EVENT
const createEvent = async (req, res) => {
  try {
    const {
      title,
      description,
      category,
      image,
      address,
      coordinates,
      date,
      startTime,
      endTime,
      maxParticipants,
      isPrivate,
    } = req.body;

    // Validate required fields
    if (
      !title ||
      !description ||
      !category ||
      !address ||
      !coordinates ||
      !date ||
      !startTime ||
      !endTime ||
      !maxParticipants
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide all required event details",
      });
    }

    // Validate coordinates: [longitude, latitude]
    if (
      !Array.isArray(coordinates) ||
      coordinates.length !== 2 ||
      !coordinates.every(
        (value) => typeof value === "number" && Number.isFinite(value)
      ) ||
      coordinates[0] < -180 ||
      coordinates[0] > 180 ||
      coordinates[1] < -90 ||
      coordinates[1] > 90
    ) {
      return res.status(400).json({
        success: false,
        message: "Invalid event coordinates",
      });
    }

    // Validate participant capacity
    const capacity = Number(maxParticipants);

    if (
      !Number.isInteger(capacity) ||
      capacity < 2 ||
      capacity > 500
    ) {
      return res.status(400).json({
        success: false,
        message: "Participant limit must be between 2 and 500",
      });
    }

    // Validate date and time
    const eventDate = new Date(date);

    if (
      Number.isNaN(eventDate.getTime()) ||
      eventDate <= new Date() ||
      !TIME_PATTERN.test(startTime) ||
      !TIME_PATTERN.test(endTime) ||
      startTime >= endTime
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid future date and event time",
      });
    }

    // Create event
    const event = await Event.create({
      title,
      description,
      category,
      image: image || "",
      organizer: req.user._id,

      location: {
        address,
        coordinates: {
          type: "Point",
          coordinates,
        },
      },

      date: eventDate,
      startTime,
      endTime,
      maxParticipants: capacity,
      isPrivate: Boolean(isPrivate),
    });

    return res.status(201).json({
      success: true,
      message: "Event created successfully",
      event,
    });
  } catch (error) {
    console.error("Create event error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Unable to create event",
    });
  }
};


const getAllEvents = async (req, res) => {
  try {
    const events = await Event.find({
      status: "upcoming",
      isPrivate: false,
      date: { $gte: new Date() }
    })
      .populate("organizer", "name profilePicture")
      .sort({ date: 1 });

    return res.status(200).json({
      success: true,
      count: events.length,
      events
    });
  } catch (error) {
    console.error("Get events error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch events."
    });
  }
};


const getEventById = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid event ID."
      });
    }

    const event = await Event.findById(id)
      .populate("organizer", "name profilePicture bio")
      .populate("participants", "name profilePicture");

    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found."
      });
    }

    // Private events are visible only to the organizer, participants,
    // and users with a pending join request.
    if (event.isPrivate) {
      const requesterId = req.user._id.toString();
      const organizerId = (event.organizer?._id || event.organizer).toString();
      const isOrganizer = organizerId === requesterId;
      const isParticipant = event.participants.some(
        (participant) => (participant?._id || participant).toString() === requesterId
      );

      if (!isOrganizer && !isParticipant) {
        const hasPendingRequest = await JoinRequest.exists({
          event: event._id,
          user: req.user._id,
          status: "pending",
        });

        if (!hasPendingRequest) {
          return res.status(403).json({
            success: false,
            message: "You are not authorized to view this private event."
          });
        }
      }
    }

    return res.status(200).json({
      success: true,
      event
    });
  } catch (error) {
    console.error("Get event details error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch event details."
    });
  }
};


const updateEvent = async (req, res) => {
  try {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid event ID."
      });
    }

    const event = await Event.findById(id);

    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found."
      });
    }

    // Only the organizer can update the event
    if (event.organizer.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to update this event."
      });
    }

    const updates = {};

    const allowedFields = [
      "title",
      "description",
      "category",
      "image",
      "startTime",
      "endTime",
      "isPrivate"
    ];

    allowedFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        updates[field] = req.body[field];
      }
    });

    // Validate participant capacity
    if (req.body.maxParticipants !== undefined) {
      const capacity = Number(req.body.maxParticipants);

      if (!Number.isInteger(capacity) || capacity < 2 || capacity > 500) {
        return res.status(400).json({
          success: false,
          message: "Participant limit must be between 2 and 500",
        });
      }

      if (capacity < event.participants.length) {
        return res.status(400).json({
          success: false,
          message: `Participant limit cannot be lower than the current participant count (${event.participants.length})`,
        });
      }

      updates.maxParticipants = capacity;
    }

    // Validate date and time using the values after the update.
    // A past event can still be edited if its date and time do not change.
    const nextDate =
      req.body.date !== undefined ? new Date(req.body.date) : event.date;
    const nextStartTime =
      req.body.startTime !== undefined
        ? req.body.startTime
        : event.startTime;
    const nextEndTime =
      req.body.endTime !== undefined ? req.body.endTime : event.endTime;

    if (
      Number.isNaN(nextDate.getTime()) ||
      !TIME_PATTERN.test(nextStartTime) ||
      !TIME_PATTERN.test(nextEndTime) ||
      nextStartTime >= nextEndTime
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid date and event time",
      });
    }

    const dateTimeChanged =
      nextDate.getTime() !== event.date.getTime() ||
      nextStartTime !== event.startTime ||
      nextEndTime !== event.endTime;

    if (dateTimeChanged && nextDate <= new Date()) {
      return res.status(400).json({
        success: false,
        message: "Event date and time must be in the future",
      });
    }

    updates.date = nextDate;

    Object.assign(event, updates);

    if (req.body.address !== undefined) {
      event.location.address = req.body.address;
    }

    if (req.body.coordinates !== undefined) {
      const coordinates = req.body.coordinates;

      if (
        !Array.isArray(coordinates) ||
        coordinates.length !== 2 ||
        !coordinates.every(Number.isFinite) ||
        coordinates[0] < -180 ||
        coordinates[0] > 180 ||
        coordinates[1] < -90 ||
        coordinates[1] > 90
      ) {
        return res.status(400).json({
          success: false,
          message: "Invalid coordinates. Use [longitude, latitude]."
        });
      }

      event.location.coordinates.coordinates = coordinates;
    }

    await event.save();

    if (event.participants.length > 0) {
      const notifications = event.participants.map((participantId) => ({
        recipient: participantId,
        sender: req.user._id,
        type: NOTIFICATION_TYPES.EVENT_UPDATED,
        title: "Event Updated",
        message: `${event.title} has been updated by the organizer.`,
        relatedEvent: event._id,
      }));

      await createBulkNotifications(notifications, req.app.get("io"));
    }

    return res.status(200).json({
      success: true,
      message: "Event updated successfully.",
      event
    });
  } catch (error) {
    console.error("Update event error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to update event."
    });
  }
};



const deleteEvent = async (req, res) => {
  try {
    const event = await Event.findById(req.params.id);

    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found",
      });
    }

    if (event.organizer.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: "Only the organizer can cancel this event",
      });
    }

    if (event.status === "cancelled") {
      return res.status(400).json({
        success: false,
        message: "Event is already cancelled",
      });
    }

    event.status = "cancelled";
    await event.save();

    await JoinRequest.updateMany(
      {
        event: event._id,
        status: "pending",
      },
      {
        $set: {
          status: "rejected",
          reviewedAt: new Date(),
        },
      }
    );

    if (event.participants.length > 0) {
      const notifications = event.participants.map((participantId) => ({
        recipient: participantId,
        sender: req.user._id,
        type: NOTIFICATION_TYPES.EVENT_CANCELLED,
        title: "Event Cancelled",
        message: `${event.title} has been cancelled by the organizer.`,
        relatedEvent: event._id,
      }));

      await createBulkNotifications(notifications, req.app.get("io"));
    }

    return res.status(200).json({
      success: true,
      message: "Event cancelled and participants notified",
    });
  } catch (error) {
    console.error("Cancel event error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to cancel event",
    });
  }
};



const getNearbyEvents = async (req, res) => {
  try {
    const { latitude, longitude } = req.query;

    const lat = Number(latitude);
    const lng = Number(longitude);

    if (
      latitude === undefined ||
      longitude === undefined ||
      !Number.isFinite(lat) ||
      !Number.isFinite(lng) ||
      lat < -90 ||
      lat > 90 ||
      lng < -180 ||
      lng > 180
    ) {
      return res.status(400).json({
        success: false,
        message: "Please provide valid latitude and longitude."
      });
    }

    const events = await Event.find({
      status: "upcoming",
      isPrivate: false,
      date: { $gte: new Date() },
      "location.coordinates": {
        $near: {
          $geometry: {
            type: "Point",
            coordinates: [lng, lat]
          },
          $maxDistance: 10000
        }
      }
    }).populate("organizer", "name profilePicture");

    const nearbyEvents = events.map((event) => {
      const eventCoordinates =
        event.location.coordinates.coordinates;

      const eventLongitude = eventCoordinates[0];
      const eventLatitude = eventCoordinates[1];

      const distance = calculateDistance(
        lat,
        lng,
        eventLatitude,
        eventLongitude
      );

      return {
        ...event.toObject(),
        distance
      };
    });

    return res.status(200).json({
      success: true,
      radius: "10 KM",
      count: nearbyEvents.length,
      events: nearbyEvents
    });

  } catch (error) {
    console.error("Nearby events error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch nearby events."
    });
  }
};


const getMyJoinRequests = async (req, res) => {
  try {
    const requests = await JoinRequest.find({
      user: req.user._id
    })
      .populate({
        path: "event",
        select: "title category image date startTime endTime location organizer status",
        populate: {
          path: "organizer",
          select: "name profilePicture"
        }
      })
      .sort({ createdAt: -1 });

    return res.status(200).json({
      success: true,
      count: requests.length,
      requests
    });

  } catch (error) {
    console.error("Get my join requests error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch your join requests."
    });
  }
};


const getEventParticipants = async (req, res) => {
  try {
    const { id } = req.params;

    // Validate event ID
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid event ID."
      });
    }

    const event = await Event.findById(id);

    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found."
      });
    }

    // Check whether the user is the organizer
    const isOrganizer =
      event.organizer.toString() === req.user._id.toString();

    // Check whether the user is an accepted participant
    const isParticipant = event.participants.some(
      (participant) =>
        participant.toString() === req.user._id.toString()
    );

    // Only organizer and accepted participants can view the list
    if (!isOrganizer && !isParticipant) {
      return res.status(403).json({
        success: false,
        message: "You are not authorized to view participants."
      });
    }

    const updatedEvent = await Event.findById(id)
      .populate("participants", "name profilePicture bio interests");

    return res.status(200).json({
      success: true,
      eventId: event._id,
      eventTitle: event.title,
      count: updatedEvent.participants.length,
      participants: updatedEvent.participants
    });

  } catch (error) {
    console.error("Get participants error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch event participants."
    });
  }
};

const leaveEvent = async (req, res) => {
  try {
    const { id } = req.params;

    // Validate event ID
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid event ID",
      });
    }

    // Find event
    const event = await Event.findById(id);

    if (!event) {
      return res.status(404).json({
        success: false,
        message: "Event not found",
      });
    }

    // Organizer cannot leave their own event
    if (event.organizer.toString() === req.user._id.toString()) {
      return res.status(400).json({
        success: false,
        message: "Organizers cannot leave their own events",
      });
    }

    // Remove participant from event
    const updateResult = await Event.updateOne(
      {
        _id: id,
        participants: req.user._id,
      },
      {
        $pull: {
          participants: req.user._id,
        },
      }
    );

    if (updateResult.modifiedCount === 0) {
      return res.status(400).json({
        success: false,
        message: "You are not a participant of this event",
      });
    }

    const acceptedJoinRequest = await JoinRequest.findOne({
      event: id,
      user: req.user._id,
      status: "accepted",
    });

    // Update accepted join request
    await JoinRequest.updateOne(
      {
        event: id,
        user: req.user._id,
        status: "accepted",
      },
      {
        $set: {
          status: "cancelled",
          reviewedAt: new Date(),
        },
      }
    );

    if (acceptedJoinRequest) {
      await createNotification({
        io: req.app.get("io"),
        recipient: event.organizer,
        sender: req.user._id,
        type: NOTIFICATION_TYPES.PARTICIPANT_LEFT,
        title: "Participant Left Event",
        message: `${req.user.name} has left your event: ${event.title}`,
        relatedEvent: event._id,
      });
    }

    return res.status(200).json({
      success: true,
      message: "You have successfully left the event",
    });
  } catch (error) {
    console.error("Leave event error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to leave event",
    });
  }
};

const getMyEvents = async (req, res) => {
  try {
    const events = await Event.find({
      organizer: req.user._id,
    })
      .populate("organizer", "name profilePicture")
      .populate("participants", "name profilePicture")
      .sort({ date: 1 });

    return res.status(200).json({
      success: true,
      count: events.length,
      events,
    });
  } catch (error) {
    console.error("Get my events error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch your events",
    });
  }
};

const getMyJoinedEvents = async (req, res) => {
  try {
    const events = await Event.find({
      participants: req.user._id,
      status: "upcoming",
    })
      .populate("organizer", "name profilePicture")
      .populate("participants", "name profilePicture")
      .sort({ date: 1 });

    return res.status(200).json({
      success: true,
      count: events.length,
      events,
    });
  } catch (error) {
    console.error("Get my joined events error:", error);

    return res.status(500).json({
      success: false,
      message: "Failed to fetch your joined events",
    });
  }
};

module.exports = {
  createEvent,
  getAllEvents,
  getEventById,
  updateEvent,
  deleteEvent,
  getNearbyEvents,
  getMyJoinRequests,
  getEventParticipants,
  leaveEvent,
  getMyEvents,
  getMyJoinedEvents
};
