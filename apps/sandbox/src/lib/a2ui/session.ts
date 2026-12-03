import type { ReactCatalogComponent } from "@a2ui/react"
import { renderMarkdown } from "@a2ui/markdown-it"
import { MessageProcessor, basicCatalog, injectBasicCatalogStyles, setMarkdownRenderer } from "@a2ui/web_core/v1_0"

export { A2uiSurface } from "@a2ui/react"

/** The "host" half of the demo: the official A2UI v1.0 processor and basic catalog, unmodified. */
export function createA2uiSession(onAction: (name: string) => void) {
  injectBasicCatalogStyles()
  setMarkdownRenderer(renderMarkdown)
  return new MessageProcessor<ReactCatalogComponent>([basicCatalog], (action) => onAction(action.name))
}
