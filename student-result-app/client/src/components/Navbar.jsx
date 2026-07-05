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
    <nav className="sticky top-0 z-20 bg-white/95 backdrop-blur text-slate-800 shadow-sm border-b-4 border-brand-600">
      <div className="max-w-6xl mx-auto px-4">
        <div className="flex items-center justify-between h-20">
          <div className="flex items-center gap-4">
            <img src="/itm-logo.png" alt="ITM Gwalior" className="h-14 w-auto" />
            <div className="leading-tight">
              <span className="block font-bold text-lg text-brand-600">Student Result Portal</span>
              <span className="block text-xs text-slate-500">Institute of Technology &amp; Management, Gwalior</span>
            </div>
          </div>

          <div className="hidden sm:flex items-center gap-4">
            {user && (
              <span className="text-sm text-slate-600">
                {user.name} <span className="text-slate-400">({user.role})</span>
              </span>
            )}
            {user && (
              <button
                onClick={handleLogout}
                className="bg-brand-600 hover:bg-brand-700 text-white px-4 py-2 rounded-full text-sm font-semibold uppercase tracking-wide transition-all active:scale-[0.97]"
              >
                Logout
              </button>
            )}
          </div>

          <button
            className="sm:hidden text-brand-600"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label="Toggle menu"
          >
            <svg width="24" height="24" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
        </div>

        {menuOpen && (
          <div className="sm:hidden pb-4 flex flex-col gap-2 animate-fade-in-up">
            {user && <span className="text-sm text-slate-600">{user.name} ({user.role})</span>}
            {user && (
              <button
                onClick={handleLogout}
                className="bg-brand-600 hover:bg-brand-700 text-white px-4 py-2 rounded-full text-sm font-semibold uppercase tracking-wide transition-all w-fit"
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
