import { NavLink } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

const ITEMS = [
  { to: "/", end: true, label: "Dashboard" },
  { to: "/users", end: false, label: "Subscribers" },
  { to: "/content", end: false, label: "Content" },
];

export function Sidebar({ onClose }: { onClose: () => void }) {
  const { logout } = useAuth();

  return (
    <>
      <div className="sidebar-overlay" onClick={onClose} />
      <aside className="sidebar">
        <div className="sidebar-header">
          <div className="logo-mark">
            <span className="logo-bars">
              <span />
              <span />
              <span />
              <span />
            </span>
          </div>
          <button className="sidebar-close" onClick={onClose} aria-label="Close menu">
            ✕
          </button>
        </div>

        <nav className="nav">
          {ITEMS.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              onClick={onClose}
              className={({ isActive }) => `nav-link${isActive ? " active" : ""}`}
            >
              <span className="nav-icon" />
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="sidebar-footer">
          <button className="signout-btn" onClick={logout}>
            Sign out
          </button>
        </div>
      </aside>
    </>
  );
}
