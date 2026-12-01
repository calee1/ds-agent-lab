// url=https://www.figma.com/design/JkOC3R5DkzVlptpErmVTgh/shad-ds-cc?node-id=6-9
// source=apps/sandbox/src/components/ui/card.tsx
// component=Card
import figma from 'figma'

export default {
  example: figma.code`
<Card>
  <CardHeader>
    <CardTitle>Card title</CardTitle>
    <CardDescription>Card description goes here.</CardDescription>
  </CardHeader>
  <CardContent>Content</CardContent>
</Card>`,
  imports: ['import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card"'],
  id: 'card',
}
