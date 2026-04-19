type Outcome = "beat" | "meet" | "miss";

const STYLES: Record<Outcome, { bg: string; color: string; border: string }> = {
  beat: { bg: "var(--gdim)", color: "var(--green)", border: "rgba(0,227,150,0.25)" },
  meet: { bg: "var(--adim)", color: "var(--amber)", border: "rgba(245,166,35,0.25)" },
  miss: { bg: "var(--rdim)", color: "var(--red)",   border: "rgba(255,77,106,0.25)" },
};

export function OutcomeBadge({ label, size = "sm" }: { label: Outcome; size?: "sm" | "md" | "lg" }) {
  const s = STYLES[label];
  const padding = size === "lg" ? "6px 16px" : size === "md" ? "4px 12px" : "2px 8px";
  const fontSize = size === "lg" ? "13px" : size === "md" ? "11px" : "9px";
  return (
    <span
      className="font-mono font-bold tracking-widest rounded"
      style={{
        background: s.bg,
        color: s.color,
        border: `0.5px solid ${s.border}`,
        padding,
        fontSize,
      }}
    >
      {label.toUpperCase()}
    </span>
  );
}

export function SentimentBadge({ sentiment, compound }: { sentiment: string; compound: number }) {
  const map: Record<string, { bg: string; color: string }> = {
    positive: { bg: "rgba(0,227,150,0.15)", color: "var(--green)" },
    neutral:  { bg: "rgba(138,149,168,0.15)", color: "var(--txt2)" },
    negative: { bg: "rgba(255,77,106,0.15)", color: "var(--red)" },
  };
  const style = map[sentiment] || map.neutral;
  const label = sentiment === "positive" ? "POS" : sentiment === "negative" ? "NEG" : "NEU";
  return (
    <span
      className="font-mono text-xs font-bold px-1.5 py-0.5 rounded flex-shrink-0"
      style={{ background: style.bg, color: style.color }}
    >
      {label} {compound >= 0 ? "+" : ""}{compound.toFixed(2)}
    </span>
  );
}
