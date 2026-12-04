import fs from "node:fs"
import path from "node:path"
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js"
import { RESOURCE_MIME_TYPE, registerAppResource, registerAppTool } from "@modelcontextprotocol/ext-apps/server"
import { z } from "zod"
import { buildJokeMessages, pickJoke } from "./_jokes.ts"

export const UI_URI = "ui://jokes/card.html"
// Locally the bundle sits next to src/; in a Vercel function it is shipped via includeFiles.
const uiCandidates = [path.resolve(import.meta.dirname ?? ".", "../dist/ui/index.html"), path.resolve(process.cwd(), "dist/ui/index.html")]

function jokeResult(index?: number) {
  const joke = pickJoke(index)
  const a2ui = buildJokeMessages("joke", joke)
  return {
    // Plain-text fallback for hosts without MCP Apps support.
    content: [{ type: "text" as const, text: `${joke.setup}\n\n${joke.punchline}` }],
    structuredContent: { joke, a2ui },
  }
}

export function createServer() {
  const server = new McpServer({ name: "joke-mcp", version: "0.1.0" })

  registerAppTool(
    server,
    "tell_joke",
    {
      description: "Tell a design-system joke. Hosts with MCP Apps show it as a branded card with a punchline reveal.",
      inputSchema: { index: z.number().int().optional().describe("Pick a specific joke; omit for random") },
      _meta: { ui: { resourceUri: UI_URI } },
    },
    async ({ index }) => jokeResult(index),
  )

  registerAppTool(
    server,
    "next_joke",
    {
      description: "Fetch another joke for the card's 'Another one' button.",
      inputSchema: {},
      _meta: { ui: { resourceUri: UI_URI, visibility: ["app"] } },
    },
    async () => jokeResult(),
  )

  registerAppResource(server, "Joke card", UI_URI, { description: "A2UI renderer with the HAX branded skin" }, async () => {
    const uiFile = uiCandidates.find((f) => fs.existsSync(f))
    if (!uiFile) throw new Error("UI bundle missing. Run `pnpm --filter @ds/joke-mcp build`.")
    return { contents: [{ uri: UI_URI, mimeType: RESOURCE_MIME_TYPE, text: fs.readFileSync(uiFile, "utf8") }] }
  })

  return server
}

