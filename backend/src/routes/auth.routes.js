const express = require("express");

const router = express.Router();

const {
  registerUser,
  verifyEmail,
  resendOtp,
  loginUser,
} = require("../controllers/auth.controller");
const {
  registerLimiter,
  verifyOtpLimiter,
  resendOtpLimiter,
  loginLimiter,
} = require("../middleware/authRateLimit.middleware");

// Registration API
router.post("/register", registerLimiter, registerUser);

// Verify email with a six-digit OTP
router.post("/verify-email", verifyOtpLimiter, verifyEmail);

// Send a new OTP
router.post("/resend-otp", resendOtpLimiter, resendOtp);

// Login API
router.post("/login", loginLimiter, loginUser);

module.exports = router;
