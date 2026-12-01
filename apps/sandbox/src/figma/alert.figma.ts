// url=https://www.figma.com/design/JkOC3R5DkzVlptpErmVTgh/shad-ds-cc?node-id=6-18
// source=apps/sandbox/src/components/ui/alert.tsx
// component=Alert
import figma from 'figma'
const instance = figma.selectedInstance

const variant = instance.getEnum('Variant', {
  'Default': 'default',
  'Destructive': 'destructive',
})

export default {
  example: figma.code`
<Alert variant="${variant}">
  <AlertTitle>Heads up!</AlertTitle>
  <AlertDescription>An informational message goes here.</AlertDescription>
</Alert>`,
  imports: ['import { Alert, AlertTitle, AlertDescription } from "@/components/ui/alert"'],
  id: 'alert',
}
