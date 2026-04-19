import { useEffect, useRef, useState } from "react";

export default function PriceChart() {
  const [input, setInput]   = useState("NVDA");
  const [ticker, setTicker] = useState("NVDA");
  const containerRef        = useRef<HTMLDivElement>(null);
  const widgetRef           = useRef<any>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    // Remove previous widget
    containerRef.current.innerHTML = "";

    const script = document.createElement("script");
    script.src = "https://s3.tradingview.com/external-embedding/embed-widget-advanced-chart.js";
    script.type = "text/javascript";
    script.async = true;
    script.innerHTML = JSON.stringify({
      autosize: true,
      symbol: ticker,
      interval: "D",
      timezone: "America/New_York",
      theme: "dark",
      style: "1",                  // candlestick
      locale: "en",
      backgroundColor: "#111720",
      gridColor: "rgba(255,255,255,0.04)",
      allow_symbol_change: true,
      calendar: false,
      support_host: "https://www.tradingview.com",
      hide_top_toolbar: false,
      hide_legend: false,
      save_image: true,
      studies: [],
      show_popup_button: true,
      popup_width: "1000",
      popup_height: "650",
    });

    const wrapper = document.createElement("div");
    wrapper.className = "tradingview-widget-container__widget";
    wrapper.style.height = "100%";
    wrapper.style.width  = "100%";

    containerRef.current.appendChild(wrapper);
    containerRef.current.appendChild(script);
    widgetRef.current = script;
  }, [ticker]);

  return (
    <div className="px-7 py-8 fade-in flex flex-col" style={{ height: "calc(100vh - 88px)" }}>
      {/* Header */}
      <div className="flex items-center justify-between mb-4 flex-shrink-0">
        <div>
          <h1 className="text-2xl font-extrabold tracking-tight" style={{ color: "var(--txt)" }}>
            Price Chart
          </h1>
          <p className="text-xs mt-0.5" style={{ color: "var(--txt2)" }}>
            Full TradingView chart — all drawing tools, indicators, and intervals included
          </p>
        </div>

        <form
          onSubmit={(e) => { e.preventDefault(); const s = input.trim().toUpperCase(); if (s) setTicker(s); }}
          className="flex gap-2"
        >
          <input
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder="e.g. NVDA, AAPL…"
            className="font-mono text-sm px-3 py-2 rounded-lg outline-none w-36"
            style={{ background: "var(--bg2)", border: "1px solid var(--border2)", color: "var(--txt)" }}
            onFocus={(e) => (e.target.style.borderColor = "var(--green)")}
            onBlur={(e)  => (e.target.style.borderColor = "var(--border2)")}
          />
          <button
            type="submit"
            className="font-mono text-xs font-bold px-4 py-2 rounded-lg hover:opacity-80 transition-opacity"
            style={{ background: "var(--green)", color: "var(--bg0)" }}
          >
            Load →
          </button>
        </form>
      </div>

      {/* TradingView widget — fills remaining height */}
      <div
        ref={containerRef}
        className="tradingview-widget-container flex-1 rounded-2xl overflow-hidden"
        style={{ border: "1px solid var(--border)", minHeight: 0 }}
      />

      <p className="mt-2 font-mono text-xs text-center flex-shrink-0" style={{ color: "var(--txt3)" }}>
        Chart powered by TradingView · You can also search any symbol directly in the chart toolbar
      </p>
    </div>
  );
}
