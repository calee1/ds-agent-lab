import { useEffect, useRef, useState } from "react"
import { Sparkles, ArrowLeft, Loader2, AlertCircle, RefreshCw, ChevronDown } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"
import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert"
import { Collapsible, CollapsibleTrigger, CollapsibleContent } from "@/components/ui/collapsible"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { A2uiPanel } from "./A2uiPanel"

type ErrorCode =
  | "bad_request" | "config" | "rate_limited" | "overloaded" | "timeout"
  | "upstream" | "empty_output" | "truncated" | "network" | "unknown"

interface GenError {
  code: ErrorCode
  message: string
  retryable: boolean
}

type PreviewError = { stage: "compile" | "runtime" | "load"; message: string }

type GenState = "idle" | "loading" | { code: string } | { error: GenError }

const CLIENT_TIMEOUT_MS = 35_000

const ERROR_COPY: Record<ErrorCode, { title: string; hint: string }> = {
  bad_request: { title: "The request was rejected", hint: "Try rewording your description." },
  config: { title: "The generator isn't set up", hint: "The server is missing a valid API key. This needs fixing on the deployment, not by retrying." },
  rate_limited: { title: "Too many requests", hint: "Wait a few seconds, then try again." },
  overloaded: { title: "The model is busy", hint: "It's temporarily overloaded. Try again in a moment." },
  timeout: { title: "Generation timed out", hint: "Try again, or ask for a simpler UI." },
  upstream: { title: "The model returned an error", hint: "Try again. If it keeps happening, check the details below." },
  empty_output: { title: "Nothing was generated", hint: "The model returned no code. Try again or rephrase." },
  truncated: { title: "The result was cut off", hint: "The UI was too large to generate in one go. Ask for something smaller." },
  network: { title: "Couldn't reach the server", hint: "Check your connection and try again." },
  unknown: { title: "Something went wrong", hint: "Try again. The details below may help." },
}

const PREVIEW_ERROR_COPY: Record<PreviewError["stage"], { title: string; hint: string }> = {
  compile: { title: "The generated code didn't compile", hint: "The model produced invalid code. Regenerating usually fixes it." },
  runtime: { title: "The generated UI crashed while rendering", hint: "The code compiled but threw an error. Regenerating usually fixes it." },
  load: { title: "The preview couldn't start", hint: "The code compiler failed to load. Check your connection or ad blocker, then try again." },
}

/** Turn a non-OK response into a GenError without ever surfacing raw HTML. */
async function readError(res: Response): Promise<GenError> {
  const text = await res.text().catch(() => "")
  try {
    const parsed = JSON.parse(text) as { error?: Partial<GenError> }
    if (parsed.error?.code && parsed.error.code in ERROR_COPY) {
      return {
        code: parsed.error.code,
        message: parsed.error.message ?? "",
        retryable: parsed.error.retryable ?? true,
      }
    }
  } catch {
    // not JSON — fall through to status mapping
  }
  const byStatus: Partial<Record<number, ErrorCode>> = { 429: "rate_limited", 503: "overloaded", 504: "timeout" }
  const code = byStatus[res.status] ?? "unknown"
  const looksLikeHtml = /^\s*</.test(text)
  return {
    code,
    message: `HTTP ${res.status}${text && !looksLikeHtml ? `: ${text.slice(0, 500)}` : ""}`,
    retryable: true,
  }
}

function ErrorAlert({
  title, hint, details, code, onRetry, retryLabel = "Try again",
}: {
  title: string
  hint: string
  details: string
  code?: string
  onRetry?: () => void
  retryLabel?: string
}) {
  return (
    <Alert variant="destructive">
      <AlertCircle aria-hidden="true" />
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription className="space-y-3">
        <p>{hint}</p>
        <Collapsible className="w-full space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            {onRetry && (
              <Button variant="outline" size="sm" onClick={onRetry}>
                <span aria-hidden="true"><RefreshCw size={14} /></span>
                {retryLabel}
              </Button>
            )}
            {details && (
              <CollapsibleTrigger render={<Button variant="ghost" size="sm" />}>
                Technical details
                <span aria-hidden="true"><ChevronDown size={14} /></span>
              </CollapsibleTrigger>
            )}
          </div>
          {details && (
            <CollapsibleContent>
              <pre className="max-h-48 w-full overflow-auto whitespace-pre-wrap break-words rounded-md bg-muted p-3 font-mono text-xs text-foreground">
                {code ? `[${code}] ` : ""}{details}
              </pre>
            </CollapsibleContent>
          )}
        </Collapsible>
      </AlertDescription>
    </Alert>
  )
}
type Skin = "default" | "branded" | "wireframe"
type Mode = "light" | "dark"

