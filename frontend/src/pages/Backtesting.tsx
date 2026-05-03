import { useEffect, useState } from "react";
import {
  BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer,
  LineChart, Line, ReferenceLine, Legend, Cell,
} from "recharts";
import { api, BacktestResult } from "../lib/api";

const OUTCOME_COLOR: Record<string, string> = {
  beat: "#00e396", meet: "#f5a623", miss: "#ff4d6a",
};

function HeatCell({ value }: { value: number }) {
  const alpha = Math.min(0.9, value * 1.2);
  const isHigh = value > 0.5;
  return (
    <td
      className="text-center font-mono text-xs py-3 px-4"
      style={{
        background: `rgba(0,227,150,${alpha})`,
        color: isHigh ? "var(--bg0)" : "var(--txt)",
      }}
    >
      {(value * 100).toFixed(1)}%
    </td>
  );
}

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg px-3 py-2 font-mono text-xs" style={{ background: "var(--bg3)", border: "1px solid var(--border2)" }}>
      <div className="mb-1" style={{ color: "var(--txt2)" }}>{label}</div>
      {payload.map((p: any) => (
        <div key={p.name} style={{ color: p.color }}>
          {p.name}: {(p.value * 100).toFixed(1)}%
        </div>
      ))}
    </div>
  );
};

