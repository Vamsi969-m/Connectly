const express = require("express");
const router = express.Router();

const protect = require("../middleware/auth.middleware");

const {
  createJoinRequest,
  getEventJoinRequests,
  reviewJoinRequest,
  cancelJoinRequest,
  getOrganizerPendingRequests,
} = require("../controllers/joinRequest.controller");

const { getMyJoinRequests } = require("../controllers/event.controller");

// Organizer views pending requests across all events they host
router.get("/pending-requests", protect, getOrganizerPendingRequests);

// Organizer views requests for an event
router.get("/:id/join-requests", protect, getEventJoinRequests);

// User sends a join request
router.post("/:id/join-requests", protect, createJoinRequest);

// Organizer accepts or rejects a request
router.patch(
    "/:id/join-requests/:requestId",
    protect,
    reviewJoinRequest
);

// Logged-in user views their own join requests
router.get("/my-requests", protect, getMyJoinRequests);

// User cancels their pending request
router.patch(
    "/join-requests/:requestId/cancel",
    protect,
    cancelJoinRequest
);


module.exports = router;
