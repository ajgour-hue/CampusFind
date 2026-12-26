import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import AuthLayout from "../components/AuthLayout";
import OtpInput from "../components/OtpInput";
import { validEmail, validPhone } from "../constants/campus";
import { useToast } from "../context/ToastContext";
import { authApi, getErrorMessage } from "../services/api";

const getPasswordStrength = (v) => {
  let s = 0;
  if (v.length >= 6) s++;
  if (/[A-Z]/.test(v)) s++;
  if (/\d/.test(v)) s++;
  if (/[^A-Za-z0-9]/.test(v)) s++;
  const colors = ["#ef4444", "#ef4444", "#f59e0b", "#10b981", "#059669"];
  return { percent: s * 25, color: colors[s] };
};

export default function Register() {
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [step, setStep] = useState("form"); // "form" | "otp"
  const [form, setForm] = useState({
    name: "",
    rollNumber: "",
    email: "",
    phone: "",
    password: "",
  });
  const [showPass, setShowPass] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // OTP state
  const [otp, setOtp] = useState("");
  const [otpIdentifier, setOtpIdentifier] = useState("");
  const [targetDisplay, setTargetDisplay] = useState("");
  const [expiresAt, setExpiresAt] = useState(0);
  const [resendAt, setResendAt] = useState(0);
  const [now, setNow] = useState(Date.now());
  const [devOtp, setDevOtp] = useState("");
  const [shakeOtp, setShakeOtp] = useState(false);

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

  const strength = getPasswordStrength(form.password);

  const handleRegisterSubmit = async (e) => {
    e.preventDefault();
    if (!validEmail(form.email)) return showToast("Please enter a valid email address", "error");
    if (!validPhone(form.phone)) {
      return showToast("Please enter a valid 10-digit mobile number", "error");
    }
    if (form.password.length < 6) {
      return showToast("Password must be at least 6 characters", "error");
    }

    setSubmitting(true);
    try {
      const res = await authApi.register({
        name: form.name.trim(),
        rollNumber: form.rollNumber.trim(),
        email: form.email.trim().toLowerCase(),
        phone: form.phone.trim(),
        password: form.password,
      });

      const current = Date.now();
      setOtpIdentifier(res.identifier || form.email.trim().toLowerCase());
      setTargetDisplay(res.targetDisplay || form.email.trim());
      setExpiresAt(current + (res.expiresInSeconds || 120) * 1000);
      setResendAt(current + (res.resendAfterSeconds || 30) * 1000);
      setNow(current);
      setOtp("");
      setDevOtp(res.devOtp || "");
      setStep("otp");

      showToast(res.message || "OTP sent! Please verify your account.", "info", 5000);
    } catch (err) {
      showToast(getErrorMessage(err, "Registration failed"), "error");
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
        purpose: "register",
      });
      showToast(res.message || "Account created! Please login.", "success");
      navigate("/login");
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
        purpose: "register",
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

  return (
    <AuthLayout>
      {step === "form" ? (
        <form className="auth-form" onSubmit={handleRegisterSubmit} autoComplete="off">
          <h2>Create Account</h2>
          <p className="sub">You will verify your account with a 6-digit OTP</p>

          <div className="field">
            <i className="fa-solid fa-id-card" />
            <input
              type="text"
              placeholder="Full name"
              value={form.name}
              onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))}
              required
            />
          </div>

          <div className="field">
            <i className="fa-solid fa-graduation-cap" />
            <input
              type="text"
              placeholder="Roll number / Enrollment no."
              value={form.rollNumber}
              onChange={(e) => setForm((p) => ({ ...p, rollNumber: e.target.value }))}
              required
            />
          </div>

          <div className="field">
            <i className="fa-solid fa-envelope" />
            <input
              type="email"
              placeholder="Email"
              value={form.email}
              onChange={(e) => setForm((p) => ({ ...p, email: e.target.value }))}
              required
            />
          </div>

          <div className="field">
            <i className="fa-solid fa-phone" />
            <input
              type="tel"
              placeholder="Mobile number (10 digits)"
              maxLength={10}
              value={form.phone}
              onChange={(e) =>
                setForm((p) => ({ ...p, phone: e.target.value.replace(/\D/g, "") }))
              }
              required
            />
          </div>

          <div className="field">
            <i className="fa-solid fa-lock" />
            <input
              type={showPass ? "text" : "password"}
              placeholder="Password (min 6 characters)"
              value={form.password}
              onChange={(e) => setForm((p) => ({ ...p, password: e.target.value }))}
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

          <div className="strength">
            <span style={{ width: `${strength.percent}%`, background: strength.color }} />
          </div>

          <button className="btn primary full" type="submit" disabled={submitting}>
            {submitting ? "Sending OTP..." : "Send OTP"} <i className="fa-solid fa-paper-plane" />
          </button>

          <p className="switch">
            Already have an account? <Link to="/login">Login</Link>
          </p>
        </form>
      ) : (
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
            <button type="button" className="link-btn" onClick={() => setStep("form")}>
              <i className="fa-solid fa-arrow-left" /> Edit details
            </button>
          </p>
        </form>
      )}
    </AuthLayout>
  );
}
