const express = require("express");
const router = express.Router();

const protect = require("../middleware/auth.middleware");
const {
  createEvent,
  getAllEvents,
  getEventById,
  updateEvent,
  deleteEvent,
  getNearbyEvents,
  getEventParticipants,
  leaveEvent,
  getMyEvents,
  getMyJoinedEvents,
} = require("../controllers/event.controller");

// Get all upcoming events
router.get("/", protect, getAllEvents);

// Nearby events within 10 KM (must be defined before /:id)
router.get("/nearby", protect, getNearbyEvents);

// Organizer's own events (must be defined before /:id)
router.get("/my-events", protect, getMyEvents);

// Events joined by the logged-in user (must be defined before /:id)
router.get("/joined-events", protect, getMyJoinedEvents);

// Create a new event (login required)
router.post("/", protect, createEvent);

router.get("/:id", protect, getEventById);

// Update an event
router.put("/:id", protect, updateEvent);

// Delete (cancel) an Event
router.delete("/:id", protect, deleteEvent);

// View accepted event participants
router.get("/:id/participants", protect, getEventParticipants);

router.delete("/:id/leave", protect, leaveEvent);

module.exports = router;
