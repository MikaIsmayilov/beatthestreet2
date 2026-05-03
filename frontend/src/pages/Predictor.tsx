import { useState, useRef } from "react";
import { api, PredictionResult } from "../lib/api";
import { OutcomeBadge, SentimentBadge } from "../components/Badge";

function fmt_cap(cap: number | null): string {
  if (cap == null) return "N/A";
  if (cap >= 1e12) return `$${(cap / 1e12).toFixed(1)}T`;
  if (cap >= 1e9)  return `$${(cap / 1e9).toFixed(1)}B`;
  return `$${(cap / 1e6).toFixed(0)}M`;
}

function ProbBar({ label, value, max }: { label: string; value: number; max: number }) {
  const color = label === "beat" ? "var(--green)" : label === "miss" ? "var(--red)" : "var(--amber)";
  return (
    <div className="flex-1">
      <div className="font-mono text-xs uppercase tracking-widest mb-1.5" style={{ color: "var(--txt3)" }}>{label}</div>
      <div className="font-mono text-xl font-bold mb-2" style={{ color }}>{(value * 100).toFixed(1)}%</div>
      <div className="h-1.5 rounded overflow-hidden" style={{ background: "var(--bg4)" }}>
        <div className="h-full rounded transition-all duration-700" style={{ width: `${(value / max) * 100}%`, background: color }} />
      </div>
    </div>
  );
}

function ShapRow({ item, maxAbs }: { item: PredictionResult["shap"][0]; maxAbs: number }) {
  const val = item.shap_value ?? 0;
  const isPos = val >= 0;
  const pct = maxAbs > 0 ? Math.abs(val) / maxAbs * 100 : 0;
  const color = isPos ? "var(--green)" : "var(--red)";
  const displayVal = item.value != null ? item.value.toPrecision(3) : "imputed";

  return (
    <div className="flex items-center gap-2 py-1.5 border-b" style={{ borderColor: "var(--border)" }}>
      <div className="w-28 sm:w-48 flex-shrink-0">
        <div className="text-xs font-medium" style={{ color: "var(--txt)" }}>{item.label}</div>
        <div className="font-mono text-xs mt-0.5" style={{ color: "var(--txt3)" }}>{displayVal}</div>
      </div>
      <div className="flex-1 flex items-center gap-1 h-3">
        {isPos ? (
          <>
            <div className="flex-1" />
            <div className="h-2 rounded-r" style={{ width: `${pct / 2}%`, background: color, minWidth: 1 }} />
          </>
        ) : (
          <>
            <div className="h-2 rounded-l" style={{ width: `${pct / 2}%`, background: color, minWidth: 1, marginLeft: "auto" }} />
            <div className="flex-1" />
          </>
        )}
      </div>
      <div className="w-12 text-right font-mono text-xs font-bold" style={{ color }}>
        {val >= 0 ? "+" : ""}{val.toFixed(3)}
      </div>
    </div>
  );
}

