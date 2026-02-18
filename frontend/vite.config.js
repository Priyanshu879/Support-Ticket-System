import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',       // required for Docker
    port: 5173,
    watch: {
      usePolling: true,     // required for file watching on Windows + Docker
    },
  },
})
