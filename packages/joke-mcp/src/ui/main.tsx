import { StrictMode, useEffect, useRef, useState } from "react"
import { createRoot } from "react-dom/client"
import { App } from "@modelcontextprotocol/ext-apps"
import { A2uiSurface, type ReactCatalogComponent } from "@a2ui/react"
import { renderMarkdown } from "@a2ui/markdown-it"
import { MessageProcessor, basicCatalog, injectBasicCatalogStyles, setMarkdownRenderer } from "@a2ui/web_core/v1_0"
import { ACTION_ANOTHER, ACTION_REVEAL, buildJokeMessages, pickJoke, type Joke } from "../../api/_jokes.ts"
import "./skin.css"

type JokePayload = { joke: Joke; a2ui: unknown[] }

injectBasicCatalogStyles()
setMarkdownRenderer(renderMarkdown)
const app = new App({ name: "joke-card", version: "0.1.0" })
// Opened directly (no host iframe parent): preview with local jokes instead of the MCP bridge.
const standalone = window.parent === window
const localJoke = (): JokePayload => { const joke = pickJoke(); return { joke, a2ui: buildJokeMessages("joke", joke) } }

function JokeCard() {
  const [dark, setDark] = useState(false)
  const [turn, setTurn] = useState(0)
  const joke = useRef<Joke | null>(null)
  const onAction = useRef<(name: string) => void>(() => {})
  const [processor, setProcessor] = useState(() => new MessageProcessor<ReactCatalogComponent>([basicCatalog], (a) => onAction.current(a.name)))

  // A fresh processor per render of the card keeps createSurface idempotent.
  function show(messages: unknown[]) {
    const next = new MessageProcessor<ReactCatalogComponent>([basicCatalog], (a) => onAction.current(a.name))
    next.processMessages(messages as Parameters<typeof next.processMessages>[0])
    setProcessor(next)
    setTurn((t) => t + 1)
  }

  function load(payload: JokePayload | undefined) {
    if (!payload?.joke) return
    joke.current = payload.joke
    show(payload.a2ui)
  }

  useEffect(() => {
    onAction.current = async (name) => {
      if (name === ACTION_REVEAL && joke.current) show(buildJokeMessages("joke", joke.current, true))
      if (name === ACTION_ANOTHER) {
        if (standalone) return load(localJoke())
        const result = await app.callServerTool({ name: "next_joke", arguments: {} })
        load(result.structuredContent as JokePayload | undefined)
      }
    }
  })

  useEffect(() => {
    if (standalone) {
      setDark(new URLSearchParams(location.search).get("theme") === "dark")
      return load(localJoke())
    }
    app.ontoolresult = (params) => load(params.structuredContent as JokePayload | undefined)
    app.onhostcontextchanged = (ctx) => { if (ctx.theme) setDark(ctx.theme === "dark") }
    app.connect().then(() => setDark(app.getHostContext()?.theme === "dark"))
  }, [])

  const surface = processor.getSurfaces().get("joke")
  return (
    <div data-skin="branded" className={`hax-a2ui ${dark ? "dark a2ui-dark" : "a2ui-light"}`}>
      {surface ? <A2uiSurface key={turn} surface={surface} /> : <p style={{ fontFamily: "var(--font-sans)" }}>Warming up a joke…</p>}
    </div>
  )
}

createRoot(document.getElementById("root")!).render(<StrictMode><JokeCard /></StrictMode>)
