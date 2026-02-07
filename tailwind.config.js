/** @type {import('tailwindcss').Config} */
module.exports = {
  darkMode: "class",
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}"
  ],
  theme: {
    extend: {
      colors: {
        background: "#020617"
      },
      boxShadow: {
        card: "0 22px 55px rgba(15,23,42,0.85)"
      },
      borderRadius: {
        xl2: "18px"
      }
    }
  },
  plugins: []
};



