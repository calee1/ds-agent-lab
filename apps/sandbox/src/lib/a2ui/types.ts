export type A2uiMessage = Record<string, unknown>

export type A2uiComponent = { id: string; component: string; [prop: string]: unknown }

export type A2uiSurface = {
  surfaceId: string
  catalogId?: string
  components: A2uiComponent[]
  data: Record<string, unknown>
}

export type A2uiAction = {
  name: string
  surfaceId: string
  sourceComponentId: string
  timestamp: string
  context: Record<string, unknown>
}

type PropSchema = { type?: string; enum?: string[] }

export type Catalog = {
  catalogId: string
  components: Record<string, { required?: string[]; properties?: Record<string, PropSchema> }>
}
