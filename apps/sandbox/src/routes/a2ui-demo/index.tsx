import { lazy, Suspense, useEffect, useRef, useState } from "react"
import { ArrowLeft, Download, ExternalLink, MessageCircle, Play } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  CodeBlock, CodeBlockActions, CodeBlockContent, CodeBlockCopyButton, CodeBlockHeader, CodeBlockLine, CodeBlockTitle,
} from "@/components/ui/code-block"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import brandCss from "../../../examples/a2ui-mcp-app/brand.css?raw"
import showcaseTs from "../../../examples/a2ui-mcp-app/showcase.ts?raw"
import mainTsx from "../../../examples/a2ui-mcp-app/main.tsx?raw"
import indexHtml from "../../../examples/a2ui-mcp-app/index.html?raw"
import buildMjs from "../../../examples/a2ui-mcp-app/build.mjs?raw"

const A2uiChatDialog = lazy(() => import("./A2uiChatDialog"))

const RENDERER_URL = "/a2ui/renderer.html"
const MCP_URL = "https://ds-joke-mcp.vercel.app/mcp"

const SOURCE_FILES = [
  { name: "brand.css", about: "The whole skin: brand tokens, then --a2ui-* variables pointed at them.", code: brandCss },
  { name: "showcase.ts", about: "The agent side: A2UI v1.0 messages using all 18 basic-catalog components. No styling.", code: showcaseTs },
  { name: "main.tsx", about: "The host side: the official renderer, plus a sketch of the MCP Apps bridge.", code: mainTsx },
  { name: "index.html", about: "The page shell the build fills in.", code: indexHtml },
  { name: "build.mjs", about: "Bundles everything into one HTML file and links the trimmed fonts.", code: buildMjs },
]

function Source({ title, code }: { title: string; code: string }) {
  const lines = code.replace(/\n$/, "").split("\n")
  return (
    <CodeBlock>
      <CodeBlockHeader>
        <CodeBlockTitle>{title}</CodeBlockTitle>
        <CodeBlockActions>
          <CodeBlockCopyButton value={code} />
        </CodeBlockActions>
      </CodeBlockHeader>
      <CodeBlockContent className="max-h-96 rounded-b-xl text-xs outline-none focus-visible:ring-3 focus-visible:ring-ring/50" lineNumbers>
        {lines.map((line, i) => (
          <CodeBlockLine key={i}>{line}</CodeBlockLine>
        ))}
      </CodeBlockContent>
    </CodeBlock>
  )
}

