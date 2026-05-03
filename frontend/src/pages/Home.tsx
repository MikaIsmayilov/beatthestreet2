import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api, CalendarCompany } from "../lib/api";

const STATS = [
  { num: "60.9%", label: "Model Accuracy", sub: "Held-out 2022–2024" },
  { num: "104K",  label: "Training Samples", sub: "WRDS Compustat + I/B/E/S" },
  { num: "20yr",  label: "Historical Data", sub: "2005 – 2024" },
  { num: "Free",  label: "Always", sub: "Non-profit · Open research" },
];

const FEATURES = [
  {
    title: "Earnings Predictor",
    desc: "Enter any ticker and get live beat / meet / miss probabilities with full SHAP feature breakdown.",
    icon: (
      <svg viewBox="0 0 18 18" fill="none" className="w-5 h-5">
        <path d="M3 13l4-4 3 3 5-6" stroke="var(--green)" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
    ),
    route: "/predict",
  },
  {
    title: "Price Chart",
    desc: "Full TradingView Advanced Chart — all drawing tools, 20+ indicators, every interval, and symbol search built in.",
    icon: (
      <svg viewBox="0 0 18 18" fill="none" className="w-5 h-5">
        <rect x="2" y="10" width="3" height="6" rx="1" fill="var(--green)"/>
        <rect x="7" y="6" width="3" height="10" rx="1" fill="var(--green)"/>
        <rect x="12" y="2" width="3" height="14" rx="1" fill="var(--green)" opacity="0.5"/>
      </svg>
    ),
    route: "/chart",
  },
  {
    title: "Earnings Calendar",
    desc: "Upcoming reports for major S&P 500 companies with pre-computed beat / miss / meet predictions.",
    icon: (
      <svg viewBox="0 0 18 18" fill="none" className="w-5 h-5">
        <circle cx="9" cy="9" r="7" stroke="var(--green)" strokeWidth="1.5"/>
        <path d="M9 5v4l2.5 2.5" stroke="var(--green)" strokeWidth="1.5" strokeLinecap="round"/>
      </svg>
    ),
    route: "/calendar",
  },
  {
    title: "Backtesting",
    desc: "Confusion matrix, precision / recall, and per-quarter accuracy on the 2022–2024 holdout set.",
    icon: (
      <svg viewBox="0 0 18 18" fill="none" className="w-5 h-5">
        <path d="M2 4h14M2 9h10M2 14h7" stroke="var(--green)" strokeWidth="1.5" strokeLinecap="round"/>
      </svg>
    ),
    route: "/backtesting",
  },
  {
    title: "Sector Overview",
    desc: "Aggregate beat / miss / meet distributions and top consistent beaters by company.",
    icon: (
      <svg viewBox="0 0 18 18" fill="none" className="w-5 h-5">
        <circle cx="5" cy="9" r="3" stroke="var(--green)" strokeWidth="1.5"/>
        <circle cx="13" cy="9" r="3" stroke="var(--green)" strokeWidth="1.5"/>
        <path d="M8 9h2" stroke="var(--green)" strokeWidth="1.5" strokeLinecap="round"/>
      </svg>
    ),
    route: "/sector",
  },
  {
    title: "SHAP Explainability",
    desc: "Every prediction shows which features drove the model's decision — the reasoning, not just a number.",
    icon: (
      <svg viewBox="0 0 18 18" fill="none" className="w-5 h-5">
        <path d="M9 2l1.8 5.4H17l-4.9 3.6 1.8 5.4L9 13l-4.9 3.4 1.8-5.4L2 7.4h6.2z" stroke="var(--green)" strokeWidth="1.5" strokeLinejoin="round"/>
      </svg>
    ),
    route: "/predict",
  },
];

const BADGE_STYLE: Record<string, { bg: string; color: string; border: string }> = {
  beat: { bg: "var(--gdim)", color: "var(--green)", border: "rgba(0,227,150,0.2)" },
  meet: { bg: "var(--adim)", color: "var(--amber)", border: "rgba(245,166,35,0.2)" },
  miss: { bg: "var(--rdim)", color: "var(--red)",   border: "rgba(255,77,106,0.2)" },
};

