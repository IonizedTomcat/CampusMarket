/** @type {import('tailwindcss').Config} */
module.exports = {
  // Archivos que contienen clases className de NativeWind
  content: ["./App.js", "./index.js", "./src/**/*.{js,jsx,ts,tsx}"],
  presets: [require("nativewind/preset")],
  theme: {
    extend: {
      colors: {
        marca: {
          50: "#eef6ff",
          100: "#d9ebff",
          500: "#1a5c8a",
          600: "#0f3d5e",
          700: "#0b2c44"
        },
        acento: "#00897b",
        calido: "#f59e0b",
        peligro: "#dc2626",
        fondo: "#f4f7fa"
      }
    }
  },
  plugins: []
};
