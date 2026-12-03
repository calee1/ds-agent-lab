/**
 * The "agent" half of the demo: canned replies expressed as A2UI v1.0 messages.
 * The JSON holds structure, data and actions only. In v1.0 it cannot carry a theme.
 */
export const CATALOG_ID = "https://a2ui.org/specification/v1_0/catalogs/basic/catalog.json"
export const ACTION_GO = "go_to_hax"
export const ACTION_AGAIN = "another_silly"

export type SillyReply = { reply: string; title: string; body: string }

export const SILLY_REPLIES: SillyReply[] = [
  {
    reply: "Great question. I consulted a panel of three pigeons and one very confident goose. The goose did most of the talking.",
    title: "Goose verdict: honk",
    body: "Confidence: 100%. Evidence: also honk.",
  },
  {
    reply: "I've thought about this carefully, and the answer is soup. I don't know what kind. Please don't ask the soup.",
    title: "Soup, probably",
    body: "Serves 4, or one person with unresolved questions.",
  },
  {
    reply: "After a thorough analysis, I put your question in a tiny hat. It looks wonderful. It is no closer to being answered.",
    title: "Your question, now in a hat",
    body: "Hat size: small. Dignity: intact.",
  },
  {
    reply: "Short answer: yes. Long answer: yeeeeeeeeees. I can go longer, but my legal team is a raccoon and he's asleep.",
    title: "Officially yes-ish",
    body: "Approved by Gerald (raccoon), pending snacks.",
  },
  {
    reply: "I ran the numbers. They ran back. We're all a bit out of breath, so here is a card instead.",
    title: "Numbers: still at large",
    body: "Last seen: 7, behind the shed, being suspicious of 8.",
  },
]

export const sillyReply = (turn: number) => SILLY_REPLIES[turn % SILLY_REPLIES.length]

export function buildSillyMessages(surfaceId: string, { title, body }: SillyReply) {
  return [
    { version: "1.0", createSurface: { surfaceId, catalogId: CATALOG_ID } },
    {
      version: "1.0",
      updateComponents: {
        surfaceId,
        components: [
          { id: "root", component: "Card", child: "content" },
          { id: "content", component: "Column", children: ["title", "body", "actions"] },
          { id: "title", component: "Text", text: { "@path": "/title" } },
          { id: "body", component: "Text", text: { "@path": "/body" } },
          { id: "actions", component: "Row", align: "center", children: ["go", "again"] },
          { id: "go", component: "Button", variant: "primary", child: "go_label", action: { event: { name: ACTION_GO } } },
          { id: "go_label", component: "Text", text: "Go to HAX Design" },
          { id: "again", component: "Button", child: "again_label", action: { event: { name: ACTION_AGAIN } } },
          { id: "again_label", component: "Text", text: "Sillier, please" },
        ],
      },
    },
    // Text in the v1.0 basic catalog has no heading variants; emphasis is Markdown.
    { version: "1.0", updateDataModel: { surfaceId, path: "/", value: { title: `**${title}**`, body } } },
  ]
}
