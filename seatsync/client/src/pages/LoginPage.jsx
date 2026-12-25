import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Film, ArrowRight, Users } from "lucide-react";
import { useAuth } from "../context/AuthContext";

export default function LoginPage() {
  const { login, register, demoLogin } = useAuth();
  const navigate = useNavigate();

  const [isRegister, setIsRegister] = useState(false);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setSubmitting(true);
    try {
      if (isRegister) {
        await register(name, email, password);
      } else {
        await login(email, password);
      }
      navigate("/");
    } catch (err) {
      setError(err.response?.data?.message || "Authentication failed.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleDemo = async (demoEmail) => {
    setError("");
    setSubmitting(true);
    try {
      await demoLogin(demoEmail);
      navigate("/");
    } catch (err) {
      setError(err.response?.data?.message || "Demo login failed.");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="flex min-h-[calc(100vh-66px)] items-center justify-center px-4 py-12">
      <div className="w-full max-w-md overflow-hidden rounded-sm border border-cinema-border-strong bg-cinema-surface shadow-[0_24px_60px_rgba(0,0,0,0.65)]">
        {/* Top Cinema Marquee Header */}
        <div className="border-b border-cinema-border bg-cinema-elevated px-6 py-5 text-center sm:px-8">
          <div className="mx-auto mb-3 inline-flex h-11 w-11 items-center justify-center rounded-xs border border-brass/50 bg-velvet">
            <Film className="h-5 w-5 text-paper" />
          </div>
          <p className="font-mono text-[10px] tracking-[0.28em] text-brass uppercase">
            SeatSync · Box Office Admission
          </p>
          <h1 className="mt-1.5 font-serif text-2xl font-bold text-ivory">
            {isRegister ? "Create Patron Pass" : "Sign In to Box Office"}
          </h1>
          <p className="mt-1 text-xs text-ivory-muted">
            Live auditorium seating with atomic seat reservation
          </p>
        </div>

        <div className="p-6 sm:p-8">
          {/* Quick Demo Passes */}
          <div className="mb-6 rounded-xs border border-cinema-border-strong bg-cinema-bg/80 p-4">
            <div className="mb-2.5 flex items-center justify-between">
              <span className="flex items-center gap-1.5 font-mono text-[10px] font-semibold tracking-[0.2em] text-brass uppercase">
                <Users className="h-3.5 w-3.5" />
                Quick Guest Passes
              </span>
              <span className="font-mono text-[10px] text-ivory-faint uppercase">
                2-Tab Live Test
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleDemo("alice@demo.com")}
                className="rounded-xs border border-velvet bg-velvet px-3 py-2 text-xs font-semibold tracking-wider text-ivory uppercase transition hover:bg-velvet-hover disabled:opacity-50"
              >
                Enter as Alice
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleDemo("bob@demo.com")}
                className="rounded-xs border border-brass/60 bg-brass/15 px-3 py-2 text-xs font-semibold tracking-wider text-brass-bright uppercase transition hover:bg-brass hover:text-ink disabled:opacity-50"
              >
                Enter as Bob
              </button>
            </div>

            <p className="mt-2.5 text-[11px] leading-relaxed text-ivory-muted">
              Open in <strong className="text-ivory">two browser tabs</strong>,
              enter as Alice and Bob, and select the same seat to watch instant
              auditorium locking.
            </p>
          </div>

          {error && (
            <div className="mb-4 rounded-xs border border-velvet/60 bg-velvet/15 px-3.5 py-2.5 text-xs text-[#f6b8b3]">
              {error}
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            {isRegister && (
              <div>
                <label className="mb-1.5 block font-mono text-[10px] font-semibold tracking-[0.18em] text-ivory-muted uppercase">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Clara Vance"
                  className="w-full rounded-xs border border-cinema-border-strong bg-cinema-bg px-3.5 py-2.5 text-sm text-ivory placeholder-ivory-faint outline-none transition focus:border-brass"
                />
              </div>
            )}

            <div>
              <label className="mb-1.5 block font-mono text-[10px] font-semibold tracking-[0.18em] text-ivory-muted uppercase">
                Email Address
              </label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="alice@demo.com"
                className="w-full rounded-xs border border-cinema-border-strong bg-cinema-bg px-3.5 py-2.5 text-sm text-ivory placeholder-ivory-faint outline-none transition focus:border-brass"
              />
            </div>

            <div>
              <label className="mb-1.5 block font-mono text-[10px] font-semibold tracking-[0.18em] text-ivory-muted uppercase">
                Password
              </label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xs border border-cinema-border-strong bg-cinema-bg px-3.5 py-2.5 text-sm text-ivory placeholder-ivory-faint outline-none transition focus:border-brass"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-xs bg-ivory px-4 py-2.5 text-xs font-bold tracking-[0.16em] text-ink uppercase transition hover:bg-paper disabled:opacity-50"
            >
              <span>{isRegister ? "Issue Patron Pass" : "Sign In"}</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </form>

          <p className="mt-5 border-t border-cinema-border pt-4 text-center text-xs text-ivory-muted">
            {isRegister ? "Already have a pass?" : "New to SeatSync?"}{" "}
            <button
              type="button"
              onClick={() => {
                setIsRegister((prev) => !prev);
                setError("");
              }}
              className="font-semibold text-brass underline-offset-4 hover:underline"
            >
              {isRegister ? "Sign in here" : "Register account"}
            </button>
          </p>
        </div>
      </div>
    </div>
  );
}
