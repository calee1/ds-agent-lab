// Builds the sample into ONE HTML file (code and CSS inlined; fonts from Google Fonts): the shape an MCP App's ui:// resource takes.
// Run from apps/sandbox:  node examples/a2ui-mcp-app/build.mjs
import { build } from "vite"
import react from "@vitejs/plugin-react"
import { mkdirSync, readFileSync, writeFileSync, rmSync } from "node:fs"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"
import { IconApi } from "@a2ui/web_core/v1_0"

const root = dirname(fileURLToPath(import.meta.url))
const tmp = join(root, ".build")

await build({
  root,
  configFile: false,
  logLevel: "warn",
  plugins: [react()],
  build: {
    outDir: tmp,
    emptyOutDir: true,
    cssCodeSplit: false,
    assetsInlineLimit: Number.MAX_SAFE_INTEGER,
    modulePreload: false,
    chunkSizeWarningLimit: 2000,
    rolldownOptions: { output: { codeSplitting: false } },
  },
})

let html = readFileSync(join(tmp, "index.html"), "utf8")

// Fonts load from Google Fonts instead of being inlined, trimmed to what is used:
// - Material Symbols: only the catalog's 59 icons (icon_names), filled to match A2UI's default.
// - Nunito: Google serves it split by unicode-range, so browsers fetch only the Latin file.
// The MCP server must allow these domains in the resource's _meta.ui.csp.resourceDomains.
// Added before the inlined script: the bundled JS itself contains the text "</head>".
html = html.replace("</title>", () => `</title>\n${fontLinks()}`)

// Inline the emitted JS and CSS into the HTML.
html = html.replace(/<script type="module" crossorigin src="([^"]+)"><\/script>/, (_, src) => {
  const js = readFileSync(join(tmp, src), "utf8").replaceAll("</script", "<\\/script")
  return `<script type="module">${js}</script>`
})
html = html.replace(/<link rel="stylesheet" crossorigin href="([^"]+)">/, (_, href) => {
  return `<style>${readFileSync(join(tmp, href), "utf8")}</style>`
})
if (/src="\/assets|href="\/assets/.test(html)) throw new Error("An asset was not inlined")
if (html.indexOf("fonts.googleapis.com") > html.indexOf("<script")) throw new Error("Font links are not in <head>")

function fontLinks() {
  // Same name mapping the official Icon uses (camelCase → snake_case, plus four renames).
  const renames = { play: "play_arrow", rewind: "fast_rewind", favoriteOff: "favorite_border", starOff: "star_border" }
  const names = IconApi.schema.shape.name._def.options[0]._def.values
    .map((n) => renames[n] ?? n.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`))
    .sort() // Google Fonts requires icon_names in alphabetical order
  const icons = `https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:FILL@1&icon_names=${names.join(",")}&display=block`
  const nunito = "https://fonts.googleapis.com/css2?family=Nunito:wght@200..1000&display=swap"
  return [
    `<!-- CSP: allow https://fonts.googleapis.com and https://fonts.gstatic.com (_meta.ui.csp.resourceDomains) -->`,
    `<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>`,
    `<link rel="stylesheet" href="${icons}">`,
    `<link rel="stylesheet" href="${nunito}">`,
  ].map((l) => `    ${l}`).join("\n")
}

// Served by the sandbox at /a2ui/renderer.html (generated, git-ignored).
const out = join(root, "../../public/a2ui/renderer.html")
mkdirSync(dirname(out), { recursive: true })
writeFileSync(out, html)
rmSync(tmp, { recursive: true, force: true })
console.log(`Wrote ${out} (${(html.length / 1024).toFixed(0)} KB)`)
