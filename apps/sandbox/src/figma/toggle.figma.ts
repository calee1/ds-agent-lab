// url=https://www.figma.com/design/JkOC3R5DkzVlptpErmVTgh/shad-ds-cc?node-id=5-23
// source=apps/sandbox/src/components/ui/toggle.tsx
// component=Toggle
import figma from 'figma'
const instance = figma.selectedInstance

const variant = instance.getEnum('Variant', {
  'Default': 'default',
  'Outline': 'outline',
})

const pressed = instance.getBoolean('Pressed', { true: true, false: false })

export default {
  example: figma.code`<Toggle variant="${variant}" pressed={${pressed}}>B</Toggle>`,
  imports: ['import { Toggle } from "@/components/ui/toggle"'],
  id: 'toggle',
}
