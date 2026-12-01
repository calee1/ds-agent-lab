import { Fragment, type ReactNode } from "react"
import { Alert, AlertDescription, AlertTitle } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Checkbox } from "@/components/ui/checkbox"
import { Field, FieldLabel } from "@/components/ui/field"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Progress } from "@/components/ui/progress"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Separator } from "@/components/ui/separator"
import { Skeleton } from "@/components/ui/skeleton"
import { Switch } from "@/components/ui/switch"
import { Table, TableBody, TableCaption, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Textarea } from "@/components/ui/textarea"
import { resolve, resolveText } from "./bindings.ts"
import type { A2uiAction, A2uiComponent, A2uiSurface } from "./types.ts"
import { childIds } from "./validate.ts"

type Props = { surface: A2uiSurface; onAction: (action: A2uiAction) => void }

type Variant<T extends string> = T | undefined

export function A2uiRenderer({ surface, onAction }: Props) {
  const byId = new Map(surface.components.map((c) => [c.id, c]))
  const referenced = new Set(surface.components.flatMap(childIds).filter((x): x is string => typeof x === "string"))
  const roots = surface.components.filter((c) => !referenced.has(c.id))
  const { data } = surface
  const text = (v: unknown) => resolveText(v, data)
  const domId = (c: A2uiComponent) => `a2ui-${surface.surfaceId}-${c.id}`

  const renderChild = (child: unknown, key: string | number, seen: Set<string>): ReactNode => {
    if (typeof child === "string") {
      const c = byId.get(child)
      if (!c || seen.has(child)) return null
      return <Fragment key={key}>{node(c, new Set(seen).add(child))}</Fragment>
    }
    if (child && typeof child === "object") return <Fragment key={key}>{node({ ...(child as A2uiComponent), id: `inline-${key}` }, seen)}</Fragment>
    return null
  }

  const renderChildren = (list: unknown, seen: Set<string>) =>
    Array.isArray(list) ? list.map((child, i) => renderChild(child, typeof child === "string" ? child : i, seen)) : null

  function node(c: A2uiComponent, seen: Set<string>): ReactNode {
    const id = domId(c)
    switch (c.component) {
      case "Button":
        return (
          <Button
            type="button"
            variant={c.variant as Variant<"default" | "outline" | "secondary" | "ghost" | "destructive" | "link">}
            size={c.size as Variant<"default" | "sm" | "lg" | "xs" | "icon" | "icon-sm" | "icon-lg" | "icon-xs">}
            disabled={!!c.disabled}
            aria-label={c["aria-label"] as string | undefined}
            onClick={() =>
              onAction({ name: "click", surfaceId: surface.surfaceId, sourceComponentId: c.id, timestamp: new Date().toISOString(), context: { label: text(c.children) } })
            }
          >
            {text(c.children)}
          </Button>
        )
      case "Badge":
        return <Badge variant={c.variant as Variant<"default" | "secondary" | "outline" | "destructive">}>{text(c.children)}</Badge>
      case "Input":
        return (
          <Field>
            <FieldLabel htmlFor={id}>{(c["aria-label"] as string) ?? text(c.placeholder)}</FieldLabel>
            <Input id={id} type={(c.type as string) ?? "text"} placeholder={text(c.placeholder)} defaultValue={text(c.value)} disabled={!!c.disabled} />
          </Field>
        )
      case "Textarea":
        return (
          <Field>
            <FieldLabel htmlFor={id}>{(c["aria-label"] as string) ?? text(c.placeholder)}</FieldLabel>
            <Textarea id={id} rows={(c.rows as number) ?? 4} placeholder={text(c.placeholder)} defaultValue={text(c.value)} disabled={!!c.disabled} />
          </Field>
        )
      case "Checkbox":
      case "Switch": {
        const Control = c.component === "Checkbox" ? Checkbox : Switch
        return (
          <div className="flex items-center gap-2">
            <Control id={id} defaultChecked={!!c.checked} disabled={!!c.disabled} />
            <Label htmlFor={id}>{text(c.label)}</Label>
          </div>
        )
      }
      case "Select": {
        const options = Array.isArray(c.options) ? (c.options as { value: string; label: unknown }[]) : []
        const items = options.map((o) => ({ value: o.value, label: text(o.label) }))
        const value = text(c.value)
        return (
          <Field>
            <FieldLabel htmlFor={id}>{(c["aria-label"] as string) ?? text(c.placeholder)}</FieldLabel>
            <Select items={items} defaultValue={value || null} disabled={!!c.disabled}>
              <SelectTrigger id={id} className="w-full">
                <SelectValue placeholder={text(c.placeholder)} />
              </SelectTrigger>
              <SelectContent>
                {items.map((o) => (
                  <SelectItem key={o.value} value={o.value}>
                    {o.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </Field>
        )
      }
      case "Alert":
        return (
          <Alert variant={c.variant as Variant<"default" | "destructive">}>
            <AlertTitle>{text(c.title)}</AlertTitle>
            {c.description !== undefined && <AlertDescription>{text(c.description)}</AlertDescription>}
          </Alert>
        )
      case "Card":
        return (
          <Card>
            {(c.title !== undefined || c.description !== undefined) && (
              <CardHeader>
                {c.title !== undefined && <CardTitle>{text(c.title)}</CardTitle>}
                {c.description !== undefined && <CardDescription>{text(c.description)}</CardDescription>}
              </CardHeader>
            )}
            <CardContent className="flex flex-col gap-4">{renderChildren(c.children, seen)}</CardContent>
          </Card>
        )
      case "Tabs": {
        const tabs = Array.isArray(c.tabs) ? (c.tabs as { value: string; label: unknown; children?: unknown[] }[]) : []
        return (
          <Tabs defaultValue={(c.value as string) ?? tabs[0]?.value}>
            <TabsList>
              {tabs.map((t) => (
                <TabsTrigger key={t.value} value={t.value}>
                  {text(t.label)}
                </TabsTrigger>
              ))}
            </TabsList>
            {tabs.map((t) => (
              <TabsContent key={t.value} value={t.value} className="flex flex-col gap-4 pt-2">
                {renderChildren(t.children, seen)}
              </TabsContent>
            ))}
          </Tabs>
        )
      }
      case "Progress":
        return <Progress value={Number(resolve(c.value, data)) || 0} aria-label={(c["aria-label"] as string) ?? "Progress"} />
      case "Separator":
        return <Separator orientation={(c.orientation as "horizontal" | "vertical") ?? "horizontal"} />
      case "Skeleton":
        return <Skeleton className="h-4 w-full" />
      case "Table": {
        const columns = Array.isArray(c.columns) ? (c.columns as { id: string; header: unknown }[]) : []
        const rowsValue = resolve(c.rows, data)
        const rows = Array.isArray(rowsValue) ? (rowsValue as Record<string, unknown>[]) : []
        return (
          <Table>
            {c.caption !== undefined && <TableCaption>{text(c.caption)}</TableCaption>}
            <TableHeader>
              <TableRow>
                {columns.map((col) => (
                  <TableHead key={col.id}>{text(col.header)}</TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map((row, i) => (
                <TableRow key={i}>
                  {columns.map((col) => (
                    <TableCell key={col.id}>{text(row[col.id])}</TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )
      }
      default:
        return <Badge variant="destructive">Unknown component: {c.component}</Badge>
    }
  }

  return <div className="flex flex-col gap-4">{roots.map((c) => <Fragment key={c.id}>{node(c, new Set([c.id]))}</Fragment>)}</div>
}
