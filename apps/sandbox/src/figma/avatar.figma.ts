// url=https://www.figma.com/design/JkOC3R5DkzVlptpErmVTgh/shad-ds-cc?node-id=6-8
// source=apps/sandbox/src/components/ui/avatar.tsx
// component=Avatar
import figma from 'figma'

export default {
  example: figma.code`
<Avatar>
  <AvatarImage src="/avatar.png" alt="AB" />
  <AvatarFallback>AB</AvatarFallback>
</Avatar>`,
  imports: ['import { Avatar, AvatarImage, AvatarFallback } from "@/components/ui/avatar"'],
  id: 'avatar',
}
