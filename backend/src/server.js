const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const path = require("path");
const helmet = require("helmet");
const { rateLimit } = require("express-rate-limit");
const authRoutes = require("./routes/auth.routes");
const userRoutes = require("./routes/user.routes");
const eventRoutes=require("./routes/event.routes");
const joinRequestRoutes = require("./routes/joinRequest.routes");
const conversationRoutes = require("./routes/conversation.routes");
const messageRoutes = require("./routes/message.routes");
const http=require("http");
const initializeSocket = require("./sockets/socket");
const notificationRoutes = require("./routes/notification.routes");
const connectionRoutes = require("./routes/connection.routes");
const safetyRoutes = require("./routes/safety.routes");

const connectDB = require("./config/database");
const { corsOrigin } = require("./config/cors");

dotenv.config({ path: path.join(__dirname, "..", ".env") });

const app = express();

// Render serves the app behind one reverse proxy. Trust one hop so the rate
// limiter reads the real client IP from X-Forwarded-For.
app.set("trust proxy", 1);

app.use(helmet());

app.use(
    cors({
        origin: corsOrigin,
        credentials: true,
        exposedHeaders: ["Retry-After", "RateLimit", "RateLimit-Policy"],
    })
);

app.use(express.json({ limit: "1mb" }));

const limiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 300,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    skip: (req) => req.path === "/health",
    handler: (req, res, _next, options) => {
        const resetTime = req.rateLimit?.resetTime;
        const retryAfterSeconds = resetTime
            ? Math.max(1, Math.ceil((resetTime.getTime() - Date.now()) / 1000))
            : Math.ceil(options.windowMs / 1000);

        res.setHeader("Retry-After", String(retryAfterSeconds));
        res.status(options.statusCode).json({
            success: false,
            message: "Too many requests. Please wait a moment and try again.",
        });
    },
});

app.use("/api", limiter);

app.get("/api/health", (req, res) => {
    res.status(200).json({
        success: true,
        message: "Connectly backend is running!",
    });
});

app.get("/api/email-status", async (req, res) => {
  const { isBrevoConfigured, isSmtpConfigured } = require("./config/email");
  const provider = isBrevoConfigured()
    ? "brevo"
    : isSmtpConfigured()
      ? "smtp"
      : null;

  if (!provider) {
    return res.status(503).json({
      success: false,
      configured: false,
      provider: null,
      message:
        "Configure BREVO_API_KEY and EMAIL_USER with a verified Brevo sender.",
    });
  }

  if (provider === "smtp") {
    const { verifyEmailConnection } = require("./config/email");
    try {
      await verifyEmailConnection();
    } catch (error) {
      return res.status(503).json({
        success: false,
        configured: false,
        provider: "smtp",
        message: "SMTP authentication failed.",
      });
    }
  }

  return res.status(200).json({
    success: true,
    configured: true,
    provider,
  });
});

app.use("/api/auth", authRoutes);

app.use("/api/users", userRoutes);

app.use("/api/events", joinRequestRoutes);
app.use("/api/events", eventRoutes);

app.use("/api/conversations", conversationRoutes);

app.use("/api/messages", messageRoutes);

app.use("/api/notifications", notificationRoutes);
app.use("/api/connections", connectionRoutes);
app.use("/api/safety", safetyRoutes);

const PORT = process.env.PORT || 5000;
const { isEmailConfigured, verifyEmailConnection } = require("./config/email");

const httpServer = http.createServer(app);
const io = initializeSocket(httpServer);
app.set("io", io);

const startServer = async () => {
  try {
    await connectDB();

    return httpServer.listen(PORT, async () => {
      console.log(`Server running on port ${PORT}`);
      console.log("Socket.IO server initialized");
      if (!isEmailConfigured()) {
        console.warn(
          "Email OTP is disabled: set BREVO_API_KEY, or EMAIL_USER and EMAIL_PASS, in the backend environment"
        );
        return;
      }

      try {
        const result = await verifyEmailConnection();
        const provider = result.provider === "brevo" ? "Brevo API" : "SMTP";
        console.log(`Email service ready (${provider})`);
      } catch (error) {
        console.error(`Email service connection failed: ${error.message}`);
      }
    });
  } catch (error) {
    console.error("Database connection failed:", error.message);
    process.exitCode = 1;
  }
};

if (require.main === module) {
  startServer();
}

module.exports = app;