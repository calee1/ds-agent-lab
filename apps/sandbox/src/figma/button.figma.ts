// url=https://www.figma.com/design/JkOC3R5DkzVlptpErmVTgh/shad-ds-cc?node-id=3-50
// source=apps/sandbox/src/components/ui/button.tsx
// component=Button
import figma from 'figma'
const instance = figma.selectedInstance

const variant = instance.getEnum('Variant', {
  'Default': 'default',
  'Outline': 'outline',
  'Secondary': 'secondary',
  'Ghost': 'ghost',
  'Destructive': 'destructive',
  'Link': 'link',
})

const size = instance.getEnum('Size', {
  'Default': 'default',
  'Xs': 'xs',
  'Sm': 'sm',
  'Lg': 'lg',
  'Icon': 'icon',
})

export default {
  example: figma.code`<Button variant="${variant}" size="${size}">Label</Button>`,
  imports: ['import { Button } from "@/components/ui/button"'],
  id: 'button',
}
