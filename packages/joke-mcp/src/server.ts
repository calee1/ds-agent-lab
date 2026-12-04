import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js"
import { createServer } from "../api/_server.ts"

// The server lives in api/ so Vercel compiles it with the HTTP function (api/mcp.ts).
export { createServer, UI_URI } from "../api/_server.ts"

if (import.meta.main) {
  await createServer().connect(new StdioServerTransport())
}
