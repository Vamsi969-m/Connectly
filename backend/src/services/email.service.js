const {
  getTransporter,
  getEmailConfig,
} = require("../config/email");
const { buildVerificationEmail } = require("../templates/verificationEmail.template");

const sendVerificationEmail = async ({ to, name, otp, expiresInMinutes }) => {
  const { subject, html, text } = buildVerificationEmail({
    name,
    otp,
    expiresInMinutes,
  });

  const { from } = getEmailConfig();
  const transporter = getTransporter();
  await transporter.sendMail({ from, to, subject, html, text });
};

module.exports = { sendVerificationEmail };
