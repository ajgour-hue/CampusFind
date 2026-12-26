import bcrypt from "bcryptjs";
import User from "../models/User.js";
import OtpVerification from "../models/OtpVerification.js";
import {
  OTP_EXPIRY_MS,
  OTP_RESEND_COOLDOWN_MS,
  OTP_TTL_BUFFER_MS,
  generateOtp,
  generateResetToken,
  hashValue,
  maskEmail,
  maskPhone,
  verifyHashedValue,
} from "../utils/otpService.js";
import {
  getClearCookieOptions,
  getCookieOptions,
  signAuthToken,
} from "../utils/tokenService.js";
import { sendOtpEmail } from "../utils/emailService.js";
import { COOKIE_NAME } from "../middleware/authMiddleware.js";

const shouldExposeDevOtp = () =>
  process.env.NODE_ENV === "development" && String(process.env.DEV_EXPOSE_OTP) === "true";

// @desc   Start registration & send OTP (does NOT create active User yet)
// @route  POST /api/auth/register
export const register = async (req, res, next) => {
  try {
    const name = req.body.name.trim();
    const rollNumber = req.body.rollNumber.trim().toUpperCase();
    const email = req.body.email.trim().toLowerCase();
    const phone = req.body.phone.trim();
    const password = req.body.password;

    // Check duplicates against existing verified users
    const existing = await User.findOne({
      $or: [{ email }, { phone }, { rollNumber }],
    });

    if (existing) {
      if (existing.email === email) {
        return res.status(409).json({
          success: false,
          message: "This email address is already registered.",
        });
      }
      if (existing.phone === phone) {
        return res.status(409).json({
          success: false,
          message: "This mobile number is already registered.",
        });
      }
      return res.status(409).json({
        success: false,
        message: "This roll number is already registered.",
      });
    }

    // Check resend cooldown if an active pending OTP exists for same email/phone
    const existingOtp = await OtpVerification.findOne({
      purpose: "register",
      $or: [{ email }, { phone }],
    }).sort({ createdAt: -1 });

    if (existingOtp && existingOtp.resendAvailableAt > new Date()) {
      const waitSeconds = Math.ceil((existingOtp.resendAvailableAt.getTime() - Date.now()) / 1000);
      return res.status(429).json({
        success: false,
        message: `Please wait ${waitSeconds} seconds before requesting another OTP.`,
        retryAfter: waitSeconds,
      });
    }

    // Clean up stale pending register requests for the same email/phone
    await OtpVerification.deleteMany({
      purpose: "register",
      $or: [{ email }, { phone }],
    });

    const passwordHash = await bcrypt.hash(password, 12);
    const otp = generateOtp();
    const now = Date.now();

    await OtpVerification.create({
      purpose: "register",
      identifier: email,
      email,
      phone,
      otpHash: hashValue(otp),
      expiresAt: new Date(now + OTP_EXPIRY_MS),
      resendAvailableAt: new Date(now + OTP_RESEND_COOLDOWN_MS),
      ttlDeleteAt: new Date(now + OTP_EXPIRY_MS + OTP_TTL_BUFFER_MS),
      registrationData: {
        name,
        rollNumber,
        email,
        phone,
        passwordHash,
      },
    });

    const delivery = await sendOtpEmail({ to: email, name, otp, purpose: "register" });

    res.status(200).json({
      success: true,
      message: delivery.delivered
        ? "OTP sent to your registered email address."
        : "OTP generated. Configure SMTP in backend/.env for email delivery.",
      purpose: "register",
      identifier: email,
      targetDisplay: `${maskEmail(email)} / ${maskPhone(phone)}`,
      expiresInSeconds: OTP_EXPIRY_MS / 1000,
      resendAfterSeconds: OTP_RESEND_COOLDOWN_MS / 1000,
      deliveryChannel: delivery.channel,
      ...(shouldExposeDevOtp() ? { devOtp: otp } : {}),
    });
  } catch (err) {
    next(err);
  }
};

