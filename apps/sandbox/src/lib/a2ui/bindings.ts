export function getPath(data: unknown, path: string): unknown {
  return path
    .split("/")
    .filter(Boolean)
    .reduce<unknown>((node, key) => (node && typeof node === "object" ? (node as Record<string, unknown>)[key] : undefined), data)
}

export function isBinding(value: unknown): value is { "@path": string } {
  return !!value && typeof value === "object" && typeof (value as Record<string, unknown>)["@path"] === "string"
}

export function resolve(value: unknown, data: Record<string, unknown>): unknown {
  return isBinding(value) ? getPath(data, value["@path"]) : value
}

export function resolveText(value: unknown, data: Record<string, unknown>): string {
  const v = resolve(value, data)
  return v == null ? "" : String(v)
}
