import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  // Matches GitHub Pages URL structure: /<repository>/<subfolder>/
  base: '/Turing-Demos/RPS/',
  plugins: [react()],
})