// @desc   Resend OTP with 30-second cooldown
// @route  POST /api/auth/resend-otp
export const resendOtp = async (req, res, next) => {
  try {
    const identifier = String(req.body.identifier || "").trim().toLowerCase();
    const purpose = req.body.purpose === "reset" ? "reset" : "register";

    const record = await OtpVerification.findOne({
      purpose,
      $or: [{ identifier }, { email: identifier }, { phone: identifier }],
    }).sort({ createdAt: -1 });

    if (!record) {
      return res.status(404).json({
        success: false,
        message: "No active OTP request found. Please start again.",
      });
    }

    if (record.resendAvailableAt > new Date()) {
      const waitSeconds = Math.ceil((record.resendAvailableAt.getTime() - Date.now()) / 1000);
      return res.status(429).json({
        success: false,
        message: `Please wait ${waitSeconds} seconds before resending OTP.`,
        retryAfter: waitSeconds,
      });
    }

    const otp = generateOtp();
    const now = Date.now();

    record.otpHash = hashValue(otp);
    record.expiresAt = new Date(now + OTP_EXPIRY_MS);
    record.resendAvailableAt = new Date(now + OTP_RESEND_COOLDOWN_MS);
    record.ttlDeleteAt = new Date(now + OTP_EXPIRY_MS + OTP_TTL_BUFFER_MS);
    record.attempts = 0;
    record.verified = false;
    record.resetTokenHash = null;
    await record.save();

    const name = record.registrationData?.name || "Student";
    const delivery = await sendOtpEmail({ to: record.email, name, otp, purpose });

    res.status(200).json({
      success: true,
      message: delivery.delivered
        ? "A new OTP has been sent to your email."
        : "A new OTP has been generated.",
      expiresInSeconds: OTP_EXPIRY_MS / 1000,
      resendAfterSeconds: OTP_RESEND_COOLDOWN_MS / 1000,
      deliveryChannel: delivery.channel,
      ...(shouldExposeDevOtp() ? { devOtp: otp } : {}),
    });
  } catch (err) {
    next(err);
  }
};

// @desc   Verify OTP for registration or password reset
// @route  POST /api/auth/verify-otp
export const verifyOtp = async (req, res, next) => {
  try {
    const identifier = String(req.body.identifier || "").trim().toLowerCase();
    const otp = String(req.body.otp || "").trim();
    const purpose = req.body.purpose === "reset" ? "reset" : "register";

    const record = await OtpVerification.findOne({
      purpose,
      $or: [{ identifier }, { email: identifier }, { phone: identifier }],
    }).sort({ createdAt: -1 });

    if (!record) {
      return res.status(400).json({
        success: false,
        message: "OTP session not found or expired. Please request a new OTP.",
      });
    }

    if (record.expiresAt < new Date()) {
      return res.status(400).json({
        success: false,
        message: "OTP has expired. Please click Resend OTP.",
      });
    }

    if (record.attempts >= record.maxAttempts) {
      return res.status(429).json({
        success: false,
        message: "Too many incorrect OTP attempts. Please resend a new OTP.",
      });
    }

    const isValid = verifyHashedValue(otp, record.otpHash);
    if (!isValid) {
      record.attempts += 1;
      await record.save();
      const left = Math.max(0, record.maxAttempts - record.attempts);
      return res.status(400).json({
        success: false,
        message: `Incorrect OTP. ${left} attempt${left === 1 ? "" : "s"} remaining.`,
      });
    }

    // Registration flow: NOW create the verified User in MongoDB
    if (purpose === "register") {
      const data = record.registrationData;
      if (!data || !data.email || !data.passwordHash) {
        await record.deleteOne();
        return res.status(400).json({
          success: false,
          message: "Registration data expired. Please register again.",
        });
      }

      const duplicate = await User.findOne({
        $or: [{ email: data.email }, { phone: data.phone }, { rollNumber: data.rollNumber }],
      });

      if (duplicate) {
        await record.deleteOne();
        return res.status(409).json({
          success: false,
          message: "An account with this email, phone, or roll number already exists.",
        });
      }

      const user = await User.create({
        name: data.name,
        rollNumber: data.rollNumber,
        email: data.email,
        phone: data.phone,
        password: data.passwordHash,
        isVerified: true,
      });

      await OtpVerification.deleteMany({ purpose: "register", email: data.email });

      return res.status(201).json({
        success: true,
        message: "Account verified and created successfully! Please log in.",
        user: user.toSafeObject(),
      });
    }

    // Password reset flow: issue a short-lived single-use reset token
    const resetToken = generateResetToken();
    record.verified = true;
    record.resetTokenHash = hashValue(resetToken);
    record.expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes to finish resetting
    record.ttlDeleteAt = new Date(Date.now() + 12 * 60 * 1000);
    await record.save();

    res.status(200).json({
      success: true,
      message: "OTP verified! Please set your new password.",
      resetToken,
      identifier: record.email,
    });
  } catch (err) {
    next(err);
  }
};

// @desc   Login with email or mobile number
// @route  POST /api/auth/login
export const login = async (req, res, next) => {
  try {
    const rawId = String(req.body.identifier || "").trim();
    const identifier = rawId.toLowerCase();
    const password = req.body.password;
    const remember = Boolean(req.body.remember);

    const user = await User.findOne({
      $or: [{ email: identifier }, { phone: rawId }],
    }).select("+password");

    if (!user) {
      return res.status(401).json({
        success: false,
        message: "Incorrect email/mobile number or password.",
      });
    }

    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      return res.status(401).json({
        success: false,
        message: "Incorrect email/mobile number or password.",
      });
    }

    if (!user.isVerified) {
      return res.status(403).json({
        success: false,
        message: "Your account is not verified yet.",
      });
    }

    const token = signAuthToken(user, remember);
    res.cookie(COOKIE_NAME, token, getCookieOptions(remember));

    res.status(200).json({
      success: true,
      message: `Welcome back, ${user.name.split(" ")[0]}!`,
      user: user.toSafeObject(),
    });
  } catch (err) {
    next(err);
  }
};

