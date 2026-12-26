import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import AuthLayout from "../components/AuthLayout";
import OtpInput from "../components/OtpInput";
import { useToast } from "../context/ToastContext";
import { authApi, getErrorMessage } from "../services/api";

export default function ForgotPassword() {
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [step, setStep] = useState("request"); // "request" | "otp" | "reset"
  const [identifier, setIdentifier] = useState("");
  const [otpIdentifier, setOtpIdentifier] = useState("");
  const [targetDisplay, setTargetDisplay] = useState("");
  const [otp, setOtp] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPass, setShowPass] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [devOtp, setDevOtp] = useState("");
  const [shakeOtp, setShakeOtp] = useState(false);

  const [expiresAt, setExpiresAt] = useState(0);
  const [resendAt, setResendAt] = useState(0);
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    if (step !== "otp") return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [step]);

  const secondsLeft = Math.max(0, Math.floor((expiresAt - now) / 1000));
  const resendWait = Math.max(0, Math.ceil((resendAt - now) / 1000));
  const formattedTimer = `${String(Math.floor(secondsLeft / 60)).padStart(2, "0")}:${String(
    secondsLeft % 60
  ).padStart(2, "0")}`;

  const handleRequestOtp = async (e) => {
    e.preventDefault();
    if (!identifier.trim()) return showToast("Enter your email or mobile number", "error");

    setSubmitting(true);
    try {
      const res = await authApi.forgotPassword({ identifier: identifier.trim() });
      const current = Date.now();
      setOtpIdentifier(res.identifier || identifier.trim().toLowerCase());
      setTargetDisplay(res.targetDisplay || identifier.trim());
      setExpiresAt(current + (res.expiresInSeconds || 120) * 1000);
      setResendAt(current + (res.resendAfterSeconds || 30) * 1000);
      setNow(current);
      setOtp("");
      setDevOtp(res.devOtp || "");
      setStep("otp");
      showToast(res.message || "OTP sent to your registered email.", "info", 5000);
    } catch (err) {
      showToast(getErrorMessage(err, "No account found with this email/number"), "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyOtp = async (e) => {
    e.preventDefault();
    if (otp.length !== 6) return showToast("Please enter the 6-digit OTP", "error");
    if (secondsLeft <= 0) return showToast("OTP has expired. Please resend it.", "error");

    setSubmitting(true);
    try {
      const res = await authApi.verifyOtp({
        identifier: otpIdentifier,
        otp,
        purpose: "reset",
      });
      setResetToken(res.resetToken);
      setOtpIdentifier(res.identifier || otpIdentifier);
      setStep("reset");
      showToast(res.message || "OTP verified! Set your new password.", "success");
    } catch (err) {
      setShakeOtp(false);
      requestAnimationFrame(() => setShakeOtp(true));
      setTimeout(() => setShakeOtp(false), 550);
      showToast(getErrorMessage(err, "Incorrect OTP!"), "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleResendOtp = async () => {
    if (resendWait > 0 || submitting) return;
    setSubmitting(true);
    try {
      const res = await authApi.resendOtp({
        identifier: otpIdentifier,
        purpose: "reset",
      });
      const current = Date.now();
      setExpiresAt(current + (res.expiresInSeconds || 120) * 1000);
      setResendAt(current + (res.resendAfterSeconds || 30) * 1000);
      setNow(current);
      setOtp("");
      setDevOtp(res.devOtp || "");
      showToast(res.message || "A new OTP has been sent.", "info", 5000);
    } catch (err) {
      showToast(getErrorMessage(err, "Could not resend OTP"), "error");
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    if (password.length < 6) {
      return showToast("Password must be at least 6 characters", "error");
    }
    if (password !== confirmPassword) {
      return showToast("Passwords do not match", "error");
    }

    setSubmitting(true);
    try {
      const res = await authApi.resetPassword({
        identifier: otpIdentifier,
        resetToken,
        password,
      });
      showToast(res.message || "Password reset successfully! Please login.", "success");
      navigate("/login");
    } catch (err) {
      showToast(getErrorMessage(err, "Could not reset password"), "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthLayout>
      {step === "request" && (
        <form className="auth-form" onSubmit={handleRequestOtp} autoComplete="off">
          <h2>Forgot Password?</h2>
          <p className="sub">Enter your email or mobile number and we will send you an OTP</p>

          <div className="field">
            <i className="fa-solid fa-user" />
            <input
              type="text"
              placeholder="Email or mobile number"
              value={identifier}
              onChange={(e) => setIdentifier(e.target.value)}
              required
            />
          </div>

          <button className="btn primary full" type="submit" disabled={submitting}>
            {submitting ? "Sending OTP..." : "Send OTP"} <i className="fa-solid fa-paper-plane" />
          </button>

          <p className="switch">
            <Link to="/login">
              <i className="fa-solid fa-arrow-left" /> Back to login
            </Link>
          </p>
        </form>
      )}

      {step === "otp" && (
        <form className="auth-form" onSubmit={handleVerifyOtp} autoComplete="off">
          <h2>Verify OTP</h2>
          <p className="sub">
            A 6-digit OTP was sent to <b>{targetDisplay}</b>
          </p>

          {devOtp && (
            <div className="dev-otp-banner">
              Dev Mode OTP: <strong>{devOtp}</strong> (configure SMTP to send real emails)
            </div>
          )}

          <OtpInput value={otp} onChange={setOtp} shake={shakeOtp} />

          <p className="timer">
            OTP expires in: <b>{formattedTimer}</b>
          </p>

          <button className="btn primary full" type="submit" disabled={submitting}>
            {submitting ? "Verifying..." : "Verify OTP"}{" "}
            <i className="fa-solid fa-shield-halved" />
          </button>

          <p className="switch">
            Didn&apos;t get the OTP?{" "}
            <button
              type="button"
              className={`link-btn ${resendWait > 0 ? "disabled" : ""}`}
              onClick={handleResendOtp}
              disabled={resendWait > 0 || submitting}
            >
              {resendWait > 0 ? `Resend OTP (${resendWait}s)` : "Resend OTP"}
            </button>
          </p>

          <p className="switch">
            <Link to="/login">
              <i className="fa-solid fa-arrow-left" /> Back to login
            </Link>
          </p>
        </form>
      )}

      {step === "reset" && (
        <form className="auth-form" onSubmit={handleResetPassword} autoComplete="off">
          <h2>New Password</h2>
          <p className="sub">Set your new password</p>

          <div className="field">
            <i className="fa-solid fa-lock" />
            <input
              type={showPass ? "text" : "password"}
              placeholder="New password (min 6 characters)"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
            <button
              type="button"
              className="eye"
              onClick={() => setShowPass((p) => !p)}
              aria-label={showPass ? "Hide password" : "Show password"}
            >
              <i className={`fa-solid fa-eye${showPass ? "-slash" : ""}`} />
            </button>
          </div>

          <div className="field">
            <i className="fa-solid fa-lock" />
            <input
              type="password"
              placeholder="Confirm new password"
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
            />
          </div>

          <button className="btn primary full" type="submit" disabled={submitting}>
            {submitting ? "Updating..." : "Reset Password"} <i className="fa-solid fa-key" />
          </button>
        </form>
      )}
    </AuthLayout>
  );
}
