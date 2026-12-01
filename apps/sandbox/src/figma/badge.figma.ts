// url=https://www.figma.com/design/JkOC3R5DkzVlptpErmVTgh/shad-ds-cc?node-id=3-63
// source=apps/sandbox/src/components/ui/badge.tsx
// component=Badge
import figma from 'figma'
const instance = figma.selectedInstance

const variant = instance.getEnum('Variant', {
  'Default': 'default',
  'Secondary': 'secondary',
  'Destructive': 'destructive',
  'Outline': 'outline',
  'Ghost': 'ghost',
  'Link': 'link',
})

export default {
  example: figma.code`<Badge variant="${variant}">Badge</Badge>`,
  imports: ['import { Badge } from "@/components/ui/badge"'],
  id: 'badge',
}
