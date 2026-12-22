const express = require("express");
const router = express.Router();
const protect = require("../middleware/auth.middleware");

const {
  discoverPeople,
  getMyConnections,
  sendConnectionRequest,
  respondToConnectionRequest,
  cancelConnectionRequest,
  removeConnection,
} = require("../controllers/connection.controller");

router.get("/", protect, getMyConnections);
router.get("/discover", protect, discoverPeople);
router.post("/request/:userId", protect, sendConnectionRequest);
router.patch("/:connectionId/respond", protect, respondToConnectionRequest);
router.patch("/:connectionId/cancel", protect, cancelConnectionRequest);
router.delete("/:connectionId", protect, removeConnection);

module.exports = router;
