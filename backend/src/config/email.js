const nodemailer = require("nodemailer");

let transporter = null;

const clean = (value) => (typeof value === "string" ? value.trim() : "");

const getEmailConfig = () => {
  const user = clean(process.env.EMAIL_USER);
  const pass = clean(process.env.EMAIL_PASS).replace(/\s/g, "");
  const port = Number(process.env.EMAIL_PORT) || 465;

  return {
    host: clean(process.env.EMAIL_HOST) || "smtp.gmail.com",
    port,
    secure:
      process.env.EMAIL_SECURE !== undefined && clean(process.env.EMAIL_SECURE) !== ""
        ? clean(process.env.EMAIL_SECURE) !== "false"
        : port === 465,
    user,
    pass,
    from: clean(process.env.EMAIL_FROM) || user,
    brevoApiKey: clean(process.env.BREVO_API_KEY),
    brevoApiUrl:
      clean(process.env.BREVO_API_URL) || "https://api.brevo.com/v3/smtp/email",
  };
};

const isSmtpConfigured = () => {
  const { user, pass } = getEmailConfig();
  const isRender = clean(process.env.RENDER).toLowerCase() === "true";
  const smtpAllowedOnRender =
    clean(process.env.ALLOW_RENDER_SMTP).toLowerCase() === "true";

  if (isRender && !smtpAllowedOnRender) {
    return false;
  }

  return Boolean(
    user &&
      pass &&
      !user.includes("yourgmail") &&
      !pass.includes("your_google")
  );
};

// Brevo sends over HTTPS (port 443). Use it on hosts that block SMTP ports,
// such as Render free web services.
const isBrevoConfigured = () => {
  const { brevoApiKey, user } = getEmailConfig();
  return Boolean(
    brevoApiKey &&
      user &&
      !brevoApiKey.includes("replace") &&
      !brevoApiKey.includes("your_") &&
      !user.includes("yourgmail") &&
      !user.includes("you@")
  );
};

const isEmailConfigured = () => isBrevoConfigured() || isSmtpConfigured();

const getTransporter = () => {
  if (!isSmtpConfigured()) {
    throw new Error("Email service is not configured");
  }

  if (!transporter) {
    const { host, port, secure, user, pass } = getEmailConfig();
    transporter = nodemailer.createTransport({
      host,
      port,
      secure,
      auth: { user, pass },
      connectionTimeout: 10000,
      greetingTimeout: 10000,
      socketTimeout: 15000,
    });
  }

  return transporter;
};

const verifyEmailConnection = async () => {
  if (isBrevoConfigured()) {
    return { configured: true, provider: "brevo" };
  }

  if (!isSmtpConfigured()) {
    return { configured: false };
  }

  await getTransporter().verify();
  return { configured: true, provider: "smtp" };
};

module.exports = {
  getEmailConfig,
  getTransporter,
  isSmtpConfigured,
  isBrevoConfigured,
  isEmailConfigured,
  verifyEmailConnection,
};
