import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["DM Sans", "Microsoft YaHei", "PingFang SC", "sans-serif"],
        display: ["Playfair Display", "Songti SC", "STSong", "SimSun", "serif"],
        hand: ["Caveat", "KaiTi", "STKaiti", "cursive"],
        mono: ["IBM Plex Mono", "Consolas", "monospace"],
      },
      boxShadow: {
        soft: "0 18px 50px -28px rgba(50, 36, 30, 0.35)",
        card: "0 2px 0 rgba(255,255,255,0.8) inset, 0 22px 45px -30px rgba(70,49,36,0.45)",
      },
      borderRadius: {
        "4xl": "2rem",
        "5xl": "2.75rem",
      },
      keyframes: {
        "fade-up": {
          "0%": { opacity: "0", transform: "translateY(10px)" },
          "100%": { opacity: "1", transform: "translateY(0)" },
        },
        float: {
          "0%,100%": { transform: "translateY(0) rotate(-2deg)" },
          "50%": { transform: "translateY(-8px) rotate(2deg)" },
        },
      },
      animation: {
        "fade-up": "fade-up .45s cubic-bezier(.22,1,.36,1) both",
        float: "float 6s ease-in-out infinite",
      },
    },
  },
  plugins: [],
};

export default config;
