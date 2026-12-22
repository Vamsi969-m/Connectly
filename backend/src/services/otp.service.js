const crypto = require("crypto");

const OTP_LENGTH = 6;
const OTP_TTL_MS = 5 * 60 * 1000;
const OTP_MAX_ATTEMPTS = 5;
const OTP_RESEND_COOLDOWN_MS = 60 * 1000;

const getOtpSecret = () => process.env.OTP_SECRET || process.env.JWT_SECRET;

// Generate a cryptographically secure six-digit numeric OTP.
const generateOtp = () => {
  const number = crypto.randomInt(0, 10 ** OTP_LENGTH);
  return String(number).padStart(OTP_LENGTH, "0");
};

const hashOtp = (otp, email) => {
  const secret = getOtpSecret();
  if (!secret) {
    throw new Error("OTP secret is not configured");
  }

  // Bind the hash to the email so a code cannot be reused for another account.
  return crypto
    .createHmac("sha256", secret)
    .update(`${String(email).toLowerCase().trim()}:${String(otp)}`)
    .digest("hex");
};

const timingSafeEqualHex = (a, b) => {
  if (typeof a !== "string" || typeof b !== "string") return false;
  const bufferA = Buffer.from(a, "hex");
  const bufferB = Buffer.from(b, "hex");
  if (bufferA.length === 0 || bufferA.length !== bufferB.length) return false;
  return crypto.timingSafeEqual(bufferA, bufferB);
};

const verifyOtpHash = (otp, email, storedHash) => {
  if (!/^\d{6}$/.test(String(otp))) return false;
  return timingSafeEqualHex(hashOtp(otp, email), storedHash);
};

const getOtpExpiry = (from = Date.now()) => new Date(from + OTP_TTL_MS);

module.exports = {
  OTP_LENGTH,
  OTP_TTL_MS,
  OTP_MAX_ATTEMPTS,
  OTP_RESEND_COOLDOWN_MS,
  generateOtp,
  hashOtp,
  verifyOtpHash,
  getOtpExpiry,
};
