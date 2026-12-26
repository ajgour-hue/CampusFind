import { useEffect, useState } from "react";
import { COLLEGE, LOGIN_SLIDES } from "../constants/campus";

export default function AuthLayout({ children }) {
  const [slideIndex, setSlideIndex] = useState(0);

  useEffect(() => {
    const id = setInterval(() => {
      setSlideIndex((prev) => (prev + 1) % LOGIN_SLIDES.length);
    }, 4000);
    return () => clearInterval(id);
  }, []);

  return (
    <section className="auth-page">
      <div className="auth-card">
        <div className="auth-left">
          <div className="slides">
            {LOGIN_SLIDES.map((src, i) => (
              <img
                key={src}
                src={src}
                alt={`${COLLEGE.name} campus ${i + 1}`}
                className={i === slideIndex ? "active" : ""}
                onError={(e) => {
                  e.currentTarget.onerror = null;
                  e.currentTarget.src = `https://picsum.photos/seed/jnct${i}/900/1000`;
                }}
              />
            ))}
          </div>

          <div className="auth-left-content">
            <div className="brand">
              <i className="fa-solid fa-magnifying-glass-location" /> CampusFind
            </div>
            <span className="college-badge">
              <i className="fa-solid fa-location-dot" /> {COLLEGE.name}
            </span>
            <h1>
              Lost something?
              <br />
              We&apos;ll help you find it.
            </h1>
            <p>
              A smart Lost &amp; Found portal for your college campus. Report an item, add a
              photo, share the location and call the owner directly.
            </p>
            <ul className="auth-points">
              <li>
                <i className="fa-solid fa-circle-check" /> OTP secured login
              </li>
              <li>
                <i className="fa-solid fa-circle-check" /> Location &amp; map support
              </li>
              <li>
                <i className="fa-solid fa-circle-check" /> One tap call &amp; WhatsApp
              </li>
            </ul>
            <div className="dots">
              {LOGIN_SLIDES.map((_, i) => (
                <span
                  key={i}
                  className={i === slideIndex ? "active" : ""}
                  onClick={() => setSlideIndex(i)}
                  role="button"
                  tabIndex={0}
                  aria-label={`Slide ${i + 1}`}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") setSlideIndex(i);
                  }}
                />
              ))}
            </div>
          </div>
        </div>

        <div className="auth-right">{children}</div>
      </div>
    </section>
  );
}
