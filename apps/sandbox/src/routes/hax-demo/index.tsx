import { useEffect, useRef, useState } from "react"
import { Sparkles, ArrowLeft, Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { Textarea } from "@/components/ui/textarea"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { A2uiPanel } from "./A2uiPanel"

type GenState = "idle" | "loading" | { code: string } | { error: string }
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
  const iframeRef = useRef<HTMLIFrameElement>(null)

  function postCode(code: string) {
    iframeRef.current?.contentWindow?.postMessage({ type: "render", code }, "*")
  }

  function postSkin(skin: Skin, mode: Mode) {
    iframeRef.current?.contentWindow?.postMessage({ type: "skin-change", skin, mode }, "*")
  }

  // Listen for preview-ready so we send code after the iframe's message listener is live
  useEffect(() => {
    function handlePreviewReady(event: MessageEvent) {
      if ((event.data as { type?: string })?.type !== "preview-ready") return
      if (typeof state === "object" && "code" in state) {
        postCode((state as { code: string }).code)
        postSkin(previewSkin, previewMode)
      }
    }
    window.addEventListener("message", handlePreviewReady)
    return () => window.removeEventListener("message", handlePreviewReady)
  }, [state, previewSkin, previewMode])

  // Keep preview skin in sync when it changes
  const hasCode = typeof state === "object" && "code" in state
  useEffect(() => {
    if (hasCode) postSkin(previewSkin, previewMode)
  }, [previewSkin, previewMode, hasCode])

  async function handleGenerate() {
    if (!prompt.trim() || state === "loading") return
    setState("loading")
    try {
      const res = await fetch("/api/generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ prompt }),
      })
      if (!res.ok) throw new Error(await res.text())
      const { code } = await res.json() as { code: string }
      setState({ code })
    } catch (err) {
      setState({ error: (err as Error).message })
    }
  }

  const hasError = typeof state === "object" && "error" in state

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
              <TabsList variant="line" className="mx-auto">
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

              {hasError && (
                <Card>
                  <CardContent className="flex flex-col gap-3 py-6">
                    <Badge variant="destructive" className="w-fit">Generation failed</Badge>
                    <p className="text-sm text-muted-foreground font-mono">
                      {(state as { error: string }).error}
                    </p>
                  </CardContent>
                </Card>
              )}

              {hasCode && (
                <div>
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
