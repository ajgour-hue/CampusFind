import crypto from "crypto";

export const OTP_EXPIRY_MS = 2 * 60 * 1000; // 2 minutes
export const OTP_RESEND_COOLDOWN_MS = 30 * 1000; // 30 seconds
export const OTP_TTL_BUFFER_MS = 10 * 60 * 1000; // keep record briefly for reset flow

export const generateOtp = () => {
  return String(crypto.randomInt(100000, 1000000));
};

export const hashValue = (value) => {
  const secret = process.env.JWT_SECRET || "fallback_otp_secret";
  return crypto.createHmac("sha256", secret).update(String(value)).digest("hex");
};

export const verifyHashedValue = (plainValue, expectedHash) => {
  if (!plainValue || !expectedHash) return false;
  const computed = Buffer.from(hashValue(plainValue), "hex");
  const expected = Buffer.from(String(expectedHash), "hex");
  if (computed.length !== expected.length) return false;
  return crypto.timingSafeEqual(computed, expected);
};

export const generateResetToken = () => {
  return crypto.randomBytes(32).toString("hex");
};

export const maskEmail = (email = "") => {
  const [user, domain] = String(email).split("@");
  if (!domain) return email;
  const visible = user.slice(0, Math.min(2, user.length));
  return `${visible}${"*".repeat(Math.max(2, user.length - 2))}@${domain}`;
};

export const maskPhone = (phone = "") => {
  const p = String(phone);
  if (p.length < 4) return "****";
  return `+91 ${p.slice(0, 2)}******${p.slice(-2)}`;
};
