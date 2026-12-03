import { useEffect, useRef, useState, type FormEvent, type KeyboardEvent, type RefObject } from "react"
import { ArrowUp, ChevronDown, Loader2 } from "lucide-react"
import { Bubble, BubbleContent } from "@/components/ui/bubble"
import { Button } from "@/components/ui/button"
import { CodeBlock, CodeBlockContent } from "@/components/ui/code-block"
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible"
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog"
import { Message, MessageContent } from "@/components/ui/message"
import { Textarea } from "@/components/ui/textarea"
import { A2uiSurface, createA2uiSession } from "@/lib/a2ui/session"
import { ACTION_AGAIN, ACTION_GO, buildSillyMessages, sillyReply } from "@/lib/a2ui/silly"
import "./a2ui-chat.css"
import "./a2ui-skin.css"
import skinCss from "./a2ui-skin.css?raw"

const THINKING_MS = 900
const SUGGESTIONS = ["How do I center a div?", "What should I have for lunch?", "Is my button round enough?"]

/** The panel opens below the fold on the latest turn, so bring its trigger to the top once it has laid out. */
function revealPanel(target: EventTarget | null) {
  const trigger = target instanceof Element ? target.closest("button") : null
  setTimeout(() => trigger?.scrollIntoView({ block: "start" }), 50)
}

type Turn = { id: number; role: "user"; text: string } | { id: number; role: "assistant"; text: string; surfaceId: string; json: string }

