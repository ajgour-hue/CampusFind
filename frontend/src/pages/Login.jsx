import { useState } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import AuthLayout from "../components/AuthLayout";
import { LoginLoader } from "../components/Loader";
import { useAuth } from "../context/AuthContext";
import { useToast } from "../context/ToastContext";
import { getErrorMessage } from "../services/api";

export default function Login() {
  const { login, loginTransition } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [identifier, setIdentifier] = useState("");
  const [password, setPassword] = useState("");
  const [remember, setRemember] = useState(false);
  const [showPass, setShowPass] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [shake, setShake] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!identifier.trim() || !password) {
      return showToast("Please fill in your email/number and password", "error");
    }

    setSubmitting(true);
    try {
      await login(identifier.trim(), password, remember);
      const dest = location.state?.from?.pathname || "/";
      navigate(dest, { replace: true });
    } catch (err) {
      setShake(false);
      requestAnimationFrame(() => setShake(true));
      setTimeout(() => setShake(false), 550);
      showToast(getErrorMessage(err, "Incorrect email/number or password"), "error");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      {loginTransition && <LoginLoader />}
      <AuthLayout>
        <form
          className={`auth-form ${shake ? "shake" : ""}`}
          onSubmit={handleSubmit}
          autoComplete="off"
        >
          <h2>Login</h2>
          <p className="sub">Sign in to your account</p>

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

          <div className="field">
            <i className="fa-solid fa-lock" />
            <input
              type={showPass ? "text" : "password"}
              placeholder="Password"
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

          <div className="row-between">
            <label className="check">
              <input
                type="checkbox"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
              />{" "}
              Remember me
            </label>
            <Link to="/forgot-password">Forgot password?</Link>
          </div>

          <button className="btn primary full" type="submit" disabled={submitting}>
            {submitting ? "Signing in..." : "Login"} <i className="fa-solid fa-arrow-right" />
          </button>

          <p className="switch">
            Don&apos;t have an account? <Link to="/register">Register</Link>
          </p>
        </form>
      </AuthLayout>
    </>
  );
}
