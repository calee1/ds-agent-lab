import path from "node:path"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"
import { viteSingleFile } from "vite-plugin-singlefile"

// Builds src/ui into one self-contained HTML file (JS, CSS and fonts inlined) for the ui:// resource.
export default defineConfig({
  root: path.resolve(import.meta.dirname, "src/ui"),
  plugins: [react(), viteSingleFile()],
  build: { outDir: path.resolve(import.meta.dirname, "dist/ui"), emptyOutDir: true, assetsInlineLimit: 100_000_000 },
})
