import { useEffect, useState } from "react"
import { Loader2, Sparkles } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent } from "@/components/ui/card"
import { CodeBlock, CodeBlockContent } from "@/components/ui/code-block"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { A2uiRenderer } from "@/lib/a2ui/Renderer"
import type { A2uiAction, A2uiMessage, Catalog } from "@/lib/a2ui/types"
import { parseSurface } from "@/lib/a2ui/validate"

type Skin = "default" | "branded" | "wireframe"
type Mode = "light" | "dark"
type GenState = "idle" | "loading" | { messages: A2uiMessage[] } | { error: string }

const EXAMPLES = [
  { label: "Signup form", prompt: "A signup card with name, email and password inputs, a plan select (Free, Pro, Team), a terms checkbox and a create account button" },
  { label: "Order status table", prompt: "An order status card with a table of five recent orders (id, customer, total, status) bound to the data model, and a progress bar for fulfilment at 60%" },
  { label: "Settings with switches", prompt: "A settings card with tabs for Notifications and Privacy, each containing three switches, plus a save button" },
]

export function A2uiPanel() {
  const [catalog, setCatalog] = useState<Catalog | null>(null)
  const [prompt, setPrompt] = useState("")
  const [state, setState] = useState<GenState>("idle")
  const [actions, setActions] = useState<A2uiAction[]>([])
  const [skin, setSkin] = useState<Skin>("default")
  const [mode, setMode] = useState<Mode>("light")

  useEffect(() => {
    fetch("/registry/catalog.json")
      .then((r) => r.json() as Promise<Catalog>)
      .then(setCatalog)
      .catch((err: unknown) => setState({ error: `Could not load catalog: ${String(err)}` }))
  }, [])

  async function handleGenerate() {
    if (!prompt.trim() || state === "loading") return
    setState("loading")
    setActions([])
    try {
      const res = await fetch("/api/a2ui", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ prompt }) })
      if (!res.ok) throw new Error(await res.text())
      const { messages } = (await res.json()) as { messages: A2uiMessage[] }
      setState({ messages })
    } catch (err) {
      setState({ error: (err as Error).message })
    }
  }

  const messages = typeof state === "object" && "messages" in state ? state.messages : null
  const parsed = messages && catalog ? parseSurface(messages, catalog) : null

  return (
    <div className="space-y-8">
      <section aria-label="a2ui prompt" className="space-y-3">
        <div className="flex flex-wrap gap-2">
          {EXAMPLES.map((ex) => (
            <Button key={ex.label} variant="outline" size="sm" onClick={() => setPrompt(ex.prompt)}>
              {ex.label}
            </Button>
          ))}
        </div>
        <Textarea
          value={prompt}
          onChange={(e) => setPrompt(e.target.value)}
          placeholder="e.g. A feedback card with a rating select, a comments box and a submit button"
          className="min-h-32 resize-none"
          aria-label="Describe the UI the agent should emit as a2ui"
        />
        <Button variant="secondary" className="w-full" onClick={handleGenerate} disabled={state === "loading" || !prompt.trim() || !catalog}>
          {state === "loading" ? (
            <>
              <span aria-hidden="true"><Loader2 size={16} className="animate-spin" /></span>
              Generating…
            </>
          ) : (
            <>
              <span aria-hidden="true"><Sparkles size={16} /></span>
              Generate a2ui
            </>
          )}
        </Button>
        <p className="text-xs text-center text-muted-foreground">
          The agent returns JSON messages against catalog{" "}
          <code className="font-mono">{catalog?.catalogId ?? "…"}</code>. Nothing is compiled or evaluated.
        </p>
      </section>

      <section aria-label="a2ui output">
        {state === "idle" && (
          <Card>
            <CardContent className="flex flex-col items-center justify-center gap-3 py-16 text-center">
              <span aria-hidden="true"><Sparkles size={32} /></span>
              <p className="text-sm text-muted-foreground">The rendered a2ui surface will appear here.</p>
            </CardContent>
          </Card>
        )}

        {state === "loading" && (
          <Card>
            <CardContent className="flex flex-col items-center justify-center gap-3 py-16 text-center">
              <span aria-hidden="true"><Loader2 size={32} className="animate-spin" /></span>
              <p className="text-sm text-muted-foreground">Waiting for a2ui messages…</p>
            </CardContent>
          </Card>
        )}

        {typeof state === "object" && "error" in state && (
          <Card>
            <CardContent className="flex flex-col gap-3 py-6">
              <Badge variant="destructive" className="w-fit">Generation failed</Badge>
              <p className="text-sm text-muted-foreground font-mono">{state.error}</p>
            </CardContent>
          </Card>
        )}

        {messages && parsed && (
          <div className="space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              {parsed.issues.length === 0 ? (
                <Badge variant="secondary">Valid against catalog</Badge>
              ) : (
                <Badge variant="destructive">{parsed.issues.length} catalog {parsed.issues.length === 1 ? "issue" : "issues"}</Badge>
              )}
              <Badge variant="outline">{messages.length} messages</Badge>
              <Badge variant="outline">{parsed.surface?.components.length ?? 0} components</Badge>
            </div>
            {parsed.issues.length > 0 && (
              <ul className="list-disc space-y-1 ps-5 text-sm text-destructive">
                {parsed.issues.map((issue) => <li key={issue}>{issue}</li>)}
              </ul>
            )}

            <Tabs defaultValue="rendered">
              <TabsList variant="line">
                <TabsTrigger value="rendered">Rendered</TabsTrigger>
                <TabsTrigger value="json">JSON messages</TabsTrigger>
                <TabsTrigger value="actions">Actions ({actions.length})</TabsTrigger>
              </TabsList>

              <TabsContent value="rendered" className="space-y-3 rounded-md pt-2 focus-visible:ring-2 focus-visible:ring-ring">
                <div data-skin={skin} className={`rounded-lg border border-border bg-background p-4 text-foreground ${mode === "dark" ? "dark" : ""}`}>
                  {parsed.surface && <A2uiRenderer surface={parsed.surface} onAction={(a) => setActions((prev) => [a, ...prev])} />}
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <div className="flex items-center gap-1">
                    {(["default", "branded", "wireframe"] as const).map((s) => (
                      <Button key={s} variant={skin === s ? "secondary" : "ghost"} size="sm" onClick={() => setSkin(s)}>
                        {s.charAt(0).toUpperCase() + s.slice(1)}
                      </Button>
                    ))}
                  </div>
                  <div className="flex items-center gap-1">
                    {(["light", "dark"] as const).map((m) => (
                      <Button key={m} variant={mode === m ? "secondary" : "ghost"} size="sm" onClick={() => setMode(m)}>
                        {m.charAt(0).toUpperCase() + m.slice(1)}
                      </Button>
                    ))}
                  </div>
                </div>
              </TabsContent>

              <TabsContent value="json" className="rounded-md pt-2 focus-visible:ring-2 focus-visible:ring-ring">
                <CodeBlock>
                  <CodeBlockContent className="max-h-96 text-xs">{JSON.stringify(messages, null, 2)}</CodeBlockContent>
                </CodeBlock>
              </TabsContent>

              <TabsContent value="actions" className="rounded-md pt-2 focus-visible:ring-2 focus-visible:ring-ring">
                {actions.length === 0 ? (
                  <p className="text-sm text-muted-foreground">Click a button in the rendered surface. Its a2ui_action event will appear here.</p>
                ) : (
                  <CodeBlock>
                    <CodeBlockContent className="max-h-96 text-xs">{JSON.stringify(actions, null, 2)}</CodeBlockContent>
                  </CodeBlock>
                )}
              </TabsContent>
            </Tabs>
          </div>
        )}
      </section>
    </div>
  )
}
