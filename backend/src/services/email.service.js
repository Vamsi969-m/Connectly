const {
  getTransporter,
  getEmailConfig,
  isBrevoConfigured,
} = require("../config/email");
const { buildVerificationEmail } = require("../templates/verificationEmail.template");

// Send with the Brevo HTTPS API. It works on Render free web services, where
// outbound SMTP ports 25, 465 and 587 are blocked.
const sendWithBrevo = async ({ to, name, subject, html, text }) => {
  const { brevoApiKey, brevoApiUrl, user } = getEmailConfig();

  const response = await fetch(brevoApiUrl, {
    method: "POST",
    headers: {
      "api-key": brevoApiKey,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      sender: { name: "Connectly", email: user },
      to: [{ email: to, ...(name ? { name } : {}) }],
      subject,
      htmlContent: html,
      textContent: text,
    }),
  });

  if (!response.ok) {
    let detail = "";
    try {
      detail = (await response.text()).slice(0, 200);
    } catch {
      detail = "";
    }
    throw new Error(
      `Email API rejected the request (${response.status})${detail ? `: ${detail}` : ""}`
    );
  }
};

const sendVerificationEmail = async ({ to, name, otp, expiresInMinutes }) => {
  const { subject, html, text } = buildVerificationEmail({
    name,
    otp,
    expiresInMinutes,
  });

  if (isBrevoConfigured()) {
    await sendWithBrevo({ to, name, subject, html, text });
    return;
  }

  const { from } = getEmailConfig();
  const transporter = getTransporter();
  await transporter.sendMail({ from, to, subject, html, text });
};

module.exports = { sendVerificationEmail };
