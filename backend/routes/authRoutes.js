import { Router } from "express";
import { body } from "express-validator";
import {
  forgotPassword,
  getMe,
  login,
  logout,
  register,
  resendOtp,
  resetPassword,
  verifyOtp,
} from "../controllers/authController.js";
import { protect } from "../middleware/authMiddleware.js";
import { authLimiter, otpLimiter } from "../middleware/rateLimitMiddleware.js";
import { handleValidation } from "../middleware/validateMiddleware.js";

const router = Router();

router.post(
  "/register",
  otpLimiter,
  [
    body("name")
      .trim()
      .isLength({ min: 2, max: 80 })
      .withMessage("Full name must be between 2 and 80 characters."),
    body("rollNumber")
      .trim()
      .isLength({ min: 2, max: 40 })
      .withMessage("Roll number / Enrollment number is required."),
    body("email").trim().isEmail().withMessage("Please enter a valid email address."),
    body("phone")
      .trim()
      .matches(/^[6-9]\d{9}$/)
      .withMessage("Please enter a valid 10-digit mobile number."),
    body("password")
      .isLength({ min: 6, max: 128 })
      .withMessage("Password must be at least 6 characters."),
  ],
  handleValidation,
  register
);

router.post(
  "/verify-otp",
  authLimiter,
  [
    body("identifier").trim().notEmpty().withMessage("Identifier is required."),
    body("otp")
      .trim()
      .matches(/^\d{6}$/)
      .withMessage("Please enter a valid 6-digit OTP."),
    body("purpose")
      .isIn(["register", "reset"])
      .withMessage("OTP purpose must be register or reset."),
  ],
  handleValidation,
  verifyOtp
);

router.post(
  "/resend-otp",
  otpLimiter,
  [
    body("identifier").trim().notEmpty().withMessage("Identifier is required."),
    body("purpose")
      .isIn(["register", "reset"])
      .withMessage("OTP purpose must be register or reset."),
  ],
  handleValidation,
  resendOtp
);

router.post(
  "/login",
  authLimiter,
  [
    body("identifier")
      .trim()
      .notEmpty()
      .withMessage("Please enter your email or mobile number."),
    body("password").notEmpty().withMessage("Password is required."),
  ],
  handleValidation,
  login
);

router.post("/logout", logout);

router.get("/me", protect, getMe);

router.post(
  "/forgot-password",
  otpLimiter,
  [
    body("identifier")
      .trim()
      .notEmpty()
      .withMessage("Please enter your registered email or mobile number."),
  ],
  handleValidation,
  forgotPassword
);

router.post(
  "/reset-password",
  authLimiter,
  [
    body("identifier").trim().notEmpty().withMessage("Identifier is required."),
    body("resetToken").trim().notEmpty().withMessage("Reset token is required."),
    body("password")
      .isLength({ min: 6, max: 128 })
      .withMessage("New password must be at least 6 characters."),
  ],
  handleValidation,
  resetPassword
);

export default router;