export default function HaxDemo() {
  useEffect(() => {
    const prev = document.documentElement.getAttribute("data-skin") ?? "default"
    document.documentElement.setAttribute("data-skin", "branded")
    return () => document.documentElement.setAttribute("data-skin", prev)
  }, [])

  const [prompt, setPrompt] = useState("")
  const [state, setState] = useState<GenState>("idle")
  const [previewSkin, setPreviewSkin] = useState<Skin>("default")
  const [previewMode, setPreviewMode] = useState<Mode>("light")
  const [previewError, setPreviewError] = useState<PreviewError | null>(null)
  const iframeRef = useRef<HTMLIFrameElement>(null)
  const abortRef = useRef<AbortController | null>(null)

  function postCode(code: string) {
    iframeRef.current?.contentWindow?.postMessage({ type: "render", code }, "*")
  }

  function postSkin(skin: Skin, mode: Mode) {
    iframeRef.current?.contentWindow?.postMessage({ type: "skin-change", skin, mode }, "*")
  }

  // Listen for preview-ready so we send code after the iframe's message listener is live
  useEffect(() => {
    function handlePreviewMessage(event: MessageEvent) {
      if (event.source !== iframeRef.current?.contentWindow) return
      const data = event.data as { type?: string; stage?: PreviewError["stage"]; message?: string }
      if (data?.type === "preview-error" && data.stage) {
        setPreviewError({ stage: data.stage, message: data.message ?? "" })
        return
      }
      if (data?.type === "preview-rendered") {
        setPreviewError(null)
        return
      }
      if (data?.type !== "preview-ready") return
      if (typeof state === "object" && "code" in state) {
        postCode((state as { code: string }).code)
        postSkin(previewSkin, previewMode)
      }
    }
    window.addEventListener("message", handlePreviewMessage)
    return () => window.removeEventListener("message", handlePreviewMessage)
  }, [state, previewSkin, previewMode])

  // Keep preview skin in sync when it changes
  const hasCode = typeof state === "object" && "code" in state
  useEffect(() => {
    if (hasCode) postSkin(previewSkin, previewMode)
  }, [previewSkin, previewMode, hasCode])

  async function handleGenerate() {
    if (!prompt.trim() || state === "loading") return
    setState("loading")
    setPreviewError(null)
    abortRef.current?.abort()
    const controller = new AbortController()
    abortRef.current = controller
    const timer = setTimeout(() => controller.abort("timeout"), CLIENT_TIMEOUT_MS)
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt }),
        signal: controller.signal,
      })
      if (!res.ok) {
        setState({ error: await readError(res) })
        return
      }
      const data = await res.json().catch(() => null) as { code?: unknown } | null
      if (!data || typeof data.code !== "string" || !data.code.trim()) {
        setState({ error: { code: "empty_output", message: "Response had no code field", retryable: true } })
        return
      }
      setState({ code: data.code })
    } catch (err) {
      if (controller.signal.aborted) {
        if (controller.signal.reason === "timeout") {
          setState({ error: { code: "timeout", message: `No response after ${CLIENT_TIMEOUT_MS / 1000}s`, retryable: true } })
        }
        return
      }
      const isNetwork = err instanceof TypeError
      setState({
        error: {
          code: isNetwork ? "network" : "unknown",
          message: err instanceof Error ? err.message : String(err),
          retryable: true,
        },
      })
    } finally {
      clearTimeout(timer)
    }
  }

  const genError = typeof state === "object" && "error" in state ? state.error : null
  const generatedCode = typeof state === "object" && "code" in state ? state.code : ""

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="mx-auto max-w-screen-xl px-4">

        <header className="py-4">
          <Button variant="ghost" nativeButton={false} render={<a href="/" />}>
            <ArrowLeft size={16} />
            Back
          </Button>
        </header>

        <main className="pb-16">
          <div className="max-w-2xl mx-auto space-y-8">

            <section className="text-center space-y-3">
              <h1 className="text-3xl sm:text-4xl font-bold tracking-tight">
                What do you want to build today?
              </h1>
              <p>
                Describe a UI and the HAX ecosystem will generate, validate and render a live demo.
              </p>
            </section>

            <Tabs defaultValue="tsx">
              <TabsList className="mx-auto">
                <TabsTrigger value="tsx">TSX (code)</TabsTrigger>
                <TabsTrigger value="a2ui">a2ui (JSON)</TabsTrigger>
              </TabsList>

              <TabsContent value="a2ui" className="rounded-md pt-6 focus-visible:ring-2 focus-visible:ring-ring">
                <A2uiPanel />
              </TabsContent>

              <TabsContent value="tsx" className="space-y-8 rounded-md pt-6 focus-visible:ring-2 focus-visible:ring-ring">
            <section aria-label="Build prompt">
              <div className="space-y-3">
                <Textarea
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="e.g. A data table showing monthly revenue by region with a CSV export button"
                  className="min-h-32 resize-none"
                  aria-label="Describe the UI you want to build"
                />
                <Button
                  className="w-full"
                  onClick={handleGenerate}
                  disabled={state === "loading" || !prompt.trim()}
                >
                  {state === "loading" ? (
                    <>
                      <span aria-hidden="true"><Loader2 size={16} className="animate-spin" /></span>
                      Generating…
                    </>
                  ) : (
                    <>
                      <span aria-hidden="true"><Sparkles size={16} /></span>
                      Generate demo
                    </>
                  )}
                </Button>
                <p className="text-xs text-center text-muted-foreground">
                  Gate 1 (lint) and Gates 2–3 (build + Playwright) run locally via{" "}
                  <code className="font-mono">pnpm validate</code>.
                </p>
              </div>
            </section>

            <section aria-label="Demo output">
              {state === "idle" && (
                <Card>
                  <CardContent className="flex flex-col items-center justify-center gap-3 py-16 text-center">
                    <span aria-hidden="true">
                      <Sparkles size={32} />
                    </span>
                    <p className="text-sm text-muted-foreground">
                      Your generated demo will appear here.
                    </p>
                  </CardContent>
                </Card>
              )}

              {state === "loading" && (
                <Card>
                  <CardContent className="flex flex-col items-center justify-center gap-3 py-16 text-center">
                    <span aria-hidden="true">
                      <Loader2 size={32} className="animate-spin" />
                    </span>
                    <p className="text-sm text-muted-foreground">Generating your UI…</p>
                  </CardContent>
                </Card>
              )}

              {genError && (
                <ErrorAlert
                  title={ERROR_COPY[genError.code].title}
                  hint={ERROR_COPY[genError.code].hint}
                  details={genError.message}
                  code={genError.code}
                  onRetry={genError.retryable ? handleGenerate : undefined}
                />
              )}

              {hasCode && (
                <div className="space-y-3">
                  {previewError && (
                    <ErrorAlert
                      title={PREVIEW_ERROR_COPY[previewError.stage].title}
                      hint={PREVIEW_ERROR_COPY[previewError.stage].hint}
                      details={`${previewError.message}\n\n--- generated code ---\n${generatedCode}`}
                      onRetry={handleGenerate}
                      retryLabel="Regenerate"
                    />
                  )}
                  <div className="rounded-lg border border-border overflow-hidden">
                    <iframe
                      ref={iframeRef}
                      src="/preview"
                      title="Generated UI preview"
                      className="block h-screen w-full border-0"
                    />
                  </div>
                  <div className="mt-3 flex flex-wrap items-center gap-3">
                    <div className="flex items-center gap-1">
                      {(["default", "branded", "wireframe"] as const).map((s) => (
                        <Button
                          key={s}
                          variant={previewSkin === s ? "secondary" : "ghost"}
                          size="sm"
                          onClick={() => setPreviewSkin(s)}
                        >
                          {s.charAt(0).toUpperCase() + s.slice(1)}
                        </Button>
                      ))}
                    </div>
                    <div className="flex items-center gap-1">
                      {(["light", "dark"] as const).map((m) => (
                        <Button
                          key={m}
                          variant={previewMode === m ? "secondary" : "ghost"}
                          size="sm"
                          onClick={() => setPreviewMode(m)}
                        >
                          {m.charAt(0).toUpperCase() + m.slice(1)}
                        </Button>
                      ))}
                    </div>
                  </div>
                </div>
              )}
            </section>
              </TabsContent>
            </Tabs>

          </div>
        </main>

      </div>
    </div>
  )
}
