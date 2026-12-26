export function LoginLoader({ title = "Welcome back!", subtitle = "Loading your dashboard..." }) {
  return (
    <div className="login-loader" role="status" aria-live="polite">
      <div className="loader-card">
        <div className="checkmark">
          <svg viewBox="0 0 52 52">
            <circle className="ck-circle" cx="26" cy="26" r="24" fill="none" />
            <path className="ck-tick" fill="none" d="M14 27l8 8 16-16" />
          </svg>
        </div>
        <h3>{title}</h3>
        <p>{subtitle}</p>
        <div className="loader-bar">
          <span />
        </div>
      </div>
    </div>
  );
}

export default function Loader({ message = "Loading..." }) {
  return (
    <div className="page-loader" role="status" aria-live="polite">
      <div className="spinner" />
      <p>{message}</p>
    </div>
  );
}