export default function Predictor() {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<PredictionResult | null>(null);
  const [tab, setTab] = useState<"shap" | "news" | "features">("shap");
  const resultRef = useRef<HTMLDivElement>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!query.trim()) return;
    setLoading(true);
    setError(null);
    try {
      const data = await api.predict(query.trim());
      setResult(data);
      setTimeout(() => resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 100);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  const pred = result?.prediction;
  const probEntries = pred ? Object.entries(pred.probabilities) : [];
  const maxProb = pred ? Math.max(...Object.values(pred.probabilities)) : 1;

  const OUTCOME_COLOR: Record<string, string> = {
    beat: "var(--green)", meet: "var(--amber)", miss: "var(--red)",
  };
  const predColor = pred ? OUTCOME_COLOR[pred.label] : "var(--txt)";

  return (
    <div className="max-w-4xl mx-auto px-4 md:px-7 py-10 fade-in">
      <h1 className="text-3xl font-extrabold tracking-tight mb-1" style={{ color: "var(--txt)" }}>
        Earnings Predictor
      </h1>
      <p className="text-sm mb-8" style={{ color: "var(--txt2)" }}>
        Enter any ticker or company name to get live beat / meet / miss probabilities.
      </p>

      <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-3 mb-8">
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder="e.g. AAPL, MSFT, NVDA, Apple, NVIDIA…"
          className="flex-1 font-mono text-sm px-4 py-3 rounded-xl outline-none"
          style={{
            background: "var(--bg2)",
            border: "1px solid var(--border2)",
            color: "var(--txt)",
          }}
          onFocus={(e) => (e.target.style.borderColor = "var(--green)")}
          onBlur={(e) => (e.target.style.borderColor = "var(--border2)")}
        />
        <button
          type="submit"
          disabled={loading}
          className="font-mono text-xs font-bold px-6 py-3 rounded-xl tracking-widest disabled:opacity-50"
          style={{ background: "var(--green)", color: "var(--bg0)" }}
        >
          {loading ? "Running…" : "Predict →"}
        </button>
      </form>

      {error && (
        <div className="rounded-xl px-5 py-3 mb-6 text-sm font-mono" style={{ background: "var(--rdim)", color: "var(--red)", border: "1px solid rgba(255,77,106,0.3)" }}>
          {error}
        </div>
      )}

      {loading && (
        <div className="flex flex-col items-center py-16 gap-3">
          <div className="w-8 h-8 rounded-full border-2 animate-spin" style={{ borderColor: "var(--border2)", borderTopColor: "var(--green)" }} />
          <span className="font-mono text-xs" style={{ color: "var(--txt3)" }}>Fetching live data…</span>
        </div>
      )}

      {result && !loading && (
        <div ref={resultRef} className="fade-in space-y-5">
          {/* Company header */}
          <div className="rounded-2xl p-5" style={{ background: "var(--bg2)", border: "1px solid var(--border)" }}>
            <div className="flex justify-between items-start mb-4">
              <div>
                <div className="font-mono text-2xl font-bold tracking-widest" style={{ color: "var(--txt)" }}>
                  {result.ticker}
                </div>
                <div className="text-sm mt-0.5" style={{ color: "var(--txt2)" }}>{result.company.name}</div>
              </div>
              {pred && <OutcomeBadge label={pred.label} size="md" />}
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {[
                { lbl: "Price",         val: result.company.current_price != null ? `$${result.company.current_price.toFixed(2)}` : "N/A" },
                { lbl: "Sector",        val: result.company.sector },
                { lbl: "Market Cap",    val: fmt_cap(result.company.market_cap) },
                { lbl: "Next Earnings", val: result.company.next_earnings ? new Date(result.company.next_earnings).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) : "N/A" },
              ].map(({ lbl, val }) => (
                <div key={lbl} className="rounded-lg p-3" style={{ background: "var(--bg3)" }}>
                  <div className="font-mono text-xs uppercase tracking-widest mb-1" style={{ color: "var(--txt3)" }}>{lbl}</div>
                  <div className="text-sm font-semibold" style={{ color: "var(--txt)" }}>{val}</div>
                </div>
              ))}
            </div>
          </div>

          {/* Prediction card */}
          <div
            className="rounded-2xl p-6 text-center"
            style={{ background: `${predColor}11`, border: `1px solid ${predColor}44` }}
          >
            <div className="font-mono text-xs uppercase tracking-widest mb-1" style={{ color: "var(--txt3)" }}>Model Prediction</div>
            <div className="text-5xl font-extrabold tracking-tight my-2" style={{ color: predColor }}>
              {pred?.label.toUpperCase()}
            </div>
            <div className="font-mono text-sm" style={{ color: "var(--txt2)" }}>
              {((pred?.confidence ?? 0) * 100).toFixed(1)}% confidence
            </div>
          </div>

          {/* Probability bars */}
          <div className="rounded-2xl p-5 flex flex-col sm:flex-row gap-5 sm:gap-6" style={{ background: "var(--bg2)", border: "1px solid var(--border)" }}>
            {probEntries.map(([label, value]) => (
              <ProbBar key={label} label={label} value={value} max={maxProb} />
            ))}
          </div>

          {/* Coverage warning */}
          {result.debug.missing.filter((m) =>
            !["oil_1m_ret","oil_3m_ret","vix_level","vix_1m_chg","gs10_level","gs10_1m_chg",
              "hy_spread","hy_spread_chg","gdp_growth","unrate","unrate_chg"].includes(m)
          ).length > 0 && (
            <div
              className="rounded-xl px-4 py-3 text-xs font-mono"
              style={{ background: "rgba(245,166,35,0.08)", border: "1px solid rgba(245,166,35,0.2)", color: "var(--amber)" }}
            >
              {result.debug.available}/{result.debug.total} features available — training medians used for missing inputs. Prediction is still valid.
            </div>
          )}

          {/* Tab selector */}
          <div className="flex gap-1 rounded-xl p-1" style={{ background: "var(--bg2)", border: "1px solid var(--border)" }}>
            {(["shap", "news", "features"] as const).map((t) => (
              <button
                key={t}
                onClick={() => setTab(t)}
                className="flex-1 font-mono text-xs py-2 rounded-lg tracking-widest transition-colors"
                style={{
                  background: tab === t ? "var(--bg4)" : "transparent",
                  color: tab === t ? "var(--txt)" : "var(--txt3)",
                }}
              >
                {t === "shap" ? "SHAP" : t === "news" ? `News (${result.news.length})` : "Features"}
              </button>
            ))}
          </div>

          {/* SHAP tab */}
          {tab === "shap" && (
            <div className="space-y-4">

            {/* SHAP explainer card */}
            <div className="rounded-2xl p-5" style={{ background: "var(--bg2)", border: "1px solid var(--border)" }}>
              <div className="flex items-center gap-2 mb-3">
                <div className="w-7 h-7 rounded-lg flex items-center justify-center flex-shrink-0" style={{ background: "var(--gdim)" }}>
                  <svg viewBox="0 0 16 16" className="w-4 h-4" fill="none" stroke="var(--green)" strokeWidth="1.5">
                    <circle cx="8" cy="8" r="6"/><path d="M8 7v4M8 5.5v.5" strokeLinecap="round"/>
                  </svg>
                </div>
                <h3 className="font-bold tracking-tight" style={{ color: "var(--txt)" }}>How SHAP works</h3>
              </div>

              <p className="text-xs leading-relaxed mb-4" style={{ color: "var(--txt2)" }}>
                <strong style={{ color: "var(--txt)" }}>SHAP</strong> (SHapley Additive exPlanations) answers the question:
                <em> "how much did each input feature contribute to this specific prediction?"</em> It is rooted in
                cooperative game theory — each feature is treated like a player in a game, and SHAP fairly
                distributes the model's output among all players based on their marginal contribution.
              </p>

              {/* Formula block */}
              <div className="rounded-xl px-4 py-3 mb-4 font-mono text-xs leading-relaxed overflow-x-auto" style={{ background: "var(--bg3)", border: "1px solid var(--border2)", color: "var(--txt2)" }}>
                <div className="mb-1" style={{ color: "var(--txt3)", fontSize: 10, letterSpacing: "0.1em" }}>SHAPLEY VALUE FORMULA</div>
                <div style={{ color: "var(--txt)", whiteSpace: "nowrap" }}>
                  φᵢ = Σ <span style={{ color: "var(--green)" }}>|S|!(|F|−|S|−1)! / |F|!</span> · [f(S∪&#123;i&#125;) − f(S)]
                </div>
                <div className="mt-2 text-xs" style={{ color: "var(--txt3)" }}>
                  where <span style={{ color: "var(--txt2)" }}>F</span> = all features &nbsp;·&nbsp;
                  <span style={{ color: "var(--txt2)" }}>S</span> = subset excluding i &nbsp;·&nbsp;
                  <span style={{ color: "var(--txt2)" }}>f(S)</span> = model output with S
                </div>
              </div>

              {/* Three-column breakdown */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-4">
                {[
                  {
                    label: "Baseline",
                    color: "var(--txt3)",
                    icon: "○",
                    desc: "The model's average prediction across all training data — the starting point before any features are considered.",
                  },
                  {
                    label: "SHAP value",
                    color: "var(--green)",
                    icon: "±",
                    desc: "Each bar shows how much a single feature shifted the prediction up (+) or down (−) from the baseline toward the final output.",
                  },
                  {
                    label: "Final output",
                    color: "var(--blue)",
                    icon: "=",
                    desc: "Baseline + sum of all SHAP values = the probability shown above. Every decimal is fully accounted for.",
                  },
                ].map(({ label, color, icon, desc }) => (
                  <div key={label} className="rounded-xl p-3" style={{ background: "var(--bg3)" }}>
                    <div className="flex items-center gap-1.5 mb-2">
                      <span className="font-mono text-base font-bold" style={{ color }}>{icon}</span>
                      <span className="font-mono text-xs font-bold uppercase tracking-widest" style={{ color }}>{label}</span>
                    </div>
                    <p className="text-xs leading-relaxed" style={{ color: "var(--txt3)" }}>{desc}</p>
                  </div>
                ))}
              </div>

              {/* Reading the chart */}
              <div className="rounded-xl px-4 py-3" style={{ background: "var(--bg3)", border: "1px solid var(--border)" }}>
                <div className="font-mono text-xs uppercase tracking-widest mb-2" style={{ color: "var(--txt3)" }}>How to read the bars below</div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-6 gap-y-1.5">
                  {[
                    { dot: "var(--green)", text: "Green bar → feature increases P(beat/meet/miss) for the predicted class" },
                    { dot: "var(--red)",   text: "Red bar → feature decreases probability for the predicted class" },
                    { dot: "var(--txt2)",  text: "Bar length → magnitude of impact (longer = more influential)" },
                    { dot: "var(--txt3)",  text: "Grey value below name → raw feature value fed into the model" },
                    { dot: "var(--amber)", text: '"imputed" → feature unavailable; training-set median substituted' },
                    { dot: "var(--txt2)",  text: "± number on right → exact SHAP contribution in probability units" },
                  ].map(({ dot, text }) => (
                    <div key={text} className="flex items-start gap-2 text-xs" style={{ color: "var(--txt2)" }}>
                      <span className="w-2 h-2 rounded-full flex-shrink-0 mt-0.5" style={{ background: dot }} />
                      {text}
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* SHAP bars card */}
            <div className="rounded-2xl p-5" style={{ background: "var(--bg2)", border: "1px solid var(--border)" }}>
              <h3 className="font-bold mb-1" style={{ color: "var(--txt)" }}>What drives this prediction?</h3>
              <p className="text-xs mb-4" style={{ color: "var(--txt2)" }}>
                Top 15 features by absolute SHAP impact · Green pushes toward prediction · Red pushes against.
              </p>
              <div>
                {result.shap.slice(0, 15).map((item) => {
                  const maxAbs = Math.max(...result.shap.slice(0, 15).map((x) => Math.abs(x.shap_value ?? 0)));
                  return <ShapRow key={item.feature} item={item} maxAbs={maxAbs} />;
                })}
              </div>
            </div>

            </div>
          )}

          {/* News tab */}
          {tab === "news" && (
            <div className="rounded-2xl p-5 space-y-2" style={{ background: "var(--bg2)", border: "1px solid var(--border)" }}>
              <h3 className="font-bold mb-3" style={{ color: "var(--txt)" }}>Recent News Sentiment</h3>
              {result.news.length === 0 ? (
                <p className="text-sm font-mono" style={{ color: "var(--txt3)" }}>No recent headlines found.</p>
              ) : (
                <>
                  {/* Sentiment summary */}
                  <div className="flex gap-3 mb-4">
                    {(["positive", "neutral", "negative"] as const).map((s) => {
                      const count = result.news.filter((n) => n.sentiment === s).length;
                      const pct = Math.round(count / result.news.length * 100);
                      const color = s === "positive" ? "var(--green)" : s === "negative" ? "var(--red)" : "var(--txt2)";
                      return (
                        <div key={s} className="flex-1 rounded-lg p-3 text-center" style={{ background: "var(--bg3)" }}>
                          <div className="font-mono text-xs uppercase tracking-widest mb-1" style={{ color: "var(--txt3)" }}>{s}</div>
                          <div className="font-mono text-lg font-bold" style={{ color }}>{pct}%</div>
                        </div>
                      );
                    })}
                  </div>
                  {/* Sentiment bar */}
                  <div className="flex h-2 rounded overflow-hidden mb-4">
                    {(["positive", "neutral", "negative"] as const).map((s) => {
                      const count = result.news.filter((n) => n.sentiment === s).length;
                      const pct = count / result.news.length * 100;
                      const color = s === "positive" ? "var(--green)" : s === "negative" ? "var(--red)" : "var(--bg4)";
                      return <div key={s} style={{ width: `${pct}%`, background: color }} />;
                    })}
                  </div>
                  {result.news.map((article, i) => (
                    <div key={i} className="flex items-start gap-2.5 py-2 border-b" style={{ borderColor: "var(--border)" }}>
                      <SentimentBadge sentiment={article.sentiment} compound={article.compound} />
                      <div>
                        {article.url ? (
                          <a
                            href={article.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-sm hover:underline"
                            style={{ color: "var(--txt)" }}
                          >
                            {article.title}
                          </a>
                        ) : (
                          <div className="text-sm" style={{ color: "var(--txt)" }}>{article.title}</div>
                        )}
                        {article.publisher && (
                          <div className="text-xs mt-0.5" style={{ color: "var(--txt3)" }}>{article.publisher}</div>
                        )}
                      </div>
                    </div>
                  ))}
                </>
              )}
            </div>
          )}

          {/* Features tab */}
          {tab === "features" && (
            <div className="rounded-2xl overflow-x-auto" style={{ border: "1px solid var(--border)" }}>
              <table className="w-full border-collapse" style={{ minWidth: 360 }}>
                <thead>
                  <tr style={{ background: "var(--bg3)" }}>
                    {["Feature", "Value", "SHAP Impact"].map((h) => (
                      <th key={h} className="font-mono text-xs uppercase tracking-widest text-left px-4 py-2.5" style={{ color: "var(--txt3)" }}>{h}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {result.shap.map((item) => {
                    const isPos = (item.shap_value ?? 0) >= 0;
                    return (
                      <tr key={item.feature} className="border-t" style={{ borderColor: "var(--border)", background: "var(--bg2)" }}>
                        <td className="px-4 py-2.5 text-xs font-medium" style={{ color: "var(--txt)" }}>{item.label}</td>
                        <td className="px-4 py-2.5 font-mono text-xs" style={{ color: "var(--txt2)" }}>
                          {item.value != null ? item.value.toPrecision(4) : <span style={{ color: "var(--txt3)" }}>imputed</span>}
                        </td>
                        <td className="px-4 py-2.5 font-mono text-xs font-bold" style={{ color: isPos ? "var(--green)" : "var(--red)" }}>
                          {(item.shap_value ?? 0) >= 0 ? "+" : ""}{(item.shap_value ?? 0).toFixed(4)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}

          <p className="text-xs font-mono text-center" style={{ color: "var(--txt3)" }}>
            For informational and educational purposes only · Not financial advice · LightGBM · Trained 2005–2019 · Test accuracy 60.9% (2022–2024)
          </p>
        </div>
      )}
    </div>
  );
}
