import { StrictMode, useEffect, useReducer, useState } from "react"
import { createRoot } from "react-dom/client"
import { A2uiSurface, type ReactCatalogComponent } from "@a2ui/react"
import { renderMarkdown } from "@a2ui/markdown-it"
import { MessageProcessor, basicCatalog, injectBasicCatalogStyles, setMarkdownRenderer } from "@a2ui/web_core/v1_0"
import { showcaseMessages } from "./showcase"
import "./brand.css"

type Messages = Parameters<MessageProcessor<ReactCatalogComponent>["processMessages"]>[0]

injectBasicCatalogStyles()
setMarkdownRenderer(renderMarkdown)

/**
 * Sketch of the MCP Apps bridge. The host sends tool results to this iframe over postMessage
 * (JSON-RPC). Here a tool is assumed to return its A2UI messages in structuredContent.a2ui.
 * A production app would use the official MCP Apps SDK instead of this hand-rolled listener.
 */
function onToolResult(handler: (messages: Messages) => void) {
  const listener = (event: MessageEvent) => {
    const msg = event.data
    if (msg?.jsonrpc === "2.0" && msg.method === "ui/notifications/tool-result") {
      const a2ui = msg.params?.structuredContent?.a2ui
      if (Array.isArray(a2ui)) handler(a2ui)
    }
  }
  window.addEventListener("message", listener)
  return () => window.removeEventListener("message", listener)
}

function App() {
  const [, rerender] = useReducer((n: number) => n + 1, 0)
  const [lastAction, setLastAction] = useState<string>()
  const [processor] = useState(
    () =>
      new MessageProcessor<ReactCatalogComponent>([basicCatalog], (action) => {
        setLastAction(action.name)
        // In an MCP App, forward the action to the host here so the agent can respond.
        window.parent?.postMessage({ jsonrpc: "2.0", method: "a2ui/action", params: action }, "*")
      }),
  )

  useEffect(() => {
    // Standalone preview: no host, so show the showcase. Inside a host, tool results replace it.
    processor.processMessages(showcaseMessages() as Messages)
    rerender()
    return onToolResult((messages) => {
      processor.processMessages(messages)
      rerender()
    })
  }, [processor])

  const surfaces = [...processor.getSurfaces().values()]
  return (
    <main className="brand-a2ui a2ui-light">
      {surfaces.map((surface) => (
        <A2uiSurface key={surface.id} surface={surface} />
      ))}
      <p role="status" style={{ fontSize: 12, opacity: 0.7 }}>
        {lastAction ? `Action sent to host: ${lastAction}` : "Actions are sent to the host via postMessage."}
      </p>
    </main>
  )
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
)
