import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        brand: {
          primary: "#014872",
          primaryDark: "#013554",
          primaryLight: "#036096",
          secondary: "#FED7B8",
          secondaryLight: "#FFF0E4",
          secondaryDark: "#F4BC90",
        },
        surface: {
          bg: "#F8FAFC",
          card: "#FFFFFF",
          border: "#E2E8F0",
        },
      },
      fontFamily: {
        sans: ["var(--font-thmanyah)", "var(--font-fallback)", "sans-serif"],
      },
      backgroundImage: {
        "brand-gradient": "linear-gradient(135deg, #014872 0%, #FED7B8 100%)",
        "brand-gradient-reverse": "linear-gradient(135deg, #FED7B8 0%, #014872 100%)",
        "brand-soft": "linear-gradient(135deg, rgba(1,72,114,0.08) 0%, rgba(254,215,184,0.22) 100%)",
      },
    },
  },
  plugins: [],
};

export default config;
