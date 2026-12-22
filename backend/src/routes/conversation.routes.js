const express = require("express");
const router = express.Router();

const protect = require("../middleware/auth.middleware");

const {
  getMyConversations,
  getOrCreatePrivateConversation,
  getEventConversation,
} = require("../controllers/conversation.controller");

router.get("/", protect, getMyConversations);
router.post("/private/:userId", protect, getOrCreatePrivateConversation);
router.get("/events/:eventId", protect, getEventConversation);

module.exports = router;
