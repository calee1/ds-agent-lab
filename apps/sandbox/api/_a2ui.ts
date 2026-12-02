import Anthropic from "@anthropic-ai/sdk"
import catalog from "../public/registry/catalog.json" with { type: "json" }
import { parseSurface } from "../src/lib/a2ui/validate.ts"
import type { Catalog } from "../src/lib/a2ui/types.ts"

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
- Every id you reference in "children" or "tabs" MUST also appear as its own item in "components". Define every leaf (each Switch, Input, Button, etc.), not just the containers. Before answering, check that no referenced id is missing.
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

const MAX_ATTEMPTS = 2
// vercel.json gives api/a2ui.ts 60s. Keep a margin so we always answer before the platform kills us.
const TOTAL_BUDGET_MS = 50_000
// Only start a second (repair) call if the first finished within this; otherwise return what we have.
const REPAIR_CUTOFF_MS = 20_000

export async function generateA2ui(apiKey: string, prompt: string): Promise<A2uiMessage[]> {
  const started = Date.now()
  const client = new Anthropic({ apiKey, maxRetries: 0 })
  const messages: Anthropic.MessageParam[] = [{ role: "user", content: prompt }]
  let lastValid: A2uiMessage[] | null = null
  let lastError: unknown = null
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    const elapsed = Date.now() - started
    if (attempt > 0 && elapsed > REPAIR_CUTOFF_MS) break
    const res = await client.messages.create(
      { model: "claude-haiku-5-5", max_tokens: 4096, system: SYSTEM_PROMPT, messages },
      { timeout: TOTAL_BUDGET_MS - elapsed },
    )
    const text = res.content.map((b) => (b.type === "text" ? b.text : "")).join("").trim()
    let parsed: A2uiMessage[]
    try {
      parsed = parseMessages(text)
    } catch (err) {
      lastError = err
      messages.push({ role: "assistant", content: text }, { role: "user", content: `That was not a valid JSON array (${String(err)}). Reply with only the JSON array.` })
      continue
    }
    lastValid = parsed
    // Check against the catalog; if anything is wrong, ask the model to repair its own output
    const { issues } = parseSurface(parsed, catalog as unknown as Catalog)
    if (issues.length === 0) return parsed
    messages.push(
      { role: "assistant", content: text },
      {
        role: "user",
        content: `Your messages fail catalog validation:\n- ${issues.join("\n- ")}\nFix every issue (for a missing child, add that component to the "components" list) and reply with the complete corrected JSON array only.`,
      },
    )
  }
  // Out of attempts: return the last valid JSON so the client can still render it and list the issues
  if (lastValid) return lastValid
  throw lastError instanceof Error ? lastError : new Error("The model did not return a valid JSON array")
}
