
const express = require("express");

const router = express.Router();

const protect = require("../middleware/auth.middleware");

const {
  getMyProfile,
  updateProfile,
  getPublicProfile,
  changePassword,
  deleteMyAccount,
} = require("../controllers/user.controller");

// Get logged-in user's profile
router.get("/me", protect, getMyProfile);

// Update logged-in user's profile
router.put("/me", protect, updateProfile);

// Change logged-in user's password
router.put("/me/password", protect, changePassword);

// Delete logged-in user account
router.delete("/me", protect, deleteMyAccount);

// Get another user's public profile
router.get("/:id", protect, getPublicProfile);

module.exports = router;
