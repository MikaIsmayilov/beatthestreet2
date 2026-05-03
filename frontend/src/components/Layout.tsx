import { useEffect, useState } from "react";
import { NavLink, useNavigate } from "react-router-dom";
import { api, Quote } from "../lib/api";

const NAV = [
  { to: "/",            label: "Home" },
  { to: "/predict",     label: "Predict" },
  { to: "/chart",       label: "Chart" },
  { to: "/calendar",    label: "Calendar" },
  { to: "/sector",      label: "Sectors" },
  { to: "/backtesting", label: "Backtest" },
];

function TickerBar() {
  const [quotes, setQuotes] = useState<Quote[]>([]);

  useEffect(() => {
    api.quotes().then((r) => setQuotes(r.quotes)).catch(() => {});
  }, []);

  if (!quotes.length) return null;

  const items = [...quotes, ...quotes];

  return (
    <div className="border-b overflow-hidden" style={{ borderColor: "var(--border)", background: "var(--bg1)" }}>
      <div className="flex ticker-track" style={{ width: "max-content" }}>
        {items.map((q, i) => (
          <div key={i} className="flex items-center gap-2 px-4 py-2 flex-shrink-0">
            <span className="font-mono text-xs font-bold tracking-widest" style={{ color: "var(--txt)" }}>
              {q.ticker}
            </span>
            {q.price != null && (
              <span className="font-mono text-xs" style={{ color: "var(--txt2)" }}>
                ${q.price.toFixed(2)}
              </span>
            )}
            {q.chg_pct != null && (
              <span
                className="font-mono text-xs font-bold px-1.5 py-0.5 rounded"
                style={{
                  background: q.chg_pct >= 0 ? "var(--gdim)" : "var(--rdim)",
                  color: q.chg_pct >= 0 ? "var(--green)" : "var(--red)",
                }}
              >
                {q.chg_pct >= 0 ? "+" : ""}{q.chg_pct.toFixed(2)}%
              </span>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}

export default function Layout({ children }: { children: React.ReactNode }) {
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <div className="min-h-screen flex flex-col" style={{ background: "var(--bg0)" }}>
      {/* Top bar */}
      <header
        className="flex items-center justify-between px-4 md:px-7 py-3.5 border-b flex-shrink-0"
        style={{ background: "var(--bg1)", borderColor: "var(--border)" }}
      >
        <NavLink to="/" className="font-sans text-base font-extrabold tracking-tight" style={{ color: "var(--txt)" }}>
          Beat<span style={{ color: "var(--green)" }}>The</span>Street
        </NavLink>

        {/* Desktop nav */}
        <nav className="hidden md:flex items-center gap-6">
          {NAV.map(({ to, label }) => (
            <NavLink
              key={to}
              to={to}
              end={to === "/"}
              className={({ isActive }) =>
                `font-mono text-xs tracking-widest transition-colors ${isActive ? "" : "hover:text-txt"}`
              }
              style={({ isActive }) => ({
                color: isActive ? "var(--green)" : "var(--txt2)",
              })}
            >
              {label}
            </NavLink>
          ))}
        </nav>

        {/* Desktop CTA */}
        <button
          onClick={() => navigate("/predict")}
          className="hidden md:block font-mono text-xs font-bold px-4 py-1.5 rounded-lg tracking-widest transition-opacity hover:opacity-80"
          style={{ background: "var(--green)", color: "var(--bg0)" }}
        >
          Try a Prediction →
        </button>

        {/* Mobile hamburger */}
        <button
          className="md:hidden p-2 rounded-lg"
          onClick={() => setMenuOpen((o) => !o)}
          aria-label="Toggle menu"
          style={{ color: "var(--txt2)" }}
        >
          {menuOpen ? (
            <svg viewBox="0 0 18 18" fill="none" className="w-5 h-5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
              <path d="M3 3l12 12M15 3L3 15" />
            </svg>
          ) : (
            <svg viewBox="0 0 18 18" fill="none" className="w-5 h-5" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round">
              <path d="M2 4h14M2 9h14M2 14h14" />
            </svg>
          )}
        </button>
      </header>

      {/* Mobile nav drawer */}
      {menuOpen && (
        <div
          className="md:hidden flex flex-col border-b"
          style={{ background: "var(--bg1)", borderColor: "var(--border)" }}
        >
          {NAV.map(({ to, label }) => (
            <NavLink
              key={to}
              to={to}
              end={to === "/"}
              onClick={() => setMenuOpen(false)}
              className={({ isActive }) =>
                `font-mono text-xs tracking-widest px-5 py-3.5 border-b transition-colors ${isActive ? "" : ""}`
              }
              style={({ isActive }) => ({
                color: isActive ? "var(--green)" : "var(--txt2)",
                borderColor: "var(--border)",
              })}
            >
              {label}
            </NavLink>
          ))}
          <div className="px-5 py-4">
            <button
              onClick={() => { navigate("/predict"); setMenuOpen(false); }}
              className="w-full font-mono text-xs font-bold py-2.5 rounded-xl tracking-widest"
              style={{ background: "var(--green)", color: "var(--bg0)" }}
            >
              Try a Prediction →
            </button>
          </div>
        </div>
      )}

      <TickerBar />

      <main className="flex-1 overflow-auto">{children}</main>
    </div>
  );
}