function Chat({ onClose, composerRef }: { onClose: () => void; composerRef: RefObject<HTMLTextAreaElement | null> }) {
  const [turns, setTurns] = useState<Turn[]>([])
  const [draft, setDraft] = useState("")
  const [thinking, setThinking] = useState(false)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const replies = useRef(0)
  const nextId = useRef(0)
  const scrollRef = useRef<HTMLDivElement>(null)
  const contentRef = useRef<HTMLDivElement>(null)
  const handleAction = useRef<(name: string) => void>(() => {})
  const [processor] = useState(() => createA2uiSession((name) => handleAction.current(name)))

  function ask(question: string) {
    const text = question.trim()
    if (!text || thinking) return
    setTurns((prev) => [...prev, { id: nextId.current++, role: "user", text }])
    setDraft("")
    setThinking(true)
    composerRef.current?.focus()
    timer.current = setTimeout(() => {
      const reply = sillyReply(replies.current++)
      const surfaceId = `silly_${replies.current}`
      const messages = buildSillyMessages(surfaceId, reply)
      processor.processMessages(messages as Parameters<typeof processor.processMessages>[0])
      setTurns((prev) => [...prev, { id: nextId.current++, role: "assistant", text: reply.reply, surfaceId, json: JSON.stringify(messages, null, 2) }])
      setThinking(false)
    }, THINKING_MS)
  }

  useEffect(() => {
    handleAction.current = (name) => {
      if (name === ACTION_GO) onClose()
      if (name === ACTION_AGAIN) ask("Sillier, please")
    }
  })

  useEffect(() => () => clearTimeout(timer.current), [])
  // A2UI elements render after React commits, so follow the latest turn until its surface has settled.
  useEffect(() => {
    const scroller = scrollRef.current
    const content = contentRef.current
    if (!scroller || !content) return
    const toEnd = () => { scroller.scrollTop = scroller.scrollHeight }
    toEnd()
    const observer = new ResizeObserver(toEnd)
    observer.observe(content)
    const settle = setTimeout(() => observer.disconnect(), 500)
    return () => {
      clearTimeout(settle)
      observer.disconnect()
    }
  }, [turns, thinking])

  function submit(e: FormEvent) {
    e.preventDefault()
    ask(draft)
  }

  function onKeyDown(e: KeyboardEvent) {
    if (e.key !== "Enter" || e.shiftKey || e.nativeEvent.isComposing) return
    e.preventDefault()
    ask(draft)
  }

  return (
    <>
      <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto px-4 py-6">
        <div ref={contentRef} className="mx-auto flex max-w-2xl flex-col gap-6">
          {turns.length === 0 && (
            <div className="flex flex-col items-center gap-6 py-12 text-center">
              <p className="font-serif text-3xl">What's on your mind?</p>
              <div className="flex flex-wrap justify-center gap-2">
                {SUGGESTIONS.map((s) => (
                  <Button key={s} variant="outline" size="sm" onClick={() => ask(s)}>{s}</Button>
                ))}
              </div>
            </div>
          )}
          <div role="log" aria-label="Conversation" className="flex flex-col gap-6">
            {turns.map((turn) => {
              if (turn.role === "user") {
                return (
                  <Message key={turn.id} align="end">
                    <MessageContent>
                      <Bubble variant="muted" align="end"><BubbleContent>{turn.text}</BubbleContent></Bubble>
                    </MessageContent>
                  </Message>
                )
              }
              const surface = processor.getSurfaces().get(turn.surfaceId)
              return (
                <Message key={turn.id}>
                  <MessageContent>
                    <p className="font-serif text-base leading-relaxed">{turn.text}</p>
                    {/* a2ui-light must share this element so A2UI's derived colors (hover etc.) recompute from the brand */}
                    <div data-skin="branded" className="hax-a2ui a2ui-light">
                      {surface && <A2uiSurface surface={surface} />}
                    </div>
                    <Collapsible onOpenChange={(open, { event }) => open && revealPanel(event.target)}>
                      <CollapsibleTrigger render={<Button variant="ghost" size="sm" />}>
                        How this is skinned
                        <ChevronDown aria-hidden="true" />
                      </CollapsibleTrigger>
                      <CollapsibleContent className="space-y-3 pt-2">
                        <p className="text-muted-foreground">The agent sends this A2UI v1.0 JSON. It has no colors or fonts:</p>
                        <CodeBlock><CodeBlockContent className="max-h-64 text-xs">{turn.json}</CodeBlockContent></CodeBlock>
                        <p className="text-muted-foreground">The host points A2UI's own variables at the HAX brand tokens:</p>
                        <CodeBlock><CodeBlockContent className="max-h-64 text-xs">{skinCss}</CodeBlockContent></CodeBlock>
                      </CollapsibleContent>
                    </Collapsible>
                  </MessageContent>
                </Message>
              )
            })}
            {thinking && (
              <p className="flex items-center gap-2 text-sm text-muted-foreground">
                <Loader2 aria-hidden="true" className="size-4 animate-spin text-primary motion-reduce:animate-none" />
                Thinking very hard…
              </p>
            )}
          </div>
        </div>
      </div>

      <div className="px-4 pt-2 pb-4">
        <form onSubmit={submit} className="mx-auto flex max-w-2xl items-end gap-2 rounded-2xl border border-border bg-card p-2 shadow-sm has-[textarea:focus-visible]:border-ring has-[textarea:focus-visible]:ring-2 has-[textarea:focus-visible]:ring-ring">
          <Textarea
            ref={composerRef}
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={onKeyDown}
            aria-label="Message"
            placeholder="Ask anything. It won't help."
            className="max-h-32 min-h-10 resize-none border-transparent bg-transparent focus-visible:border-transparent focus-visible:ring-0 dark:bg-transparent"
          />
          <Button type="submit" size="icon" className="mb-1 focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2" aria-label="Send message" disabled={thinking || !draft.trim()}>
            <ArrowUp aria-hidden="true" />
          </Button>
        </form>
        <p className="pt-2 text-center text-xs text-muted-foreground">Simulated chat. Not affiliated with Anthropic.</p>
      </div>
    </>
  )
}

export default function A2uiChatDialog({ open, onOpenChange, triggerRef }: {
  open: boolean
  onOpenChange: (open: boolean) => void
  triggerRef: RefObject<HTMLButtonElement | null>
}) {
  const composerRef = useRef<HTMLTextAreaElement>(null)
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        data-skin="chat-host"
        initialFocus={composerRef}
        finalFocus={triggerRef}
        className="flex h-dvh max-w-full flex-col gap-0 rounded-none p-0 sm:h-5/6 sm:max-w-3xl sm:rounded-xl"
      >
        <DialogHeader className="gap-1 border-b border-border px-4 py-3">
          <DialogTitle>A2UI chat demo</DialogTitle>
          <DialogDescription>A Claude-style chat showing a branded A2UI v1.0 response.</DialogDescription>
        </DialogHeader>
        {/* Unmounts with the dialog, so every open starts a fresh chat */}
        <Chat composerRef={composerRef} onClose={() => onOpenChange(false)} />
      </DialogContent>
    </Dialog>
  )
}
