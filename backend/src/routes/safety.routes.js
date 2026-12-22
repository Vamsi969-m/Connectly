const express = require("express");
const router = express.Router();
const protect = require("../middleware/auth.middleware");

const {
  blockUser,
  unblockUser,
  getBlockedUsers,
  createReport,
} = require("../controllers/safety.controller");

router.get("/blocked", protect, getBlockedUsers);
router.post("/block/:userId", protect, blockUser);
router.delete("/block/:userId", protect, unblockUser);
router.post("/report", protect, createReport);

module.exports = router;
