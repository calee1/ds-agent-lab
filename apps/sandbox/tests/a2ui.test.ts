import assert from "node:assert/strict"
import fs from "node:fs"
import path from "node:path"
import { test } from "node:test"
import { getPath, resolveText } from "../src/lib/a2ui/bindings.ts"
import type { A2uiMessage, Catalog } from "../src/lib/a2ui/types.ts"
import { parseSurface } from "../src/lib/a2ui/validate.ts"

const catalog = JSON.parse(fs.readFileSync(path.resolve(import.meta.dirname, "../public/registry/catalog.json"), "utf8")) as Catalog

const surface = (components: unknown[], data?: unknown): A2uiMessage[] => [
  { createSurface: { surfaceId: "main", catalogId: catalog.catalogId } },
  { updateComponents: { surfaceId: "main", components } },
  ...(data ? [{ updateDataModel: { surfaceId: "main", path: "/", value: data } }] : []),
]

const all14 = [
  { id: "root", component: "Card", title: "All", children: ["b", "badge", "in", "ta", "cb", "sw", "sel", "al", "tabs", "pr", "sep", "sk", "tbl"] },
  { id: "b", component: "Button", children: "Save" },
  { id: "badge", component: "Badge", children: "New", variant: "secondary" },
  { id: "in", component: "Input", "aria-label": "Name" },
  { id: "ta", component: "Textarea", "aria-label": "Notes" },
  { id: "cb", component: "Checkbox", label: "Agree" },
  { id: "sw", component: "Switch", label: "Alerts" },
  { id: "sel", component: "Select", "aria-label": "Plan", options: [{ value: "a", label: "A" }] },
  { id: "al", component: "Alert", title: "Heads up" },
  { id: "tabs", component: "Tabs", tabs: [{ value: "x", label: "X", children: ["inner"] }, { value: "y", label: "Y" }] },
  { id: "inner", component: "Button", children: "Cancel", variant: "outline" },
  { id: "pr", component: "Progress", value: 40 },
  { id: "sep", component: "Separator" },
  { id: "sk", component: "Skeleton" },
  { id: "tbl", component: "Table", columns: [{ id: "n", header: "Name" }], rows: { "@path": "/rows" } },
]

test("a surface using all 14 catalog components is valid", () => {
  const { surface: s, issues } = parseSurface(surface(all14, { rows: [{ n: "Ada" }] }), catalog)
  assert.deepEqual(issues, [])
  assert.equal(s?.components.length, all14.length)
  assert.deepEqual(new Set(all14.map((c) => c.component)), new Set(Object.keys(catalog.components)))
})

test("flags unknown components, missing required props, bad enums and dangling children", () => {
  const { issues } = parseSurface(
    surface([
      { id: "root", component: "Card", children: ["x", "ghost"] },
      { id: "x", component: "Carousel" },
      { id: "b", component: "Button" },
      { id: "c", component: "Badge", children: "Hi", variant: "neon" },
    ]),
    catalog,
  )
  assert.ok(issues.some((i) => i.includes('"Carousel" is not in the catalog')))
  assert.ok(issues.some((i) => i.includes('Button is missing required "children"')))
  assert.ok(issues.some((i) => i.includes('variant "neon"')))
  assert.ok(issues.some((i) => i.includes('child "ghost" does not exist')))
})

test("flags a wrong catalogId and more than one primary Button (DR-0012)", () => {
  const msgs = surface([
    { id: "a", component: "Button", children: "One" },
    { id: "b", component: "Button", children: "Two", variant: "default" },
  ])
  ;(msgs[0].createSurface as { catalogId: string }).catalogId = "https://example.com/other"
  const { issues } = parseSurface(msgs, catalog)
  assert.ok(issues.some((i) => i.includes("does not match")))
  assert.ok(issues.some((i) => i.startsWith("DR-0012")))
})

test("bindings resolve @path into the data model", () => {
  const data = { user: { name: "Ada" } }
  assert.equal(getPath(data, "/user/name"), "Ada")
  assert.equal(resolveText({ "@path": "/user/name" }, data), "Ada")
  assert.equal(resolveText("literal", data), "literal")
  assert.equal(resolveText({ "@path": "/missing" }, data), "")
})
