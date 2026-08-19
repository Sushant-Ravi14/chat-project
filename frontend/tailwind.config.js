/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        'chat-bg': '#1e1e1e',
        'accent': '#00e676',
        'incoming': '#2a2a2a',
      }
    },
  },
  plugins: [],
}

