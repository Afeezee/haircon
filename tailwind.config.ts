import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: {
          50: "#fdf6f0",
          100: "#f9e6d4",
          200: "#f2c9a3",
          300: "#e8a870",
          400: "#d98545",
          500: "#c26a2d",
          600: "#a45525",
          700: "#834321",
          800: "#69371f",
          900: "#552e1c",
        },
      },
    },
  },
  plugins: [],
};

export default config;
