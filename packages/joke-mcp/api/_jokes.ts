/**
 * (Lives in api/ so Vercel compiles it.) Jokes expressed as A2UI v1.0 messages. Shared by the MCP server (which sends them)
 * and the ui:// app (which renders them with the branded skin).
 */
export const CATALOG_ID = "https://a2ui.org/specification/v1_0/catalogs/basic/catalog.json"
export const ACTION_REVEAL = "reveal_punchline"
export const ACTION_ANOTHER = "another_joke"

export type Joke = { setup: string; punchline: string }

export const JOKES: Joke[] = [
  { setup: "Why did the button go to therapy?", punchline: "It had too many unresolved states." },
  { setup: "Why don't design tokens ever argue?", punchline: "They always reference the same source of truth." },
  { setup: "What did the modal say to the page?", punchline: "Don't worry, I've got you covered." },
  { setup: "Why was the card so calm?", punchline: "It had plenty of padding." },
  { setup: "How does the teal skin stay so cool?", punchline: "It's oceanic. It goes with the flow." },
  { setup: "Why did the developer break up with the hex code?", punchline: "It just wasn't a semantic match." },
]

export const pickJoke = (index?: number) =>
  JOKES[index === undefined ? Math.floor(Math.random() * JOKES.length) : ((index % JOKES.length) + JOKES.length) % JOKES.length]

export function buildJokeMessages(surfaceId: string, joke: Joke, revealed = false) {
  return [
    { version: "1.0", createSurface: { surfaceId, catalogId: CATALOG_ID } },
    {
      version: "1.0",
      updateComponents: {
        surfaceId,
        components: [
          { id: "root", component: "Card", child: "content" },
          { id: "content", component: "Column", children: revealed ? ["setup", "punchline", "actions"] : ["setup", "actions"] },
          { id: "setup", component: "Text", text: { "@path": "/setup" } },
          { id: "punchline", component: "Text", text: { "@path": "/punchline" } },
          { id: "actions", component: "Row", align: "center", children: revealed ? ["another"] : ["reveal", "another"] },
          // DR-0012: one primary action per surface.
          { id: "reveal", component: "Button", variant: "primary", child: "reveal_label", action: { event: { name: ACTION_REVEAL } } },
          { id: "reveal_label", component: "Text", text: "Reveal punchline" },
          { id: "another", component: "Button", child: "another_label", action: { event: { name: ACTION_ANOTHER } } },
          { id: "another_label", component: "Text", text: "Another one" },
        ],
      },
    },
    { version: "1.0", updateDataModel: { surfaceId, path: "/", value: { setup: `**${joke.setup}**`, punchline: joke.punchline } } },
  ]
}
