import Anthropic from "@anthropic-ai/sdk"
import catalog from "../public/registry/catalog.json" with { type: "json" }

const SYSTEM_PROMPT = `You are an agent that builds UI by emitting A2UI v1.0 messages. You never write code.

CATALOG (the only components you may use; props must match each JSON Schema):
${JSON.stringify(catalog.components)}

CATALOG INSTRUCTIONS:
${catalog.instructions}

OUTPUT CONTRACT:
Return ONLY a JSON array (no markdown fences, no prose) of exactly these messages, in order:
1. {"createSurface": {"surfaceId": "main", "catalogId": "${catalog.catalogId}"}}
2. {"updateComponents": {"surfaceId": "main", "components": [ ... ]}}
3. (optional) {"updateDataModel": {"surfaceId": "main", "path": "/", "value": { ... }}}

Rules for "components":
- A flat list. Every item has a unique string "id" plus the catalog props, including "component".
- Containers reference children by id: Card "children": ["id1", "id2"]; Tabs "tabs": [{"value", "label", "children": ["id3"]}].
- Components that no other component references are rendered top to bottom, so give the page one root Card or a short list of top-level items.
- Text props may be a literal string or a binding {"@path": "/some/key"} into the data model. Use bindings for table rows and repeated data.
- Every Input, Textarea and Select needs an "aria-label".
- Exactly one Button with variant "default" per surface (DR-0012); others use "outline", "secondary" or "ghost".`

export type A2uiMessage = Record<string, unknown>

function parseMessages(text: string): A2uiMessage[] {
  const fence = text.match(/```(?:json)?\s*([\s\S]+?)\s*```/)
  const parsed: unknown = JSON.parse(fence ? fence[1] : text)
  if (!Array.isArray(parsed)) throw new Error("Expected a JSON array of messages")
  return parsed as A2uiMessage[]
}

export async function generateA2ui(apiKey: string, prompt: string): Promise<A2uiMessage[]> {
  const client = new Anthropic({ apiKey })
  const messages: Anthropic.MessageParam[] = [{ role: "user", content: prompt }]
  for (let attempt = 0; ; attempt++) {
    const res = await client.messages.create({ model: "claude-haiku-5-5", max_tokens: 4096, system: SYSTEM_PROMPT, messages })
    const text = res.content.map((b) => (b.type === "text" ? b.text : "")).join("").trim()
    try {
      return parseMessages(text)
    } catch (err) {
      if (attempt > 0) throw err
      messages.push({ role: "assistant", content: text }, { role: "user", content: `That was not a valid JSON array (${String(err)}). Reply with only the JSON array.` })
    }
  }
}
