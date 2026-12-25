import { Link, useLocation, useNavigate } from "react-router-dom";
import { Film, Ticket, LogOut, User } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function Navbar() {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate("/login");
  };

  const navLinkClass = (path) =>
    location.pathname === path
      ? "border-b-2 border-velvet text-ivory"
      : "border-b-2 border-transparent text-ivory-muted hover:text-ivory";

  return (
    <header className="sticky top-0 z-30 border-b border-cinema-border bg-cinema-bg/95 backdrop-blur-xs">
      {/* Subtle brass marquee top hairline */}
      <div className="h-[2px] w-full bg-gradient-to-r from-transparent via-brass/60 to-transparent" />

      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
        <Link to="/" className="group flex items-center gap-3">
          <div className="relative flex h-9 w-9 items-center justify-center rounded-xs border border-brass/50 bg-velvet text-ivory shadow-inner transition group-hover:border-brass">
            <Film className="h-4 w-4 text-paper" />
          </div>
          <div className="leading-none">
            <span className="block font-serif text-xl font-bold tracking-tight text-ivory">
              SeatSync
            </span>
            <span className="mt-0.5 block font-mono text-[9px] tracking-[0.28em] text-brass uppercase">
              Box Office
            </span>
          </div>
        </Link>

        {user && (
          <nav className="flex items-center gap-4 sm:gap-6">
            <Link
              to="/"
              className={`flex items-center gap-1.5 py-1.5 text-xs font-semibold tracking-[0.14em] uppercase transition ${navLinkClass("/")}`}
            >
              <span>Now Showing</span>
            </Link>

            <Link
              to="/bookings"
              className={`flex items-center gap-1.5 py-1.5 text-xs font-semibold tracking-[0.14em] uppercase transition ${navLinkClass("/bookings")}`}
            >
              <Ticket className="h-3.5 w-3.5" />
              <span>My Tickets</span>
            </Link>

            <div className="hidden h-4 w-[1px] bg-cinema-border md:block" />

            <div className="hidden items-center gap-2 text-xs text-ivory-muted md:flex">
              <User className="h-3.5 w-3.5 text-brass" />
              <span className="font-medium text-ivory">{user.name}</span>
            </div>

            <button
              onClick={handleLogout}
              className="flex items-center gap-1.5 rounded-xs border border-cinema-border-strong bg-cinema-surface px-3 py-1.5 text-xs font-medium text-ivory-muted transition hover:border-velvet hover:text-ivory"
              title="Sign out"
            >
              <LogOut className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </nav>
        )}
      </div>
    </header>
  );
}
