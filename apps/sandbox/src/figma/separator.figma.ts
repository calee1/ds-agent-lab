// url=https://www.figma.com/design/JkOC3R5DkzVlptpErmVTgh/shad-ds-cc?node-id=6-21
// source=apps/sandbox/src/components/ui/separator.tsx
// component=Separator
import figma from 'figma'
const instance = figma.selectedInstance

const orientation = instance.getEnum('Orientation', {
  'Horizontal': 'horizontal',
  'Vertical': 'vertical',
})

export default {
  example: figma.code`<Separator orientation="${orientation}" />`,
  imports: ['import { Separator } from "@/components/ui/separator"'],
  id: 'separator',
}
