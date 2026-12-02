import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"

export type Skin = "default" | "branded" | "wireframe"
export type Mode = "light" | "dark"

// Typeface each skin applies (see src/styles/skins/*.css and foundations.css)
export const SKIN_FONTS: Record<Skin, string> = {
  default: "Geist Variable",
  branded: "Nunito Variable",
  wireframe: "Patrick Hand",
}

/**
 * Pill-shaped skin + mode switcher. Controlled: it only calls the setters,
 * so each page decides what a switch does (whole page, iframe, nested preview).
 */
export function SkinSwitcher({
  skin, setSkin, mode, setMode, label = "Skin switcher",
}: {
  skin: Skin; setSkin: (s: Skin) => void
  mode: Mode; setMode: (m: Mode) => void
  label?: string
}) {
  const option = (text: string, active: boolean, onClick: () => void) => (
    <Button size="xs" variant={active ? "secondary" : "ghost"} aria-pressed={active} onClick={onClick}>
      {text}
    </Button>
  )
  const sep = <Separator orientation="vertical" className="h-4" />

  return (
    <div role="group" aria-label={label} className="flex flex-wrap items-center gap-1 rounded-lg border border-border bg-card px-2 py-1 text-xs text-foreground">
      {option("Branded", skin === "branded", () => setSkin("branded"))}
      {option("light", skin === "branded" && mode === "light", () => { setSkin("branded"); setMode("light") })}
      {option("dark", skin === "branded" && mode === "dark", () => { setSkin("branded"); setMode("dark") })}
      {sep}
      {option("Basic", skin === "default", () => setSkin("default"))}
      {option("light", skin === "default" && mode === "light", () => { setSkin("default"); setMode("light") })}
      {option("dark", skin === "default" && mode === "dark", () => { setSkin("default"); setMode("dark") })}
      {sep}
      {/* Wireframe has no dark palette, so drop a leftover .dark (it would switch on dark: utilities) */}
      {option("Wireframe", skin === "wireframe", () => { setSkin("wireframe"); setMode("light") })}
    </div>
  )
}
