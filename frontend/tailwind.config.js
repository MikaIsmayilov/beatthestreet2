/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        bg0: "#0a0e13",
        bg1: "#111720",
        bg2: "#171e2a",
        bg3: "#1e2736",
        bg4: "#242f40",
        green: "#00e396",
        green2: "#00b377",
        red: "#ff4d6a",
        amber: "#f5a623",
        blue: "#4d9fff",
        txt: "#e8edf5",
        txt2: "#8a95a8",
        txt3: "#4a5568",
        border: "rgba(255,255,255,0.07)",
        border2: "rgba(255,255,255,0.12)",
      },
      fontFamily: {
        sans: ["Space Grotesk", "sans-serif"],
        mono: ["Space Mono", "monospace"],
      },
    },
  },
  plugins: [],
};
