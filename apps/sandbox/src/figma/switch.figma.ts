// url=https://www.figma.com/design/JkOC3R5DkzVlptpErmVTgh/shad-ds-cc?node-id=5-14
// source=apps/sandbox/src/components/ui/switch.tsx
// component=Switch
import figma from 'figma'
const instance = figma.selectedInstance

const checked = instance.getBoolean('State', { true: true, false: false })

export default {
  example: figma.code`<Switch checked={${checked}} />`,
  imports: ['import { Switch } from "@/components/ui/switch"'],
  id: 'switch',
}
