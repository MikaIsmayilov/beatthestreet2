import { useEffect, useState } from "react";
import {
  AreaChart, Area, BarChart, Bar, XAxis, YAxis, Tooltip,
  ResponsiveContainer, Legend, Cell,
} from "recharts";
import { api, SectorResult } from "../lib/api";

const COLORS = { beat: "#00e396", meet: "#f5a623", miss: "#ff4d6a" };

const CustomTooltip = ({ active, payload, label }: any) => {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-lg px-3 py-2 font-mono text-xs" style={{ background: "var(--bg3)", border: "1px solid var(--border2)" }}>
      <div className="mb-1.5 font-bold" style={{ color: "var(--txt2)" }}>{label}</div>
      {payload.map((p: any) => (
        <div key={p.name} style={{ color: p.color }}>
          {p.name}: {(p.value * 100).toFixed(1)}%
        </div>
      ))}
    </div>
  );
};

export default function Sector() {
  const [data, setData]       = useState<SectorResult | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.sector()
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
    <div className="px-4 md:px-7 py-10 fade-in max-w-6xl mx-auto">
      <h1 className="text-3xl font-extrabold tracking-tight mb-1" style={{ color: "var(--txt)" }}>Sector Overview</h1>
      <p className="text-sm mb-8" style={{ color: "var(--txt2)" }}>
        Historical beat / meet / miss rates across {data.totals.n_earnings.toLocaleString()} earnings reports (2005–2024).
      </p>

      {/* Totals */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-8">
        {[
          { lbl: "Total Earnings",  val: data.totals.n_earnings.toLocaleString(), color: "var(--txt)" },
          { lbl: "Beat Rate",       val: `${(data.totals.beat_rate * 100).toFixed(1)}%`, color: COLORS.beat },
          { lbl: "Meet Rate",       val: `${(data.totals.meet_rate * 100).toFixed(1)}%`, color: COLORS.meet },
          { lbl: "Miss Rate",       val: `${(data.totals.miss_rate * 100).toFixed(1)}%`, color: COLORS.miss },
        ].map(({ lbl, val, color }) => (
          <div key={lbl} className="rounded-xl p-4" style={{ background: "var(--bg2)", border: "1px solid var(--border)" }}>
            <div className="font-mono text-xs uppercase tracking-widest mb-2" style={{ color: "var(--txt3)" }}>{lbl}</div>
            <div className="font-mono text-2xl font-bold" style={{ color }}>{val}</div>
          </div>
        ))}
      </div>

      {/* Yearly trend */}
      <div className="rounded-2xl p-5 mb-6" style={{ background: "var(--bg2)", border: "1px solid var(--border)" }}>
        <h2 className="font-bold mb-1" style={{ color: "var(--txt)" }}>Historical Beat / Meet / Miss Rates</h2>
        <p className="text-xs mb-5" style={{ color: "var(--txt2)" }}>Annual breakdown across full dataset (2005–2024)</p>
        <ResponsiveContainer width="100%" height={300}>
          <AreaChart data={data.yearly_rates} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
            <XAxis dataKey="year" tick={{ fill: "#8a95a8", fontSize: 10, fontFamily: "Space Mono" }} />
            <YAxis tickFormatter={(v) => `${(v * 100).toFixed(0)}%`} tick={{ fill: "#8a95a8", fontSize: 10, fontFamily: "Space Mono" }} domain={[0, 1]} />
            <Tooltip content={<CustomTooltip />} />
            <Legend wrapperStyle={{ fontFamily: "Space Mono", fontSize: 11, color: "#8a95a8" }} />
            <Area type="monotone" dataKey="beat" stackId="1" fill={COLORS.beat} stroke={COLORS.beat} fillOpacity={0.5} name="Beat" />
            <Area type="monotone" dataKey="meet" stackId="1" fill={COLORS.meet} stroke={COLORS.meet} fillOpacity={0.5} name="Meet" />
            <Area type="monotone" dataKey="miss" stackId="1" fill={COLORS.miss} stroke={COLORS.miss} fillOpacity={0.5} name="Miss" />
          </AreaChart>
        </ResponsiveContainer>
      </div>

      {/* Top beaters / missers */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mb-6">
        {[
          { title: "Top Consistent Beaters", rows: data.top_beaters, key: "beat_rate", color: COLORS.beat, label: "Beat Rate" },
          { title: "Top Consistent Missers",  rows: data.top_missers,  key: "miss_rate", color: COLORS.miss, label: "Miss Rate" },
        ].map(({ title, rows, color, label }) => (
          <div key={title} className="rounded-2xl overflow-hidden" style={{ background: "var(--bg2)", border: "1px solid var(--border)" }}>
            <div className="px-5 py-3.5 border-b" style={{ borderColor: "var(--border)" }}>
              <h2 className="font-bold" style={{ color: "var(--txt)" }}>{title}</h2>
              <p className="text-xs mt-0.5" style={{ color: "var(--txt2)" }}>Min 20 quarters · full dataset</p>
            </div>
            <div>
              {rows.map((r, i) => (
                <div
                  key={r.ticker}
                  className="flex items-center gap-3 px-5 py-2.5 border-b"
                  style={{ borderColor: "var(--border)" }}
                >
                  <span className="font-mono text-xs w-5 text-right flex-shrink-0" style={{ color: "var(--txt3)" }}>{i + 1}</span>
                  <span className="font-mono text-sm font-bold tracking-widest w-16 flex-shrink-0" style={{ color: "var(--txt)" }}>{r.ticker}</span>
                  <div className="flex-1 h-1.5 rounded overflow-hidden" style={{ background: "var(--bg4)" }}>
                    <div className="h-full rounded" style={{ width: `${r.rate * 100}%`, background: color }} />
                  </div>
                  <span className="font-mono text-xs font-bold w-10 text-right flex-shrink-0" style={{ color }}>
                    {(r.rate * 100).toFixed(0)}%
                  </span>
                  <span className="font-mono text-xs w-12 text-right flex-shrink-0" style={{ color: "var(--txt3)" }}>
                    {r.n_quarters}q
                  </span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Stacked bar for label distribution */}
      {data.yearly_rates.length > 0 && (
        <div className="rounded-2xl p-5" style={{ background: "var(--bg2)", border: "1px solid var(--border)" }}>
          <h2 className="font-bold mb-1" style={{ color: "var(--txt)" }}>Beat Rate Trend</h2>
          <p className="text-xs mb-5" style={{ color: "var(--txt2)" }}>Annual beat % only — shows structural shift over time</p>
          <ResponsiveContainer width="100%" height={240}>
            <BarChart data={data.yearly_rates} margin={{ top: 5, right: 20, bottom: 5, left: 0 }}>
              <XAxis dataKey="year" tick={{ fill: "#8a95a8", fontSize: 10, fontFamily: "Space Mono" }} />
              <YAxis tickFormatter={(v) => `${(v * 100).toFixed(0)}%`} tick={{ fill: "#8a95a8", fontSize: 10, fontFamily: "Space Mono" }} domain={[0, 0.8]} />
              <Tooltip content={<CustomTooltip />} />
              <Bar dataKey="beat" name="Beat" radius={[2, 2, 0, 0]}>
                {data.yearly_rates.map((_, i) => (
                  <Cell key={i} fill={COLORS.beat} fillOpacity={0.7} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
