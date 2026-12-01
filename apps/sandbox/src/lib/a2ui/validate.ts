import type { A2uiComponent, A2uiMessage, A2uiSurface, Catalog } from "./types.ts"

export type ParseResult = { surface: A2uiSurface | null; issues: string[] }

export function childIds(c: A2uiComponent): unknown[] {
  const own = Array.isArray(c.children) ? c.children : []
  const tabs = Array.isArray(c.tabs) ? c.tabs.flatMap((t) => (Array.isArray((t as { children?: unknown }).children) ? (t as { children: unknown[] }).children : [])) : []
  return [...own, ...tabs]
}

function checkComponent(c: A2uiComponent, catalog: Catalog, where: string, issues: string[]) {
  const schema = catalog.components[c.component]
  if (!schema) {
    issues.push(`${where}: "${c.component}" is not in the catalog`)
    return
  }
  for (const req of schema.required ?? []) {
    if (c[req] === undefined) issues.push(`${where}: ${c.component} is missing required "${req}"`)
  }
  for (const [prop, propSchema] of Object.entries(schema.properties ?? {})) {
    const v = c[prop]
    if (propSchema.enum && typeof v === "string" && !propSchema.enum.includes(v)) {
      issues.push(`${where}: ${c.component}.${prop} "${v}" is not one of ${propSchema.enum.join(", ")}`)
    }
  }
}

export function parseSurface(messages: A2uiMessage[], catalog: Catalog): ParseResult {
  const issues: string[] = []
  let surface: A2uiSurface | null = null

  for (const [i, msg] of messages.entries()) {
    if ("createSurface" in msg) {
      const cs = msg.createSurface as { surfaceId?: string; catalogId?: string }
      if (cs.catalogId !== catalog.catalogId) issues.push(`message ${i}: catalogId "${cs.catalogId}" does not match "${catalog.catalogId}"`)
      surface = { surfaceId: cs.surfaceId ?? "main", catalogId: cs.catalogId, components: [], data: {} }
    } else if ("updateComponents" in msg) {
      if (!surface) issues.push(`message ${i}: updateComponents before createSurface`)
      const list = (msg.updateComponents as { components?: unknown }).components
      if (!Array.isArray(list)) issues.push(`message ${i}: updateComponents.components must be an array`)
      else surface?.components.push(...(list as A2uiComponent[]))
    } else if ("updateDataModel" in msg) {
      const { path = "/", value } = msg.updateDataModel as { path?: string; value?: unknown }
      if (surface && path === "/" && value && typeof value === "object") surface.data = value as Record<string, unknown>
      else if (surface) issues.push(`message ${i}: only updateDataModel at path "/" is supported`)
    } else {
      issues.push(`message ${i}: unknown message type ${Object.keys(msg).join(", ")}`)
    }
  }

  if (!surface) return { surface, issues: [...issues, "no createSurface message"] }

  const ids = new Set<string>()
  for (const c of surface.components) {
    if (typeof c.id !== "string") issues.push(`component without a string id (${c.component})`)
    else if (ids.has(c.id)) issues.push(`duplicate id "${c.id}"`)
    else ids.add(c.id)
  }

  const visit = (c: A2uiComponent, where: string) => {
    checkComponent(c, catalog, where, issues)
    for (const child of childIds(c)) {
      if (typeof child === "string") {
        if (!ids.has(child)) issues.push(`${where}: child "${child}" does not exist`)
      } else if (child && typeof child === "object") {
        visit(child as A2uiComponent, `${where} > inline ${(child as A2uiComponent).component}`)
      }
    }
  }
  for (const c of surface.components) visit(c, `"${c.id}"`)

  const primaries = surface.components.filter((c) => c.component === "Button" && (c.variant ?? "default") === "default").length
  if (primaries > 1) issues.push(`DR-0012: ${primaries} primary (default) Buttons; only one is allowed`)

  return { surface, issues }
}
