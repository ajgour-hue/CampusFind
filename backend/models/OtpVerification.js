import mongoose from "mongoose";

const otpVerificationSchema = new mongoose.Schema(
  {
    purpose: {
      type: String,
      enum: ["register", "reset"],
      required: true,
      index: true,
    },
    identifier: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      index: true,
    },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
      index: true,
    },
    phone: {
      type: String,
      required: true,
      trim: true,
      index: true,
    },
    otpHash: {
      type: String,
      required: true,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
    resendAvailableAt: {
      type: Date,
      required: true,
    },
    attempts: {
      type: Number,
      default: 0,
    },
    maxAttempts: {
      type: Number,
      default: 5,
    },
    verified: {
      type: Boolean,
      default: false,
    },
    // Pending registration payload (never creates an active User until OTP succeeds)
    registrationData: {
      name: String,
      rollNumber: String,
      email: String,
      phone: String,
      passwordHash: String,
    },
    // Reference to existing User for password reset
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    // Signed hash for step 2 of password reset after OTP verification
    resetTokenHash: {
      type: String,
      default: null,
    },
    // Auto-delete record shortly after expiry
    ttlDeleteAt: {
      type: Date,
      required: true,
      index: { expires: 0 },
    },
  },
  {
    timestamps: true,
  }
);

otpVerificationSchema.index({ purpose: 1, email: 1, phone: 1 });

const OtpVerification = mongoose.model("OtpVerification", otpVerificationSchema);
export default OtpVerification;