export default function A2uiDemo() {
  useEffect(() => {
    const prev = document.documentElement.getAttribute("data-skin") ?? "default"
    document.documentElement.setAttribute("data-skin", "branded")
    return () => document.documentElement.setAttribute("data-skin", prev)
  }, [])

  const [chatLoaded, setChatLoaded] = useState(false)
  const [chatOpen, setChatOpen] = useState(false)
  const chatTriggerRef = useRef<HTMLButtonElement>(null)
  const [previewLoaded, setPreviewLoaded] = useState(false)
  const previewRef = useRef<HTMLIFrameElement>(null)

  // The load button disappears when the sample appears, so move focus to the sample.
  useEffect(() => {
    if (previewLoaded) previewRef.current?.focus()
  }, [previewLoaded])

  return (
    <div className="min-h-screen bg-background text-foreground">
      <div className="mx-auto max-w-screen-lg px-4">
        <header className="py-4">
          <Button variant="ghost" nativeButton={false} render={<a href="/hax-demo" />}>
            <ArrowLeft aria-hidden="true" />
            HAX demo
          </Button>
        </header>

        <main className="space-y-12 pb-16">
          <section className="space-y-3">
            <h1 className="text-3xl font-bold tracking-tight sm:text-4xl">A2UI, skinned with a lightweight layer</h1>
            <p className="max-w-2xl text-muted-foreground">
              Both demos use the official A2UI v1.0 components. The agent sends structure and data only; the host
              makes them look like the brand by pointing A2UI's <code>--a2ui-*</code> CSS variables at its design tokens.
            </p>
          </section>

          <section aria-labelledby="chat-heading" className="space-y-3">
            <h2 id="chat-heading" className="text-xl font-semibold">Chat demo</h2>
            <p className="max-w-2xl text-muted-foreground">
              A Claude-style chat that answers anything with something silly and a branded A2UI card.
            </p>
            <Button ref={chatTriggerRef} variant="outline" onClick={() => { setChatLoaded(true); setChatOpen(true) }}>
              <MessageCircle aria-hidden="true" />
              Open the chat demo
            </Button>
            {chatLoaded && (
              <Suspense fallback={null}>
                <A2uiChatDialog open={chatOpen} onOpenChange={setChatOpen} triggerRef={chatTriggerRef} />
              </Suspense>
            )}
          </section>

          <section aria-labelledby="renderer-heading" className="space-y-3">
            <h2 id="renderer-heading" className="text-xl font-semibold">Renderer sample (an MCP App file)</h2>
            <p className="max-w-2xl text-muted-foreground">
              One self-contained HTML file, the shape of an MCP App's <code>ui://</code> resource. It shows every
              component in the basic catalog, branded only through the variables in <code>brand.css</code>.
            </p>
            <div className="flex flex-wrap gap-2">
              <Button variant="outline" size="sm" nativeButton={false} render={<a href={RENDERER_URL} target="_blank" rel="noopener noreferrer" />}>
                <ExternalLink aria-hidden="true" />
                Open in a new tab
              </Button>
              <Button variant="outline" size="sm" nativeButton={false} render={<a href={RENDERER_URL} download="a2ui-renderer.html" />}>
                <Download aria-hidden="true" />
                Download HTML
              </Button>
            </div>
            {previewLoaded ? (
              <iframe
                ref={previewRef}
                src={RENDERER_URL}
                title="A2UI renderer sample"
                className="h-160 w-full rounded-xl border bg-background outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
              />
            ) : (
              // Loaded on request: the file is ~850 KB and its sample video streams from another site.
              <div className="flex h-48 flex-col items-center justify-center gap-3 rounded-xl border border-dashed p-6 text-center">
                <p className="text-sm text-muted-foreground">The live sample loads here.</p>
                <Button variant="outline" onClick={() => setPreviewLoaded(true)}>
                  <Play aria-hidden="true" />
                  Load the live sample
                </Button>
              </div>
            )}
          </section>

          <section aria-labelledby="source-heading" className="space-y-3">
            <h2 id="source-heading" className="text-xl font-semibold">Source files</h2>
            <p className="max-w-2xl text-muted-foreground">
              The files the renderer sample is built from. Copy them into your own MCP App.
            </p>
            <Tabs defaultValue={SOURCE_FILES[0].name}>
              <TabsList className="w-full justify-start overflow-x-auto">
                {SOURCE_FILES.map((f) => (
                  <TabsTrigger key={f.name} value={f.name}>{f.name}</TabsTrigger>
                ))}
              </TabsList>
              {SOURCE_FILES.map((f) => (
                <TabsContent key={f.name} value={f.name} className="space-y-2 rounded-lg outline-none focus-visible:ring-3 focus-visible:ring-ring/50">
                  <p className="text-sm text-muted-foreground">{f.about}</p>
                  <Source title={f.name} code={f.code} />
                </TabsContent>
              ))}
            </Tabs>
          </section>

          <section aria-labelledby="mcp-heading" className="space-y-3">
            <h2 id="mcp-heading" className="text-xl font-semibold">Try it in an AI host</h2>
            <p className="max-w-2xl text-muted-foreground">
              Our joke MCP server is a working MCP App: its tool returns A2UI, and its <code>ui://</code> resource
              renders it with the same brand skin.
            </p>
            <Source title="MCP server URL" code={MCP_URL} />
            <ol className="list-decimal space-y-1 ps-5 text-sm">
              <li>In Claude (or another host that supports MCP Apps), add a custom connector with this URL.</li>
              <li>Turn the connector on for your chat if your host asks.</li>
              <li>Ask for a joke. The answer comes back as a branded A2UI card.</li>
            </ol>
          </section>
        </main>
      </div>
    </div>
  )
}
