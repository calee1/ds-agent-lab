import { test } from "node:test"
import assert from "node:assert/strict"
import { Client } from "@modelcontextprotocol/sdk/client/index.js"
import { InMemoryTransport } from "@modelcontextprotocol/sdk/inMemory.js"
import { createServer, UI_URI } from "../src/server.ts"

async function connect() {
  const [a, b] = InMemoryTransport.createLinkedPair()
  const client = new Client({ name: "test", version: "0" })
  await Promise.all([createServer().connect(a), client.connect(b)])
  return client
}

test("tell_joke links the ui:// card and returns A2UI plus a text fallback", async () => {
  const client = await connect()
  const { tools } = await client.listTools()
  const tell = tools.find((t) => t.name === "tell_joke")
  assert.equal((tell?._meta as any)?.ui?.resourceUri, UI_URI)
  const result: any = await client.callTool({ name: "tell_joke", arguments: { index: 0 } })
  assert.match(result.content[0].text, /unresolved states/)
  assert.equal(result.structuredContent.a2ui[0].createSurface.surfaceId, "joke")
})

test("ui:// resource serves the single-file branded bundle", async () => {
  const client = await connect()
  const { contents }: any = await client.readResource({ uri: UI_URI })
  assert.equal(contents[0].mimeType, "text/html;profile=mcp-app")
  assert.match(contents[0].text, /data-skin|branded/)
  assert.ok(!/<script[^>]+src=/.test(contents[0].text), "no external scripts")
})

test("HTTP endpoint answers initialize and tools/call statelessly", async () => {
  const { default: handler } = await import("../api/mcp.ts")
  const post = (body: unknown) =>
    handler.fetch(new Request("http://localhost/mcp", {
      method: "POST",
      headers: { "content-type": "application/json", accept: "application/json, text/event-stream" },
      body: JSON.stringify(body),
    }))
  const init = await post({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "t", version: "0" } } })
  assert.equal(init.status, 200)
  const call: any = await (await post({ jsonrpc: "2.0", id: 2, method: "tools/call", params: { name: "tell_joke", arguments: { index: 1 } } })).json()
  assert.match(call.result.content[0].text, /source of truth/)
})
