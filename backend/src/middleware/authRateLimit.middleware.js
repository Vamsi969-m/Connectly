const { rateLimit } = require("express-rate-limit");

const createAuthLimiter = ({ windowMs, limit, message }) =>
  rateLimit({
    windowMs,
    limit,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    handler: (req, res, _next, options) => {
      const resetTime = req.rateLimit?.resetTime;
      const retryAfterSeconds = resetTime
        ? Math.max(1, Math.ceil((resetTime.getTime() - Date.now()) / 1000))
        : Math.ceil(options.windowMs / 1000);

      res.setHeader("Retry-After", String(retryAfterSeconds));
      res.status(options.statusCode).json({
        success: false,
        message,
        retryAfterSeconds,
      });
    },
  });

// Per-IP limits for the authentication endpoints.
const registerLimiter = createAuthLimiter({
  windowMs: 60 * 60 * 1000,
  limit: 10,
  message: "Too many registration attempts. Please wait and try again.",
});

const verifyOtpLimiter = createAuthLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  message: "Too many verification attempts. Please wait and try again.",
});

const resendOtpLimiter = createAuthLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  message: "Too many code requests. Please wait and try again.",
});

const loginLimiter = createAuthLimiter({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  message: "Too many sign-in attempts. Please wait and try again.",
});

module.exports = {
  registerLimiter,
  verifyOtpLimiter,
  resendOtpLimiter,
  loginLimiter,
};
