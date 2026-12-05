/**
 * A sample agent response that uses all 18 components of the A2UI v1.0 basic catalog.
 * Structure, data and actions only: no styling, no theme.
 */
export const CATALOG_ID = "https://a2ui.org/specification/v1_0/catalogs/basic/catalog.json"

const IMAGE =
  "data:image/svg+xml;utf8," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 160"><rect width="320" height="160" fill="#0f766e"/><circle cx="250" cy="40" r="22" fill="#a7f3d0"/><path d="M0 160 L90 70 L150 125 L210 85 L320 160Z" fill="#134e4a"/></svg>`,
  )

const text = (id: string, value: unknown, variant?: "caption") => ({ id, component: "Text", text: value, ...(variant && { variant }) })
const button = (id: string, label: string, name: string, variant?: "primary" | "borderless") => [
  { id, component: "Button", child: `${id}_label`, action: { event: { name } }, ...(variant && { variant }) },
  text(`${id}_label`, label),
]

export function showcaseMessages(surfaceId = "showcase") {
  return [
    { version: "1.0", createSurface: { surfaceId, catalogId: CATALOG_ID } },
    {
      version: "1.0",
      updateComponents: {
        surfaceId,
        components: [
          // Layout: Card > Column, with Tabs splitting the catalog into three groups
          { id: "root", component: "Card", child: "page" },
          { id: "page", component: "Column", children: ["header", "header_divider", "tabs"] },
          { id: "header", component: "Row", align: "center", children: ["header_icon", "header_text"] },
          { id: "header_icon", component: "Icon", name: "star" },
          { id: "header_text", component: "Column", weight: 1, children: ["title", "subtitle"] },
          text("title", { "@path": "/title" }),
          text("subtitle", "Every component in the A2UI v1.0 basic catalog, skinned only with --a2ui-* variables.", "caption"),
          { id: "header_divider", component: "Divider" },
          {
            id: "tabs",
            component: "Tabs",
            tabs: [
              { title: "Display", child: "display_tab" },
              { title: "Inputs", child: "inputs_tab" },
              { title: "Layout", child: "layout_tab" },
            ],
          },

          // Display: Text, Image, Icon, Video, AudioPlayer
          { id: "display_tab", component: "Column", children: ["body", "image", "icons", "video", "audio"] },
          text("body", "**Text** supports simple Markdown: *emphasis*, **bold** and lists."),
          { id: "image", component: "Image", url: IMAGE, description: "Teal mountains under a pale sun", fit: "cover", variant: "smallFeature" },
          { id: "icons", component: "Row", align: "center", children: ["i1", "i2", "i3", "i4", "i5", "icons_caption"] },
          { id: "i1", component: "Icon", name: "home" },
          { id: "i2", component: "Icon", name: "search" },
          { id: "i3", component: "Icon", name: "favorite" },
          { id: "i4", component: "Icon", name: "settings" },
          { id: "i5", component: "Icon", name: "notifications" },
          text("icons_caption", "Icon", "caption"),
          {
            id: "video",
            component: "Video",
            url: "https://interactive-examples.mdn.mozilla.net/media/cc0-videos/flower.mp4",
            posterUrl: IMAGE,
          },
          {
            id: "audio",
            component: "AudioPlayer",
            url: "https://interactive-examples.mdn.mozilla.net/media/cc0-audio/t-rex-roar.mp3",
            description: "A short sample clip",
          },

          // Inputs: TextField, CheckBox, ChoicePicker, Slider, DateTimeInput, Button (3 variants)
          {
            id: "inputs_tab",
            component: "Column",
            children: ["name", "notes", "subscribe", "channels", "budget", "launch", "buttons"],
          },
          { id: "name", component: "TextField", label: "Campaign name", value: { "@path": "/form/name" }, placeholder: "Spring launch" },
          { id: "notes", component: "TextField", label: "Notes", value: { "@path": "/form/notes" }, variant: "longText" },
          { id: "subscribe", component: "CheckBox", label: "Email me daily results", value: { "@path": "/form/subscribe" } },
          {
            id: "channels",
            component: "ChoicePicker",
            label: "Channels",
            variant: "multipleSelection",
            displayStyle: "chips",
            options: [
              { label: "Search", value: "search" },
              { label: "Social", value: "social" },
              { label: "Video", value: "video" },
              { label: "Display", value: "display" },
            ],
            value: { "@path": "/form/channels" },
          },
          { id: "budget", component: "Slider", label: "Daily budget", min: 0, max: 1000, steps: 20, value: { "@path": "/form/budget" } },
          { id: "launch", component: "DateTimeInput", enableDate: true, enableTime: true, value: { "@path": "/form/launch" } },
          { id: "buttons", component: "Row", align: "center", children: ["save", "preview", "cancel"] },
          ...button("save", "Save", "save", "primary"),
          ...button("preview", "Preview", "preview"),
          ...button("cancel", "Cancel", "cancel", "borderless"),

          // Layout: List, Row, Divider (vertical), Modal
          { id: "layout_tab", component: "Column", children: ["list", "row_demo", "modal"] },
          { id: "list", component: "List", children: ["li1", "li2", "li3"] },
          text("li1", "List item: Spring launch: **live**"),
          text("li2", "List item: Summer teaser: *scheduled*"),
          text("li3", "List item: Autumn sale: draft"),
          { id: "row_demo", component: "Row", children: ["left", "vdiv", "right"] },
          text("left", "Row, left"),
          { id: "vdiv", component: "Divider", axis: "vertical" },
          text("right", "Row, right"),
          { id: "modal", component: "Modal", trigger: "modal_open", content: "modal_body" },
          ...button("modal_open", "Open modal", "open_modal"),
          { id: "modal_body", component: "Column", children: ["modal_title", "modal_text"] },
          text("modal_title", "**Modal**"),
          text("modal_text", "Its look also comes from the same --a2ui-* variables."),
        ],
      },
    },
    {
      version: "1.0",
      updateDataModel: {
        surfaceId,
        path: "/",
        value: {
          title: "**A2UI basic catalog, brand-skinned**",
          form: { name: "", notes: "", subscribe: true, channels: ["search", "social"], budget: 250, launch: "" },
        },
      },
    },
  ]
}
