import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  return (
    <nav className="bg-brand-700 text-white shadow-md">
      <div className="max-w-6xl mx-auto px-4">
        <div className="flex items-center justify-between h-16">
          <span className="font-semibold text-lg">Student Result Portal</span>

          <div className="hidden sm:flex items-center gap-4">
            {user && (
              <span className="text-sm text-brand-100">
                {user.name} ({user.role})
              </span>
            )}
            {user && (
              <button
                onClick={handleLogout}
                className="bg-brand-600 hover:bg-brand-500 px-3 py-1.5 rounded text-sm font-medium transition-colors"
              >
                Logout
              </button>
            )}
          </div>

          <button
            className="sm:hidden"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label="Toggle menu"
          >
            <svg width="24" height="24" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
        </div>

        {menuOpen && (
          <div className="sm:hidden pb-4 flex flex-col gap-2">
            {user && <span className="text-sm text-brand-100">{user.name} ({user.role})</span>}
            {user && (
              <button
                onClick={handleLogout}
                className="bg-brand-600 hover:bg-brand-500 px-3 py-1.5 rounded text-sm font-medium transition-colors w-fit"
              >
                Logout
              </button>
            )}
          </div>
        )}
      </div>
    </nav>
  );
}
