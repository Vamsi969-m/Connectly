const User = require("../models/user");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const {
  OTP_TTL_MS,
  OTP_MAX_ATTEMPTS,
  OTP_RESEND_COOLDOWN_MS,
  generateOtp,
  hashOtp,
  verifyOtpHash,
  getOtpExpiry,
} = require("../services/otp.service");
const { sendVerificationEmail } = require("../services/email.service");
const { isEmailConfigured } = require("../config/email");

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// Generate JWT token
const generateToken = (userId) => {
  return jwt.sign(
    { id: userId },
    process.env.JWT_SECRET,
    { expiresIn: "7d" }
  );
};

const publicUser = (user) => ({
  id: user._id,
  name: user.name,
  email: user.email,
  emailVerified: user.emailVerified,
});

const normalizeEmail = (email) => String(email || "").toLowerCase().trim();

// Create a new OTP for the user, store its hash and send the email.
const issueOtpForUser = async (user) => {
  const otp = generateOtp();
  user.otpHash = hashOtp(otp, user.email);
  user.otpExpiresAt = getOtpExpiry();
  user.otpAttempts = 0;
  user.otpLastSentAt = new Date();
  await user.save();

  try {
    await sendVerificationEmail({
      to: user.email,
      name: user.name,
      otp,
      expiresInMinutes: Math.round(OTP_TTL_MS / 60000),
    });
  } catch (error) {
    // Do not leave an unsent code marked as sent. This also prevents the
    // resend cooldown from blocking an immediate retry after a provider error.
    user.otpHash = undefined;
    user.otpExpiresAt = undefined;
    user.otpAttempts = 0;
    user.otpLastSentAt = undefined;
    await user.save();
    console.error(
      `Verification email failed for ${user.email}: ${error.message}`,
      error.code || error.responseCode || ""
    );
    throw new Error("EMAIL_SEND_FAILED");
  }
};

