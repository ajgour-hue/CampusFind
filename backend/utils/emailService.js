import nodemailer from "nodemailer";

const isSmtpConfigured = () =>
  Boolean(process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS);

let cachedTransporter = null;

const getTransporter = () => {
  if (!isSmtpConfigured()) return null;
  if (cachedTransporter) return cachedTransporter;

  cachedTransporter = nodemailer.createTransport({
    host: process.env.SMTP_HOST,
    port: Number(process.env.SMTP_PORT || 587),
    secure: String(process.env.SMTP_SECURE) === "true",
    auth: {
      user: process.env.SMTP_USER,
      pass: process.env.SMTP_PASS,
    },
  });

  return cachedTransporter;
};

export const sendOtpEmail = async ({ to, name, otp, purpose }) => {
  const actionLabel =
    purpose === "register" ? "verify your CampusFind account" : "reset your CampusFind password";

  const subject =
    purpose === "register"
      ? "CampusFind - Verify Your Account OTP"
      : "CampusFind - Password Reset OTP";

  const transporter = getTransporter();
  if (!transporter) {
    if (process.env.NODE_ENV !== "production") {
      console.log(
        `[DEV OTP] Purpose: ${purpose} | Recipient: ${to} | OTP: ${otp} (expires in 2 minutes)`
      );
    }
    return { delivered: false, channel: "dev-console" };
  }

  const from = process.env.EMAIL_FROM || process.env.SMTP_USER;

  await transporter.sendMail({
    from,
    to,
    subject,
    text: `Hi ${name || "Student"},\n\nUse the OTP ${otp} to ${actionLabel}. This code expires in 2 minutes.\n\nIf you did not request this, please ignore this email.\n\n- CampusFind Team`,
    html: `
      <div style="font-family:Poppins,Arial,sans-serif;max-width:520px;margin:0 auto;padding:28px;border-radius:16px;background:#f4f6fb;color:#1e293b;">
        <h2 style="margin:0 0 8px;color:#4f46e5;">CampusFind</h2>
        <p style="margin:0 0 18px;font-size:15px;">Hi ${name || "Student"},</p>
        <p style="margin:0 0 18px;font-size:14px;line-height:1.6;">
          Use the following 6-digit One-Time Password to ${actionLabel}:
        </p>
        <div style="background:#ffffff;border:2px solid #e2e8f0;border-radius:12px;padding:18px;text-align:center;font-size:32px;font-weight:700;letter-spacing:8px;color:#4f46e5;margin:18px 0;">
          ${otp}
        </div>
        <p style="font-size:13px;color:#64748b;margin:0;">
          This OTP expires in <strong>2 minutes</strong>. Never share it with anyone.
        </p>
      </div>
    `,
  });

  return { delivered: true, channel: "email" };
};
