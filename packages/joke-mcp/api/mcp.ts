import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js"
import { createServer } from "./_server.ts"

/**
 * Remote MCP endpoint (Streamable HTTP, stateless): one server + transport per request,
 * which suits serverless functions. Connect clients to https://<deployment>/mcp
 */
export default {
  async fetch(request: Request): Promise<Response> {
    const transport = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true })
    await createServer().connect(transport)
    return transport.handleRequest(request)
  },
}
