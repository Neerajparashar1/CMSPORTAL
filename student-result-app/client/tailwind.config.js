/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  theme: {
    extend: {
      fontFamily: {
        sans: ["Inter", "system-ui", "-apple-system", "sans-serif"],
      },
      colors: {
        // ITM Gwalior brand maroon
        brand: {
          50: "#fdf3f3",
          100: "#fbe1e1",
          200: "#f5c2c2",
          300: "#e89999",
          400: "#c85c5c",
          500: "#a31515",
          600: "#8b0000",
          700: "#6b0000",
          800: "#4d0000",
        },
        // ITM accent gold
        gold: {
          400: "#fbbf24",
          500: "#d4a017",
          600: "#b8860b",
        },
      },
    },
  },
  plugins: [],
};
