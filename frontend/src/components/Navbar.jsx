import { useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import { useTheme } from "../context/ThemeContext";

const NAV_ITEMS = [
  { to: "/", label: "Home", end: true },
  { to: "/items", label: "Items" },
  { to: "/report", label: "Report" },
  { to: "/gallery", label: "Campus" },
  { to: "/location", label: "Location" },
  { to: "/contact", label: "Contact" },
];

export default function Navbar() {
  const { user, logout } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = async () => {
    setMenuOpen(false);
    await logout();
    navigate("/login");
  };

  const firstName = user?.name ? user.name.split(" ")[0] : "User";

  return (
    <header className="navbar">
      <NavLink to="/" className="brand small" onClick={() => setMenuOpen(false)}>
        <i className="fa-solid fa-magnifying-glass-location" /> CampusFind
      </NavLink>

      <nav className={`nav-links ${menuOpen ? "open" : ""}`} aria-label="Main navigation">
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.end}
            className={({ isActive }) => (isActive ? "active" : "")}
            onClick={() => setMenuOpen(false)}
          >
            {item.label}
          </NavLink>
        ))}
      </nav>

      <div className="nav-right">
        <button
          type="button"
          className="icon-btn"
          title={isDark ? "Switch to Light Mode" : "Switch to Dark Mode"}
          onClick={toggleTheme}
          aria-label="Toggle theme"
        >
          <i className={`fa-solid fa-${isDark ? "sun" : "moon"}`} />
        </button>

        <div className="user-chip" title={user?.email || ""}>
          <i className="fa-solid fa-circle-user" />
          <span>{firstName}</span>
        </div>

        <button type="button" className="btn small danger" onClick={handleLogout}>
          <i className="fa-solid fa-right-from-bracket" /> Logout
        </button>

        <button
          type="button"
          className="icon-btn menu-btn"
          onClick={() => setMenuOpen((prev) => !prev)}
          aria-label="Toggle menu"
          aria-expanded={menuOpen}
        >
          <i className={`fa-solid fa-${menuOpen ? "xmark" : "bars"}`} />
        </button>
      </div>
    </header>
  );
}
