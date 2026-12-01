import { generateA2ui } from "./_a2ui.ts"

export async function POST(req: Request): Promise<Response> {
  let prompt: string
  try {
    const body = (await req.json()) as { prompt?: string }
    prompt = body.prompt?.trim() ?? ""
  } catch {
    return new Response("Invalid JSON body", { status: 400 })
  }
  if (!prompt) return new Response("prompt is required", { status: 400 })

  const apiKey = process.env.ANTHROPIC_API_KEY
  if (!apiKey) return new Response("ANTHROPIC_API_KEY not configured", { status: 500 })

  try {
    const messages = await generateA2ui(apiKey, prompt)
    return new Response(JSON.stringify({ messages }), { headers: { "Content-Type": "application/json" } })
  } catch (err) {
    return new Response(String(err), { status: 502 })
  }
}
