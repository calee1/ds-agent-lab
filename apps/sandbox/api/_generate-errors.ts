import Anthropic from "@anthropic-ai/sdk"

export type GenerateErrorCode =
  | "bad_request"
  | "config"
  | "rate_limited"
  | "overloaded"
  | "timeout"
  | "upstream"
  | "empty_output"
  | "truncated"

export interface GenerateError {
  code: GenerateErrorCode
  message: string
  retryable: boolean
}

export function generateError(code: GenerateErrorCode, message: string): { status: number; body: { error: GenerateError } } {
  const status: Record<GenerateErrorCode, number> = {
    bad_request: 400,
    config: 500,
    rate_limited: 429,
    overloaded: 503,
    timeout: 504,
    upstream: 502,
    empty_output: 502,
    truncated: 502,
  }
  const retryable = code !== "bad_request" && code !== "config"
  return { status: status[code], body: { error: { code, message, retryable } } }
}

/** Map an exception from the Anthropic SDK (or anything else) to a structured error. */
export function classifyError(err: unknown) {
  if (err instanceof Anthropic.APIConnectionTimeoutError) return generateError("timeout", "The model took too long to respond.")
  if (err instanceof Anthropic.APIError) {
    const s = err.status
    if (s === 401 || s === 403) return generateError("config", "The server's API key was rejected.")
    if (s === 429) return generateError("rate_limited", "Too many requests right now.")
    if (s === 529 || s === 503) return generateError("overloaded", "The model is temporarily overloaded.")
    if (s === 400) return generateError("bad_request", err.message)
    return generateError("upstream", err.message)
  }
  return generateError("upstream", err instanceof Error ? err.message : String(err))
}

/** Pull component code from a model response, or return a structured error. */
export function extractCode(message: Anthropic.Message): { code: string } | ReturnType<typeof generateError> {
  const block = message.content.find((b): b is Anthropic.TextBlock => b.type === "text")
  const rawText = block?.text.trim() ?? ""
  if (!rawText) return generateError("empty_output", "The model returned no code.")
  if (message.stop_reason === "max_tokens") {
    return generateError("truncated", "The generated UI was too long and got cut off. Try a smaller request.")
  }
  // Strip markdown code fences if the model wrapped the response despite instructions
  const fenceMatch = rawText.match(/^```(?:tsx?|jsx?)?\n?([\s\S]+?)\n?```$/m)
  return { code: fenceMatch ? fenceMatch[1].trim() : rawText }
}
