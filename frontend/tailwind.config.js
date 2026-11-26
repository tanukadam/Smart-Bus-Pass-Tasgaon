/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        msrtc: {
          red: '#C62828',
          darkred: '#8E0000',
          yellow: '#FFB300',
          blue: '#1565C0',
          navy: '#0D47A1',
          cream: '#FFFDE7',
          gray: '#F5F5F5'
        }
      }
    },
  },
  plugins: [],
}
