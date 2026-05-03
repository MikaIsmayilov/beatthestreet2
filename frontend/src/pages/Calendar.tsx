import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { api, CalendarResult, CalendarCompany } from "../lib/api";
import { OutcomeBadge } from "../components/Badge";

function CompanyCard({ co }: { co: CalendarCompany }) {
  const navigate = useNavigate();
  const pred = co.prediction;
  const confColor = pred
    ? pred.label === "beat" ? "var(--green)" : pred.label === "miss" ? "var(--red)" : "var(--amber)"
    : "var(--txt3)";

  return (
    <div
      className="rounded-xl p-4 cursor-pointer transition-all"
      style={{ background: "var(--bg2)", border: "1px solid var(--border)" }}
      onClick={() => navigate(`/predict?q=${co.ticker}`)}
      onMouseEnter={(e) => (e.currentTarget.style.borderColor = "var(--border2)")}
      onMouseLeave={(e) => (e.currentTarget.style.borderColor = "var(--border)")}
    >
      <div className="flex justify-between items-start mb-2">
        <div>
          <div className="font-mono text-base font-bold tracking-widest" style={{ color: "var(--txt)" }}>{co.ticker}</div>
          <div className="text-xs mt-0.5" style={{ color: "var(--txt2)" }}>{co.name}</div>
        </div>
        {pred && <OutcomeBadge label={pred.label} size="sm" />}
      </div>

      <div className="grid grid-cols-2 gap-2 mt-3">
        <div className="rounded-lg px-2.5 py-1.5" style={{ background: "var(--bg3)" }}>
          <div className="font-mono text-xs uppercase tracking-widest mb-0.5" style={{ color: "var(--txt3)" }}>Date</div>
          <div className="font-mono text-xs font-bold" style={{ color: "var(--txt)" }}>
            {new Date(co.earnings_date).toLocaleDateString("en-US", { month: "short", day: "numeric" })}
          </div>
        </div>
        <div className="rounded-lg px-2.5 py-1.5" style={{ background: "var(--bg3)" }}>
          <div className="font-mono text-xs uppercase tracking-widest mb-0.5" style={{ color: "var(--txt3)" }}>EPS Est.</div>
          <div className="font-mono text-xs font-bold" style={{ color: "var(--txt)" }}>
            {co.eps_estimate != null ? `$${co.eps_estimate.toFixed(2)}` : "N/A"}
          </div>
        </div>
        {co.price != null && (
          <div className="rounded-lg px-2.5 py-1.5" style={{ background: "var(--bg3)" }}>
            <div className="font-mono text-xs uppercase tracking-widest mb-0.5" style={{ color: "var(--txt3)" }}>Price</div>
            <div className="font-mono text-xs font-bold" style={{ color: "var(--txt)" }}>${co.price.toFixed(2)}</div>
          </div>
        )}
        {pred && (
          <div className="rounded-lg px-2.5 py-1.5" style={{ background: "var(--bg3)" }}>
            <div className="font-mono text-xs uppercase tracking-widest mb-0.5" style={{ color: "var(--txt3)" }}>Confidence</div>
            <div className="font-mono text-xs font-bold" style={{ color: confColor }}>
              {(pred.confidence * 100).toFixed(0)}%
            </div>
          </div>
        )}
      </div>

      {pred && (
        <div className="mt-3">
          <div className="flex h-1 rounded overflow-hidden">
            {Object.entries(pred.probabilities).map(([lbl, p]) => {
              const color = lbl === "beat" ? "var(--green)" : lbl === "miss" ? "var(--red)" : "var(--amber)";
              return <div key={lbl} style={{ width: `${p * 100}%`, background: color }} />;
            })}
          </div>
        </div>
      )}
    </div>
  );
}

export default function Calendar() {
  const [data, setData]     = useState<CalendarResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]   = useState<string | null>(null);

  useEffect(() => {
    api.calendar()
      .then(setData)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="px-4 md:px-7 py-10 fade-in">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-start gap-3 mb-8">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight mb-1" style={{ color: "var(--txt)" }}>Earnings Calendar</h1>
          <p className="text-sm" style={{ color: "var(--txt2)" }}>
            Upcoming earnings from major S&P 500 companies with live model predictions.
          </p>
        </div>
        {data && (
          <div
            className="font-mono text-xs px-3 py-1.5 rounded-lg"
            style={{ background: "var(--gdim)", color: "var(--green)", border: "0.5px solid rgba(0,227,150,0.2)" }}
          >
            {data.total} companies · next 30 days
          </div>
        )}
      </div>

      {loading && (
        <div className="flex flex-col items-center py-20 gap-3">
          <div className="w-8 h-8 rounded-full border-2 animate-spin" style={{ borderColor: "var(--border2)", borderTopColor: "var(--green)" }} />
          <span className="font-mono text-xs" style={{ color: "var(--txt3)" }}>
            Fetching earnings dates and running predictions…
          </span>
        </div>
      )}

      {error && (
        <div className="rounded-xl px-5 py-3 font-mono text-sm" style={{ background: "var(--rdim)", color: "var(--red)", border: "1px solid rgba(255,77,106,0.3)" }}>
          {error}
        </div>
      )}

      {data && data.weeks.length === 0 && !loading && (
        <div className="text-center py-20 font-mono text-sm" style={{ color: "var(--txt3)" }}>
          No earnings in the next 30 days for the watchlist.
        </div>
      )}

      {data && data.weeks.map((week) => (
        <div key={week.label} className="mb-10">
          <div className="flex items-center gap-3 mb-4">
            <h2 className="font-mono text-sm font-bold tracking-widest uppercase" style={{ color: "var(--txt2)" }}>
              {week.label}
            </h2>
            <div className="flex-1 h-px" style={{ background: "var(--border)" }} />
            <span className="font-mono text-xs" style={{ color: "var(--txt3)" }}>
              {week.companies.length} companies
            </span>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-3">
            {week.companies.map((co) => (
              <CompanyCard key={co.ticker} co={co} />
            ))}
          </div>
        </div>
      ))}

      <p className="mt-6 text-xs font-mono text-center" style={{ color: "var(--txt3)" }}>
        Predictions updated hourly · Click any card to run a full analysis · For informational and educational purposes only — not financial advice
      </p>
    </div>
  );
}
