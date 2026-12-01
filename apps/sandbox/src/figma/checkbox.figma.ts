// url=https://www.figma.com/design/JkOC3R5DkzVlptpErmVTgh/shad-ds-cc?node-id=5-9
// source=apps/sandbox/src/components/ui/checkbox.tsx
// component=Checkbox
import figma from 'figma'
const instance = figma.selectedInstance

const checked = instance.getEnum('State', {
  'Checked': 'true',
  'Unchecked': 'false',
  'Indeterminate': '"indeterminate"',
})

export default {
  example: figma.code`<Checkbox checked={${checked}} />`,
  imports: ['import { Checkbox } from "@/components/ui/checkbox"'],
  id: 'checkbox',
}