// @desc   Logout user (clear HTTP-only cookie)
// @route  POST /api/auth/logout
export const logout = (_req, res) => {
  res.clearCookie(COOKIE_NAME, getClearCookieOptions());
  res.status(200).json({
    success: true,
    message: "You have been logged out.",
  });
};

// @desc   Get current authenticated user
// @route  GET /api/auth/me
export const getMe = async (req, res) => {
  res.status(200).json({
    success: true,
    user: req.user.toSafeObject(),
  });
};

// @desc   Request OTP for password reset
// @route  POST /api/auth/forgot-password
export const forgotPassword = async (req, res, next) => {
  try {
    const rawId = String(req.body.identifier || "").trim();
    const identifier = rawId.toLowerCase();

    const user = await User.findOne({
      $or: [{ email: identifier }, { phone: rawId }],
    });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "No account found with this email or mobile number.",
      });
    }

    const existingOtp = await OtpVerification.findOne({
      purpose: "reset",
      userId: user._id,
    }).sort({ createdAt: -1 });

    if (existingOtp && existingOtp.resendAvailableAt > new Date()) {
      const waitSeconds = Math.ceil((existingOtp.resendAvailableAt.getTime() - Date.now()) / 1000);
      return res.status(429).json({
        success: false,
        message: `Please wait ${waitSeconds} seconds before requesting another OTP.`,
        retryAfter: waitSeconds,
      });
    }

    await OtpVerification.deleteMany({ purpose: "reset", userId: user._id });

    const otp = generateOtp();
    const now = Date.now();

    await OtpVerification.create({
      purpose: "reset",
      identifier: user.email,
      email: user.email,
      phone: user.phone,
      userId: user._id,
      otpHash: hashValue(otp),
      expiresAt: new Date(now + OTP_EXPIRY_MS),
      resendAvailableAt: new Date(now + OTP_RESEND_COOLDOWN_MS),
      ttlDeleteAt: new Date(now + OTP_EXPIRY_MS + OTP_TTL_BUFFER_MS),
    });

    const delivery = await sendOtpEmail({
      to: user.email,
      name: user.name,
      otp,
      purpose: "reset",
    });

    res.status(200).json({
      success: true,
      message: delivery.delivered
        ? "Password reset OTP sent to your registered email."
        : "Password reset OTP generated.",
      purpose: "reset",
      identifier: user.email,
      targetDisplay: `${maskEmail(user.email)} / ${maskPhone(user.phone)}`,
      expiresInSeconds: OTP_EXPIRY_MS / 1000,
      resendAfterSeconds: OTP_RESEND_COOLDOWN_MS / 1000,
      deliveryChannel: delivery.channel,
      ...(shouldExposeDevOtp() ? { devOtp: otp } : {}),
    });
  } catch (err) {
    next(err);
  }
};

// @desc   Reset password using verified OTP resetToken & invalidate existing sessions
// @route  POST /api/auth/reset-password
export const resetPassword = async (req, res, next) => {
  try {
    const identifier = String(req.body.identifier || "").trim().toLowerCase();
    const resetToken = String(req.body.resetToken || "").trim();
    const password = req.body.password;

    const record = await OtpVerification.findOne({
      purpose: "reset",
      verified: true,
      $or: [{ identifier }, { email: identifier }],
    }).sort({ createdAt: -1 });

    if (!record || !record.resetTokenHash || record.expiresAt < new Date()) {
      return res.status(400).json({
        success: false,
        message: "Reset session expired or invalid. Please request a new OTP.",
      });
    }

    if (!verifyHashedValue(resetToken, record.resetTokenHash)) {
      return res.status(400).json({
        success: false,
        message: "Invalid reset token. Please verify OTP again.",
      });
    }

    const user = await User.findById(record.userId);
    if (!user) {
      await record.deleteOne();
      return res.status(404).json({
        success: false,
        message: "User account no longer exists.",
      });
    }

    user.password = await bcrypt.hash(password, 12);
    user.tokenVersion = (user.tokenVersion || 0) + 1; // invalidates all existing JWT cookies
    await user.save();

    await OtpVerification.deleteMany({ purpose: "reset", userId: user._id });
    res.clearCookie(COOKIE_NAME, getClearCookieOptions());

    res.status(200).json({
      success: true,
      message: "Password changed successfully! Please log in with your new password.",
    });
  } catch (err) {
    next(err);
  }
};
