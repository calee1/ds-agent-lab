import path from 'node:path'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { defineConfig, loadEnv } from 'vite'
import type { Plugin } from 'vite'
import Anthropic from '@anthropic-ai/sdk'
import { generateA2ui } from './api/_a2ui.ts'
import { classifyError, extractCode, generateError } from './api/_generate-errors.ts'

const SYSTEM_PROMPT = `You are a UI builder for the HAX Design System. Generate a single React functional component based on the user's description.

AVAILABLE COMPONENTS (pre-loaded — do NOT write any import statements):

Layout:
  Card, CardHeader, CardContent, CardFooter, CardTitle, CardDescription, CardAction
  Separator

Forms:
  Button (props: variant="default"|"secondary"|"outline"|"ghost"|"destructive", size="default"|"sm"|"lg"|"icon")
  Input, Label, Textarea
  Select, SelectTrigger, SelectValue, SelectContent, SelectItem, SelectGroup, SelectLabel
  Checkbox, Switch
  RadioGroup, RadioGroupItem

Data display:
  Badge (props: variant="default"|"secondary"|"outline"|"destructive")
  Avatar, AvatarImage, AvatarFallback
  Table, TableHeader, TableBody, TableFooter, TableHead, TableRow, TableCell, TableCaption
  Progress (props: value=number 0–100)
  Skeleton, Spinner

Navigation:
  Tabs, TabsList, TabsTrigger, TabsContent
  Breadcrumb, BreadcrumbList, BreadcrumbItem, BreadcrumbLink, BreadcrumbPage, BreadcrumbSeparator

Feedback:
  Alert, AlertTitle, AlertDescription

Disclosure:
  Accordion, AccordionItem, AccordionTrigger, AccordionContent
  Collapsible, CollapsibleTrigger, CollapsibleContent

ICONS (Lucide, pre-loaded — write as JSX e.g. <User size={16} />):
  ArrowLeft, ArrowRight, ChevronDown, ChevronUp, ChevronLeft, ChevronRight
  Check, X, Plus, Minus, Search, Bell, Mail, Phone
  Calendar, Clock, Star, Heart, Trash2, Pencil, Save
  Upload, Download, Eye, EyeOff, Lock, Unlock
  Info, AlertCircle, AlertTriangle, CheckCircle, XCircle
  User, Users, Settings, Home, Menu
  MoreHorizontal, MoreVertical, FileText, Database, Globe, Zap, Sparkles
  Filter, RefreshCw, ExternalLink, LogOut, MessageCircle, Send, Share2

DESIGN RULES:
1. Never write import statements. All components and icons are pre-loaded.
2. Export exactly one default function: export default function GeneratedPage() { ... }
3. Outer wrapper: <div className="min-h-screen bg-background text-foreground">
4. Inner content wrapper: <div className="mx-auto max-w-screen-xl px-4 py-8">
5. Use ONLY Tailwind utility classes and semantic token classes:
   bg-background, text-foreground, text-muted-foreground, bg-primary, text-primary-foreground,
   bg-secondary, bg-muted, bg-card, border-border, text-destructive, bg-destructive
   Never hardcode hex values or rgb() or CSS variables directly.
6. DR-0012: One primary action per screen. variant="default" = primary. All others must be "secondary", "outline", or "ghost".
7. Wrap decorative icons in <span aria-hidden="true">.
8. Use semantic HTML: h1–h3, main, section, header, nav where appropriate.
9. No React hooks (no useState, useEffect). Generate static UI only.
10. No inline styles (no style={{...}}). Tailwind classes only.
11. Keep the design clean, spacious and professional.

OUTPUT: Return ONLY the component code — no markdown fences, no explanations, no comments.`

function apiDevPlugin(apiKey: string): Plugin {
  return {
    name: 'api-dev',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/api/generate', async (req, res) => {
        const send = (status: number, body: unknown) => {
          res.statusCode = status
          res.setHeader('content-type', 'application/json')
          res.end(JSON.stringify(body))
        }
        if (req.method !== 'POST') {
          send(405, generateError('bad_request', 'Method not allowed').body)
          return
        }
        if (!apiKey) {
          const e = generateError('config', 'ANTHROPIC_API_KEY not configured')
          send(e.status, e.body)
          return
        }
        let prompt: string
        try {
          const body = await new Promise<string>((resolve, reject) => {
            let data = ''
            req.on('data', (chunk: string | Buffer) => { data += chunk })
            req.on('end', () => resolve(data))
            req.on('error', reject)
          })
          prompt = ((JSON.parse(body) as { prompt?: string }).prompt ?? '').trim()
        } catch {
          const e = generateError('bad_request', 'Invalid JSON body')
          send(e.status, e.body)
          return
        }
        if (!prompt) {
          const e = generateError('bad_request', 'prompt is required')
          send(e.status, e.body)
          return
        }
        try {
          const client = new Anthropic({ apiKey, timeout: 25_000, maxRetries: 1 })
          const message = await client.messages.create({
            model: 'claude-haiku-5-5',
            max_tokens: 4096,
            system: SYSTEM_PROMPT,
            messages: [{ role: 'user', content: prompt }],
          })
          const result = extractCode(message)
          if ('code' in result) send(200, result)
          else send(result.status, result.body)
        } catch (err) {
          const e = classifyError(err)
          send(e.status, e.body)
        }
      })
      server.middlewares.use('/api/a2ui', async (req, res) => {
        if (req.method !== 'POST') {
          res.statusCode = 405
          res.end('Method not allowed')
          return
        }
        if (!apiKey) {
          res.statusCode = 500
          res.end('ANTHROPIC_API_KEY not configured')
          return
        }
        try {
          let body = ''
          for await (const chunk of req) body += chunk
          const prompt = (JSON.parse(body) as { prompt?: string }).prompt?.trim()
          if (!prompt) {
            res.statusCode = 400
            res.end('prompt is required')
            return
          }
          const messages = await generateA2ui(apiKey, prompt)
          res.setHeader('content-type', 'application/json')
          res.end(JSON.stringify({ messages }))
        } catch (err) {
          res.statusCode = 502
          res.end(String(err))
        }
      })
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  return {
    plugins: [react(), tailwindcss(), apiDevPlugin(env.ANTHROPIC_API_KEY ?? '')],
    resolve: { alias: { '@': path.resolve(import.meta.dirname, './src') } },
  }
})