// USER REGISTRATION
const registerUser = async (req, res) => {
  try {
    const name = typeof req.body?.name === "string" ? req.body.name.trim() : "";
    const email = normalizeEmail(req.body?.email);
    const password = req.body?.password;

    // Validate required fields
    if (!name || !email || !password) {
      return res.status(400).json({
        success: false,
        message: "Please provide name, email and password",
      });
    }

    if (!EMAIL_PATTERN.test(email)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid email address",
      });
    }

    if (typeof password !== "string" || password.length < 8) {
      return res.status(400).json({
        success: false,
        message: "Password must contain at least 8 characters",
      });
    }

    if (password.length > 128) {
      return res.status(400).json({
        success: false,
        message: "Password cannot exceed 128 characters",
      });
    }

    if (!isEmailConfigured()) {
      console.error(
        "Email service is not configured. Set EMAIL_USER and EMAIL_PASS for Gmail SMTP."
      );
      return res.status(503).json({
        success: false,
        code: "EMAIL_NOT_CONFIGURED",
        message:
          "Email verification is unavailable. Please try again later.",
      });
    }

    // Optional interests chosen on the registration form.
    let interests;
    if (req.body?.interests !== undefined) {
      if (
        !Array.isArray(req.body.interests) ||
        req.body.interests.length > 20 ||
        !req.body.interests.every(
          (item) =>
            typeof item === "string" &&
            item.trim().length > 0 &&
            item.trim().length <= 50
        )
      ) {
        return res.status(400).json({
          success: false,
          message: "Please provide valid interests",
        });
      }
      interests = req.body.interests.map((item) => item.trim());
    }

    const existingUser = await User.findOne({ email });

    if (existingUser && existingUser.emailVerified) {
      return res.status(409).json({
        success: false,
        message: "Email already registered",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    let user;
    if (existingUser) {
      // Replace the old unverified account details and send a fresh code.
      existingUser.name = name;
      existingUser.password = hashedPassword;
      existingUser.emailVerified = false;
      if (interests !== undefined) existingUser.interests = interests;
      user = existingUser;
    } else {
      user = new User({
        name,
        email,
        password: hashedPassword,
        emailVerified: false,
        ...(interests !== undefined ? { interests } : {}),
      });
    }

    try {
      await issueOtpForUser(user);
    } catch (error) {
      if (error.message === "EMAIL_SEND_FAILED") {
        return res.status(503).json({
          success: false,
          message: "Unable to send the verification email. Please try again shortly.",
        });
      }
      throw error;
    }

    return res.status(201).json({
      success: true,
      requiresVerification: true,
      message: "We sent a 6-digit verification code to your email.",
      email,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({
        success: false,
        message: "Email already registered",
      });
    }

    return res.status(500).json({
      success: false,
      message: "Registration failed",
    });
  }
};

// VERIFY EMAIL WITH OTP
const verifyEmail = async (req, res) => {
  try {
    const email = normalizeEmail(req.body?.email);
    const otp = typeof req.body?.otp === "string" ? req.body.otp.trim() : "";

    if (!email || !otp) {
      return res.status(400).json({
        success: false,
        message: "Please enter the verification code",
      });
    }

    if (!/^\d{6}$/.test(otp)) {
      return res.status(400).json({
        success: false,
        code: "OTP_INVALID",
        message: "Enter the 6-digit code from your email",
      });
    }

    const user = await User.findOne({ email }).select(
      "+otpHash +otpExpiresAt +otpAttempts +otpLastSentAt"
    );

    if (!user || user.emailVerified) {
      return res.status(400).json({
        success: false,
        code: "OTP_INVALID",
        message: "Invalid or expired verification code",
      });
    }

    if (!user.otpHash || !user.otpExpiresAt) {
      return res.status(400).json({
        success: false,
        code: "OTP_EXPIRED",
        message: "This code has expired. Request a new code.",
      });
    }

    if (user.otpExpiresAt.getTime() <= Date.now()) {
      user.otpHash = undefined;
      user.otpExpiresAt = undefined;
      user.otpAttempts = 0;
      await user.save();
      return res.status(400).json({
        success: false,
        code: "OTP_EXPIRED",
        message: "This code has expired. Request a new code.",
      });
    }

    if (user.otpAttempts >= OTP_MAX_ATTEMPTS) {
      return res.status(429).json({
        success: false,
        code: "OTP_ATTEMPTS_EXCEEDED",
        message: "Too many incorrect attempts. Request a new code.",
      });
    }

    if (!verifyOtpHash(otp, user.email, user.otpHash)) {
      user.otpAttempts += 1;
      const attemptsLeft = Math.max(0, OTP_MAX_ATTEMPTS - user.otpAttempts);
      await user.save();

      if (attemptsLeft === 0) {
        return res.status(429).json({
          success: false,
          code: "OTP_ATTEMPTS_EXCEEDED",
          message: "Too many incorrect attempts. Request a new code.",
        });
      }

      return res.status(400).json({
        success: false,
        code: "OTP_INVALID",
        message: `Incorrect code. ${attemptsLeft} ${attemptsLeft === 1 ? "attempt" : "attempts"} left.`,
        attemptsLeft,
      });
    }

    // Success: mark verified, invalidate the OTP and sign the user in.
    user.emailVerified = true;
    user.otpHash = undefined;
    user.otpExpiresAt = undefined;
    user.otpAttempts = 0;
    await user.save();

    const token = generateToken(user._id);

    return res.status(200).json({
      success: true,
      message: "Email verified successfully",
      token,
      user: publicUser(user),
    });
  } catch (error) {
    console.error(`Email verification failed: ${error.message}`);
    return res.status(500).json({
      success: false,
      message: "Unable to verify email. Please try again.",
    });
  }
};

// RESEND OTP
const resendOtp = async (req, res) => {
  try {
    const email = normalizeEmail(req.body?.email);

    if (!EMAIL_PATTERN.test(email)) {
      return res.status(400).json({
        success: false,
        message: "Please enter a valid email address",
      });
    }

    if (!isEmailConfigured()) {
      return res.status(503).json({
        success: false,
        code: "EMAIL_NOT_CONFIGURED",
        message:
          "Email verification is unavailable. Please try again later.",
      });
    }

    const genericSuccess = {
      success: true,
      message: "If this email needs verification, we sent a new code.",
    };

    const user = await User.findOne({ email }).select(
      "+otpHash +otpExpiresAt +otpAttempts +otpLastSentAt"
    );

    // Do not reveal whether an account exists or is already verified.
    if (!user || user.emailVerified) {
      return res.status(200).json(genericSuccess);
    }

    const lastSent = user.otpLastSentAt ? user.otpLastSentAt.getTime() : 0;
    const elapsed = Date.now() - lastSent;
    if (lastSent && elapsed < OTP_RESEND_COOLDOWN_MS) {
      const retryAfterSeconds = Math.ceil((OTP_RESEND_COOLDOWN_MS - elapsed) / 1000);
      res.setHeader("Retry-After", String(retryAfterSeconds));
      return res.status(429).json({
        success: false,
        code: "OTP_COOLDOWN",
        message: "Please wait before requesting a new code.",
        retryAfterSeconds,
      });
    }

    try {
      await issueOtpForUser(user);
    } catch (error) {
      if (error.message === "EMAIL_SEND_FAILED") {
        return res.status(503).json({
          success: false,
          message: "Unable to send the verification email. Please try again shortly.",
        });
      }
      throw error;
    }

    return res.status(200).json(genericSuccess);
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Unable to resend the code. Please try again.",
    });
  }
};

// USER LOGIN
const loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: "Please provide email and password",
      });
    }

    // Find user and include password
    const user = await User.findOne({
      email: normalizeEmail(email),
    }).select("+password");

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    if (!user.isActive) {
      return res.status(403).json({
        success: false,
        message: "Your account is inactive",
      });
    }

    // Compare passwords
    const isPasswordCorrect = await bcrypt.compare(
      password,
      user.password
    );

    if (!isPasswordCorrect) {
      return res.status(401).json({
        success: false,
        message: "Invalid email or password",
      });
    }

    if (user.emailVerified === false) {
      return res.status(403).json({
        success: false,
        code: "EMAIL_NOT_VERIFIED",
        message: "Verify your email before you sign in.",
        email: user.email,
      });
    }

    const token = generateToken(user._id);

    return res.status(200).json({
      success: true,
      message: "Login successful",
      token,
      user: publicUser(user),
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: "Login failed",
    });
  }
};

module.exports = {
  registerUser,
  verifyEmail,
  resendOtp,
  loginUser,
};
