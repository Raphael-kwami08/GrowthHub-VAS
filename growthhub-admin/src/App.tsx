import { useEffect, useState } from "react";
import { Navigate, Route, Routes, useLocation } from "react-router-dom";
import { useAuth } from "./context/AuthContext";
import { Sidebar } from "./components/Sidebar";
import { Login } from "./pages/Login";
import { Dashboard } from "./pages/Dashboard";
import { Users } from "./pages/Users";
import { ContentQueue } from "./pages/ContentQueue";

const TITLES: Record<string, string> = {
  "/": "Dashboard",
  "/users": "Subscribers",
  "/content": "Content",
};

function ProtectedLayout({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setMenuOpen(false);
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  if (!isAuthenticated) return <Navigate to="/login" replace />;

  return (
    <div>
      <div className="topbar">
        <button className="menu-btn" onClick={() => setMenuOpen(true)} aria-label="Open menu">
          <span className="bars">
            <span />
            <span />
            <span />
          </span>
        </button>
        <span className="topbar-title">{TITLES[location.pathname] ?? "GrowthHub"}</span>
        <div className="topbar-spacer" />
        <span className="topbar-icon" title="Account">
          <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
            <circle cx="12" cy="8" r="4" />
            <path d="M4 20c0-4 4-6 8-6s8 2 8 6" />
          </svg>
        </span>
      </div>

      {menuOpen && <Sidebar onClose={() => setMenuOpen(false)} />}

      <main className="main">{children}</main>
    </div>
  );
}

export function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route
        path="/"
        element={
          <ProtectedLayout>
            <Dashboard />
          </ProtectedLayout>
        }
      />
      <Route
        path="/users"
        element={
          <ProtectedLayout>
            <Users />
          </ProtectedLayout>
        }
      />
      <Route
        path="/content"
        element={
          <ProtectedLayout>
            <ContentQueue />
          </ProtectedLayout>
        }
      />
    </Routes>
  );
}
