import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

const version = new Date().toISOString()

export default defineConfig({
  define: { __APP_VERSION__: JSON.stringify(version) },
  base: './',
  plugins: [react(), { name: 'app-version', generateBundle() { this.emitFile({type: 'asset', fileName: 'version.json', source: JSON.stringify({version})}) } }],
  server: {
    host: '127.0.0.1',
    port: 5173,
  },
})
