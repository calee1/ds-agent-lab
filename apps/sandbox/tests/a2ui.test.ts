import assert from "node:assert/strict"
import { test } from "node:test"
import { AgentToRendererMessageSchema, MessageProcessor, basicCatalog } from "@a2ui/web_core/v1_0"
import { ACTION_AGAIN, ACTION_GO, CATALOG_ID, SILLY_REPLIES, buildSillyMessages, sillyReply } from "../src/lib/a2ui/silly.ts"

test("uses the official v1.0 basic catalog id", () => {
  assert.equal(CATALOG_ID, basicCatalog.id)
})

test("the official processor accepts every canned reply", () => {
  const processor = new MessageProcessor([basicCatalog], () => {})
  SILLY_REPLIES.forEach((reply, i) => {
    const id = `silly_${i + 1}`
    const messages = buildSillyMessages(id, reply)
    for (const m of messages) assert.ok(AgentToRendererMessageSchema.safeParse(m).success)
    processor.processMessages(messages as Parameters<typeof processor.processMessages>[0])
    const surface = processor.getSurfaces().get(id)
    assert.ok(surface, `surface ${id} exists`)
    assert.ok(surface.componentsModel.get("root"), "has a root component")
    const json = JSON.stringify(messages)
    assert.ok(!/"(theme|style|className)"/.test(json), "carries no styling")
    assert.ok(json.includes(ACTION_GO) && json.includes(ACTION_AGAIN))
  })
})

test("the official v1.0 schema rejects theme in createSurface", () => {
  const bad = { version: "1.0", createSurface: { surfaceId: "bad", catalogId: CATALOG_ID, theme: { primaryColor: "#f00" } } }
  assert.equal(AgentToRendererMessageSchema.safeParse(bad).success, false)
})

test("replies loop", () => {
  assert.equal(sillyReply(SILLY_REPLIES.length), SILLY_REPLIES[0])
})
