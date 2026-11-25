// Single-file build used for the hosted live preview (everything inlined, in-memory routing)
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'

export default defineConfig({
  plugins: [react(), viteSingleFile()],
  define: { 'import.meta.env.VITE_ROUTER': JSON.stringify('memory') },
  build: { outDir: 'dist-preview', chunkSizeWarningLimit: 2000 },
})