export default function Home() {
  const navigate = useNavigate();
  const [calPreview, setCalPreview] = useState<CalendarCompany[]>([]);

  useEffect(() => {
    api.calendar().then((r) => {
      const all = r.weeks.flatMap((w) => w.companies);
      setCalPreview(all.slice(0, 4));
    }).catch(() => {});
  }, []);

  return (
    <div className="fade-in">
      {/* Hero */}
      <section
        className="grid grid-cols-1 md:grid-cols-2 gap-8 md:gap-10 items-center px-4 md:px-7 py-10 md:py-14 border-b"
        style={{ borderColor: "var(--border)" }}
      >
        {/* Left */}
        <div>
          <div
            className="inline-flex items-center gap-2 rounded-full px-3 py-1 font-mono text-xs tracking-widest uppercase mb-5"
            style={{
              background: "var(--gdim)",
              border: "0.5px solid rgba(0,227,150,0.2)",
              color: "var(--green)",
            }}
          >
            <span className="pulse-dot w-1.5 h-1.5 rounded-full" style={{ background: "var(--green)" }} />
            Free · No account required
          </div>

          <h1
            className="text-3xl md:text-5xl font-extrabold leading-tight tracking-tight mb-4"
            style={{ color: "var(--txt)" }}
          >
            Predict earnings.<br />
            <span style={{ color: "var(--green)" }}>Beat the street.</span>
          </h1>

          <p className="text-sm leading-relaxed mb-7" style={{ color: "var(--txt2)" }}>
            ML-powered beat / meet / miss probabilities for upcoming earnings reports.
            Built on 20 years of WRDS data, powered by LightGBM and SHAP explainability.
          </p>

          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-3 mb-6">
            <button
              onClick={() => navigate("/predict")}
              className="font-mono text-xs font-bold px-5 py-2.5 rounded-xl tracking-widest transition-opacity hover:opacity-80 w-full sm:w-auto text-center"
              style={{ background: "var(--green)", color: "var(--bg0)" }}
            >
              Try a prediction →
            </button>
            <button
              onClick={() => navigate("/backtesting")}
              className="font-mono text-xs px-5 py-2.5 rounded-xl transition-colors w-full sm:w-auto text-center"
              style={{
                background: "transparent",
                color: "var(--txt2)",
                border: "1px solid var(--border2)",
              }}
            >
              See the methodology
            </button>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <span className="font-mono text-xs tracking-widest" style={{ color: "var(--txt3)" }}>
              Built with
            </span>
            {["React", "FastAPI", "LightGBM", "SHAP", "WRDS", "yfinance", "FRED"].map((b) => (
              <span
                key={b}
                className="font-mono text-xs px-2 py-0.5 rounded"
                style={{ border: "0.5px solid var(--border2)", color: "var(--txt3)" }}
              >
                {b}
              </span>
            ))}
          </div>
        </div>

        {/* Right — demo card */}
        <div
          className="rounded-2xl p-5"
          style={{ background: "var(--bg2)", border: "1px solid var(--border2)" }}
        >
          <div className="flex justify-between items-start mb-4">
            <div>
              <div className="font-mono text-2xl font-bold tracking-widest" style={{ color: "var(--txt)" }}>NVDA</div>
              <div className="font-mono text-xs mt-0.5" style={{ color: "var(--txt3)" }}>NVIDIA Corp · Reports May 28</div>
            </div>
            <span
              className="font-mono text-xs font-bold px-2.5 py-1 rounded"
              style={{ background: "var(--gdim)", color: "var(--green)", border: "0.5px solid rgba(0,227,150,0.25)" }}
            >
              BEAT
            </span>
          </div>

          <div className="mb-4">
            <div className="font-mono text-xs uppercase tracking-widest mb-1.5" style={{ color: "var(--txt3)" }}>
              Beat probability
            </div>
            <div className="text-4xl font-extrabold tracking-tight" style={{ color: "var(--green)" }}>72.1%</div>
            <div className="h-1 rounded mt-2 overflow-hidden" style={{ background: "var(--bg4)" }}>
              <div className="h-full rounded" style={{ width: "72.1%", background: "var(--green)" }} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2 mb-4">
            {[
              { lbl: "Miss",         val: "16.4%", color: "var(--red)" },
              { lbl: "Meet",         val: "11.5%", color: "var(--txt)" },
              { lbl: "Consensus EPS",val: "$5.59",  color: "var(--txt)" },
              { lbl: "# Analysts",   val: "47",     color: "var(--txt)" },
            ].map(({ lbl, val, color }) => (
              <div key={lbl} className="rounded-lg p-2.5" style={{ background: "var(--bg3)" }}>
                <div className="font-mono text-xs uppercase tracking-widest mb-1" style={{ color: "var(--txt3)" }}>{lbl}</div>
                <div className="font-mono text-sm font-bold" style={{ color }}>{val}</div>
              </div>
            ))}
          </div>

          {/* Mini SHAP */}
          <div>
            <div className="font-mono text-xs uppercase tracking-widest mb-2" style={{ color: "var(--txt3)" }}>
              Top SHAP features
            </div>
            {[
              { feat: "ret_6m", pct: 88, val: "+0.43", pos: true },
              { feat: "meanest", pct: 74, val: "+0.36", pos: true },
              { feat: "vix_level", pct: 22, val: "−0.11", pos: false },
            ].map(({ feat, pct, val, pos }) => (
              <div key={feat} className="flex items-center gap-2 mb-1.5">
                <span className="font-mono text-xs w-24 flex-shrink-0" style={{ color: "var(--txt2)" }}>{feat}</span>
                <div className="flex-1 h-1 rounded overflow-hidden" style={{ background: "var(--bg3)" }}>
                  <div
                    className="h-full rounded"
                    style={{ width: `${pct}%`, background: pos ? "var(--green)" : "var(--red)" }}
                  />
                </div>
                <span className="font-mono text-xs w-8 text-right" style={{ color: pos ? "var(--green)" : "var(--red)" }}>
                  {val}
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Stats row */}
      <section className="grid grid-cols-2 md:grid-cols-4 border-b" style={{ borderColor: "var(--border)" }}>
        {STATS.map(({ num, label, sub }, i) => (
          <div
            key={label}
            className="px-4 md:px-7 py-6"
            style={{
              borderRight: (i === 1 || i === 3) ? "none" : "1px solid var(--border)",
              borderBottom: i < 2 ? "1px solid var(--border)" : "none",
            }}
          >
            <div className="font-mono text-3xl font-bold leading-tight" style={{ color: "var(--green)" }}>{num}</div>
            <div className="font-mono text-xs uppercase tracking-widest mt-1.5" style={{ color: "var(--txt3)" }}>{label}</div>
            <div className="text-xs mt-1" style={{ color: "var(--txt2)" }}>{sub}</div>
          </div>
        ))}
      </section>

      {/* Feature cards */}
      <section className="px-4 md:px-7 py-10 border-b" style={{ borderColor: "var(--border)" }}>
        <div className="font-mono text-xs uppercase tracking-widest mb-2.5" style={{ color: "var(--green)" }}>
          What's inside
        </div>
        <h2 className="text-2xl font-extrabold mb-1.5 tracking-tight" style={{ color: "var(--txt)" }}>
          Everything you need to research earnings
        </h2>
        <p className="text-sm mb-7" style={{ color: "var(--txt2)" }}>
          Six tools built for researchers and retail investors.
        </p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {FEATURES.map(({ title, desc, icon, route }) => (
            <div
              key={title}
              onClick={() => navigate(route)}
              className="rounded-xl p-5 cursor-pointer transition-all"
              style={{
                background: "var(--bg2)",
                border: "1px solid var(--border)",
              }}
              onMouseEnter={(e) => (e.currentTarget.style.borderColor = "var(--border2)")}
              onMouseLeave={(e) => (e.currentTarget.style.borderColor = "var(--border)")}
            >
              <div
                className="w-9 h-9 rounded-lg flex items-center justify-center mb-3"
                style={{ background: "var(--gdim)" }}
              >
                {icon}
              </div>
              <div className="text-sm font-bold mb-1.5 tracking-tight" style={{ color: "var(--txt)" }}>{title}</div>
              <div className="text-xs leading-relaxed" style={{ color: "var(--txt2)" }}>{desc}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Calendar preview */}
      <section className="px-4 md:px-7 py-8 border-b" style={{ borderColor: "var(--border)" }}>
        <div className="flex justify-between items-end mb-4">
          <h2 className="text-lg font-bold tracking-tight" style={{ color: "var(--txt)" }}>This week's earnings</h2>
          <button
            onClick={() => navigate("/calendar")}
            className="font-mono text-xs tracking-widest hover:opacity-80"
            style={{ color: "var(--green)" }}
          >
            View full calendar →
          </button>
        </div>
        {calPreview.length === 0 ? (
          <div className="font-mono text-xs py-6 text-center" style={{ color: "var(--txt3)" }}>
            Loading upcoming earnings…
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse" style={{ minWidth: 480 }}>
              <thead>
                <tr>
                  {["Ticker", "Company", "Date", "EPS Est.", "Prediction", "Conf."].map((h) => (
                    <th
                      key={h}
                      className="font-mono text-xs uppercase tracking-widest text-left px-2.5 py-2 border-b"
                      style={{ color: "var(--txt3)", borderColor: "var(--border)" }}
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {calPreview.map((row) => {
                  const label = row.prediction?.label ?? "meet";
                  const conf = row.prediction ? Math.round(row.prediction.confidence * 100) : null;
                  const bs = BADGE_STYLE[label];
                  const confColor = label === "beat" ? "var(--green)" : label === "miss" ? "var(--red)" : "var(--amber)";
                  return (
                    <tr
                      key={row.ticker}
                      className="border-b transition-colors cursor-pointer"
                      style={{ borderColor: "var(--border)" }}
                      onClick={() => navigate("/calendar")}
                      onMouseEnter={(e) => (e.currentTarget.style.background = "var(--bg2)")}
                      onMouseLeave={(e) => (e.currentTarget.style.background = "transparent")}
                    >
                      <td className="px-2.5 py-2.5 font-mono text-sm font-bold tracking-widest" style={{ color: "var(--txt)" }}>{row.ticker}</td>
                      <td className="px-2.5 py-2.5 text-sm" style={{ color: "var(--txt2)" }}>{row.name}</td>
                      <td className="px-2.5 py-2.5 font-mono text-xs whitespace-nowrap" style={{ color: "var(--txt2)" }}>{row.earnings_date}</td>
                      <td className="px-2.5 py-2.5 font-mono text-xs" style={{ color: "var(--txt2)" }}>{row.eps_estimate != null ? `$${row.eps_estimate}` : "N/A"}</td>
                      <td className="px-2.5 py-2.5">
                        <span className="font-mono text-xs font-bold px-2 py-0.5 rounded" style={{ background: bs.bg, color: bs.color, border: `0.5px solid ${bs.border}` }}>
                          {label.toUpperCase()}
                        </span>
                      </td>
                      <td className="px-2.5 py-2.5 font-mono text-sm font-bold" style={{ color: confColor }}>{conf != null ? `${conf}%` : "—"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* CTA */}
      <section className="px-4 md:px-7 py-14 text-center" style={{ background: "var(--bg1)" }}>
        <h2 className="text-3xl font-extrabold tracking-tight mb-2.5" style={{ color: "var(--txt)" }}>
          Ready to <span style={{ color: "var(--green)" }}>beat the street?</span>
        </h2>
        <p className="text-sm mb-6 leading-relaxed mx-auto" style={{ color: "var(--txt2)", maxWidth: 480 }}>
          Free forever. No login. No paywalls. Just data-driven earnings research.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center items-center">
          <button
            onClick={() => navigate("/predict")}
            className="font-mono text-xs font-bold px-5 py-2.5 rounded-xl tracking-widest hover:opacity-80 transition-opacity w-full sm:w-auto"
            style={{ background: "var(--green)", color: "var(--bg0)" }}
          >
            Start predicting →
          </button>
          <button
            onClick={() => navigate("/backtesting")}
            className="font-mono text-xs px-5 py-2.5 rounded-xl transition-colors w-full sm:w-auto"
            style={{ background: "transparent", color: "var(--txt2)", border: "1px solid var(--border2)" }}
          >
            Read the methodology
          </button>
        </div>
      </section>

      {/* Disclaimer */}
      <div
        className="px-4 md:px-7 py-3.5 text-center font-mono text-xs leading-relaxed border-t"
        style={{ color: "var(--txt3)", borderColor: "var(--border)", background: "var(--bg0)" }}
      >
        <strong style={{ color: "var(--txt2)" }}>Disclaimer:</strong> BeatTheStreet is an academic research project and is provided for informational and educational purposes only.
        Nothing on this platform constitutes financial advice, investment recommendations, or an offer to buy or sell any security.
        Predictions are probabilistic model outputs trained on historical data (2005–2019) and are subject to significant uncertainty — past model accuracy does not guarantee future results.
        The model does not account for all market conditions, company-specific events, or macroeconomic developments that may affect actual earnings outcomes.
        Always conduct your own due diligence and consult a qualified financial professional before making any investment decisions.
      </div>
    </div>
  );
}