export default function Backtesting() {
  const [data, setData]     = useState<BacktestResult | null>(null);
  const [loading, setLoading] = useState(true);
  const [tab, setTab]       = useState<"confusion" | "quarterly" | "metrics">("confusion");

  useEffect(() => {
    api.backtesting()
      .then(setData)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  if (loading) return (
    <div className="flex items-center justify-center py-32">
      <div className="w-8 h-8 rounded-full border-2 animate-spin" style={{ borderColor: "var(--border2)", borderTopColor: "var(--green)" }} />
    </div>
  );
  if (!data) return null;

  return (
    <div className="px-4 md:px-7 py-10 fade-in max-w-5xl mx-auto">
      <h1 className="text-3xl font-extrabold tracking-tight mb-1" style={{ color: "var(--txt)" }}>Backtesting</h1>
      <p className="text-sm mb-8" style={{ color: "var(--txt2)" }}>
        Model performance on the held-out 2022–2024 test set ({data.n_test.toLocaleString()} earnings reports).
      </p>

      {/* Top metrics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8">
        {[
          { lbl: "LightGBM Accuracy", val: `${(data.accuracy.lgbm * 100).toFixed(1)}%`, color: "var(--green)" },
          { lbl: "Logistic Regression", val: `${(data.accuracy.lr * 100).toFixed(1)}%`, color: "var(--blue)" },
          { lbl: "Random Baseline", val: `${(data.baselines.random * 100).toFixed(1)}%`, color: "var(--txt3)" },
          { lbl: "Test Set Size", val: data.n_test.toLocaleString(), color: "var(--txt)" },
        ].map(({ lbl, val, color }) => (
          <div key={lbl} className="rounded-xl p-4" style={{ background: "var(--bg2)", border: "1px solid var(--border)" }}>
            <div className="font-mono text-xs uppercase tracking-widest mb-2" style={{ color: "var(--txt3)" }}>{lbl}</div>
            <div className="font-mono text-2xl font-bold" style={{ color }}>{val}</div>
          </div>
        ))}
      </div>

      {/* Tab selector */}
      <div className="flex gap-1 rounded-xl p-1 mb-6" style={{ background: "var(--bg2)", border: "1px solid var(--border)" }}>
        {(["confusion", "quarterly", "metrics"] as const).map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className="flex-1 font-mono text-xs py-2 rounded-lg tracking-widest transition-colors"
            style={{
              background: tab === t ? "var(--bg4)" : "transparent",
              color: tab === t ? "var(--txt)" : "var(--txt3)",
            }}
          >
            {t === "confusion" ? "Confusion Matrix" : t === "quarterly" ? "Quarterly Accuracy" : "Per-Class Metrics"}
          </button>
        ))}
      </div>

      {/* Confusion matrix */}
      {tab === "confusion" && (
        <div className="rounded-2xl overflow-hidden" style={{ background: "var(--bg2)", border: "1px solid var(--border)" }}>
          <div className="px-5 py-4 border-b" style={{ borderColor: "var(--border)" }}>
            <h2 className="font-bold" style={{ color: "var(--txt)" }}>Confusion Matrix (row-normalized)</h2>
            <p className="text-xs mt-1" style={{ color: "var(--txt2)" }}>
              Each row shows what % of actual outcomes the model predicted as each class.
            </p>
          </div>
          <div className="p-5 overflow-x-auto">
            <table className="w-full border-collapse" style={{ minWidth: 340 }}>
              <thead>
                <tr>
                  <th className="font-mono text-xs px-4 py-2 text-left" style={{ color: "var(--txt3)" }}>Actual ↓ / Predicted →</th>
                  {data.classes.map((c) => (
                    <th key={c} className="font-mono text-xs px-4 py-2 uppercase tracking-widest" style={{ color: OUTCOME_COLOR[c] }}>{c}</th>
                  ))}
                  <th className="font-mono text-xs px-4 py-2" style={{ color: "var(--txt3)" }}>Support</th>
                </tr>
              </thead>
              <tbody>
                {data.classes.map((rowClass, ri) => (
                  <tr key={rowClass}>
                    <td className="font-mono text-xs px-4 py-2 font-bold uppercase" style={{ color: OUTCOME_COLOR[rowClass] }}>{rowClass}</td>
                    {data.confusion_matrix.normalized[ri].map((val, ci) => (
                      <HeatCell key={ci} value={val} />
                    ))}
                    <td className="font-mono text-xs px-4 py-2 text-center" style={{ color: "var(--txt3)" }}>
                      {data.confusion_matrix.counts[ri].reduce((a, b) => a + b, 0).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Quarterly accuracy */}
      {tab === "quarterly" && (
        <div className="rounded-2xl p-5" style={{ background: "var(--bg2)", border: "1px solid var(--border)" }}>
          <h2 className="font-bold mb-4" style={{ color: "var(--txt)" }}>Quarterly Model Accuracy (2022–2024)</h2>
          <ResponsiveContainer width="100%" height={320}>
            <LineChart data={data.quarterly_accuracy} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
              <XAxis dataKey="quarter" tick={{ fill: "#8a95a8", fontSize: 10, fontFamily: "Space Mono" }} />
              <YAxis tickFormatter={(v) => `${(v * 100).toFixed(0)}%`} tick={{ fill: "#8a95a8", fontSize: 10, fontFamily: "Space Mono" }} domain={[0.2, 0.9]} />
              <Tooltip content={<CustomTooltip />} />
              <ReferenceLine y={data.accuracy.lgbm} stroke="#00e396" strokeDasharray="4 4" label={{ value: `Avg ${(data.accuracy.lgbm * 100).toFixed(1)}%`, fill: "#00e396", fontSize: 10, fontFamily: "Space Mono" }} />
              <ReferenceLine y={data.baselines.random} stroke="#4a5568" strokeDasharray="4 4" label={{ value: "Random", fill: "#4a5568", fontSize: 10, fontFamily: "Space Mono" }} />
              <Line type="monotone" dataKey="accuracy" stroke="#00e396" strokeWidth={2} dot={{ fill: "#00e396", r: 3 }} name="LightGBM" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* Per-class metrics */}
      {tab === "metrics" && (
        <div className="space-y-5">
          <div className="rounded-2xl overflow-x-auto" style={{ border: "1px solid var(--border)" }}>
            <table className="w-full border-collapse" style={{ minWidth: 360 }}>
              <thead>
                <tr style={{ background: "var(--bg3)" }}>
                  {["Class", "Precision", "Recall", "F1 Score", "Support"].map((h) => (
                    <th key={h} className="font-mono text-xs uppercase tracking-widest text-left px-4 py-3" style={{ color: "var(--txt3)" }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {data.class_metrics.map((m) => (
                  <tr key={m.class} className="border-t" style={{ borderColor: "var(--border)", background: "var(--bg2)" }}>
                    <td className="px-4 py-3 font-mono text-xs font-bold uppercase" style={{ color: OUTCOME_COLOR[m.class] }}>{m.class}</td>
                    <td className="px-4 py-3 font-mono text-xs" style={{ color: "var(--txt)" }}>{(m.precision * 100).toFixed(1)}%</td>
                    <td className="px-4 py-3 font-mono text-xs" style={{ color: "var(--txt)" }}>{(m.recall * 100).toFixed(1)}%</td>
                    <td className="px-4 py-3 font-mono text-sm font-bold" style={{ color: OUTCOME_COLOR[m.class] }}>{(m.f1 * 100).toFixed(1)}%</td>
                    <td className="px-4 py-3 font-mono text-xs" style={{ color: "var(--txt3)" }}>{m.support.toLocaleString()}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="rounded-2xl p-5" style={{ background: "var(--bg2)", border: "1px solid var(--border)" }}>
            <h3 className="font-bold mb-4" style={{ color: "var(--txt)" }}>F1 Score by Class</h3>
            <ResponsiveContainer width="100%" height={220}>
              <BarChart data={data.class_metrics} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
                <XAxis dataKey="class" tick={{ fill: "#8a95a8", fontSize: 11, fontFamily: "Space Mono" }} tickFormatter={(v) => v.toUpperCase()} />
                <YAxis tickFormatter={(v) => `${(v * 100).toFixed(0)}%`} tick={{ fill: "#8a95a8", fontSize: 10, fontFamily: "Space Mono" }} domain={[0, 1]} />
                <Tooltip content={<CustomTooltip />} />
                <Bar dataKey="f1" radius={[4, 4, 0, 0]} name="F1 Score">
                  {data.class_metrics.map((m) => (
                    <Cell key={m.class} fill={OUTCOME_COLOR[m.class]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
    </div>
  );
}
