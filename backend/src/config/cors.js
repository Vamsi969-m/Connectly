// Shared origin check for HTTP CORS and Socket.IO.
// CLIENT_URL and CLIENT_URLS can hold a comma-separated list of origins.

const normalizeOrigin = (value) => String(value || "").trim().replace(/\/+$/, "");

const getAllowedOrigins = () =>
  [process.env.CLIENT_URL, process.env.CLIENT_URLS, process.env.FRONTEND_URL]
    .filter(Boolean)
    .join(",")
    .split(",")
    .map(normalizeOrigin)
    .filter(Boolean);

const isLocalOrigin = (origin) =>
  /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/i.test(origin);

// Vercel preview deployments get a new hostname for each deploy.
const isVercelOrigin = (origin) =>
  /^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(origin);

const isAllowedOrigin = (origin) => {
  // Requests without an Origin header (health checks, curl, server-to-server).
  if (!origin) return true;

  const clean = normalizeOrigin(origin);

  if (getAllowedOrigins().includes(clean)) return true;
  if (isVercelOrigin(clean)) return true;
  if (process.env.NODE_ENV !== "production" && isLocalOrigin(clean)) return true;

  return false;
};

// Callback for the `cors` package. A disallowed origin gets no CORS headers.
const corsOrigin = (origin, callback) => {
  if (isAllowedOrigin(origin)) {
    return callback(null, true);
  }
  return callback(null, false);
};

module.exports = {
  getAllowedOrigins,
  isAllowedOrigin,
  corsOrigin,
};
