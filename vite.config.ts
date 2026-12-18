import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// GitHub Pages liefert die Seite unter /fc-bayern-app/ aus.
// Lokal (npm run dev) bleibt der Pfad "/".
export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/fc-bayern-app/' : '/',
  plugins: [react()],
}))
