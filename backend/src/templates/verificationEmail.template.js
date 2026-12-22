const escapeHtml = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const buildVerificationEmail = ({ name, otp, expiresInMinutes = 5 }) => {
  const safeName = escapeHtml(name || "there");
  const safeOtp = escapeHtml(otp);
  const minutes = Number(expiresInMinutes) || 5;

  const subject = "Verify Your Connectly Account";

  const html = `<!DOCTYPE html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${subject}</title>
  </head>
  <body style="margin:0;padding:0;background-color:#FFF8F2;font-family:Arial,Helvetica,sans-serif;color:#171717;">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background-color:#FFF8F2;padding:32px 12px;">
      <tr>
        <td align="center">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:560px;background-color:#FFFFFF;border:1px solid #EEEEEE;border-radius:20px;overflow:hidden;">
            <tr>
              <td style="background-color:#FF6B00;padding:24px 32px;">
                <span style="font-size:22px;font-weight:800;letter-spacing:-0.5px;color:#FFFFFF;">Connectly</span>
                <span style="display:block;margin-top:4px;font-size:12px;color:#FFE3D1;">Find events. Meet people. Make connections.</span>
              </td>
            </tr>
            <tr>
              <td style="padding:32px;">
                <p style="margin:0 0 12px;font-size:18px;font-weight:700;color:#171717;">Welcome to Connectly, ${safeName}!</p>
                <p style="margin:0 0 24px;font-size:14px;line-height:1.6;color:#555555;">
                  Thanks for creating your account. Use the six-digit code below to verify your email address.
                </p>
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0">
                  <tr>
                    <td align="center" style="background-color:#FFF8F2;border:1px dashed #FF8A33;border-radius:16px;padding:22px 12px;">
                      <span style="font-size:36px;font-weight:800;letter-spacing:10px;color:#FF6B00;">${safeOtp}</span>
                    </td>
                  </tr>
                </table>
                <p style="margin:20px 0 0;font-size:13px;line-height:1.6;color:#555555;">
                  This code expires in <strong style="color:#171717;">${minutes} minutes</strong>.
                </p>
                <p style="margin:20px 0 0;font-size:13px;line-height:1.6;color:#777777;background-color:#FFF8F2;border-left:3px solid #FF6B00;border-radius:8px;padding:12px 14px;">
                  Security warning: Do not share this code with anyone. Connectly staff will never ask you for it. If you did not create this account, ignore this email.
                </p>
              </td>
            </tr>
            <tr>
              <td style="padding:18px 32px;border-top:1px solid #EEEEEE;font-size:11px;color:#777777;">
                This is an automated message from Connectly. Please do not reply to this email.
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>`;

  const text = `Welcome to Connectly, ${name || "there"}!\n\nYour Connectly verification code is: ${otp}\n\nThis code expires in ${minutes} minutes.\n\nSecurity warning: Do not share this code with anyone. If you did not create this account, ignore this email.`;

  return { subject, html, text };
};

module.exports = { buildVerificationEmail };
