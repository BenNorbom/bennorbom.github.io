/**
 * ============================================================================
 * SITE TEXT & LINKS
 * ============================================================================
 * Every heading, paragraph, button label, link and download path on the website
 * lives in src/content.json.
 *
 * The site owner edits text on the admin version of the site (/admin/, sign in with the
 * admin account). Published edits are stored in Supabase (table public.site_content, see
 * supabase/site-admin.sql) and every page applies them when it loads, so they are live at once.
 * Once a day the deploy workflow also copies them into src/content.json (scripts/pull-content.mjs),
 * so the repository always holds a recent copy and the site still shows them if Supabase is down.
 *
 * `textOverrides` holds edits to text that has no named key (simulation labels,
 * buttons and so on): original text → replacement text.
 */
import contentJson from './content.json'
import { getAt, setAt } from './textDisplay'

export type SiteContentData = typeof contentJson & { textOverrides: Record<string, string> }

/** The content this build was made from. */
export const BUILT_CONTENT = contentJson as SiteContentData

// Public project settings (the publishable key only allows what the database's row-level security allows).
export const SUPABASE_URL = 'https://bztyjczryenlukfttmoa.supabase.co'
export const SUPABASE_KEY = 'sb_publishable_qzbAzBkST6lSaMx-JdYKUQ_CT-fxWpV'
/** Where supabase-js keeps the admin's sign-in. Visitors who never signed in don't have it. */
export const SESSION_KEY = 'sb-bztyjczryenlukfttmoa-auth-token'
/** The admin's unpublished edits in this browser (SiteEdits). */
export const ADMIN_DRAFT_KEY = 'siteAdmin.draft'

/**
 * Text edits on top of src/content.json.
 * text: content path (e.g. "prosect.title") → new text. overrides: the full textOverrides map.
 */
export interface SiteEdits {
  text: Record<string, string>
  overrides?: Record<string, string>
}

type Json = Record<string, unknown>
const isObj = (v: unknown): v is Json => typeof v === 'object' && v !== null && !Array.isArray(v)

export function isSiteEdits(v: unknown): v is SiteEdits {
  return isObj(v) && isObj(v.text) && (v.overrides === undefined || isObj(v.overrides))
}

/** Content with the edits applied. Edits to text that no longer exists in the content are ignored. */
export function applyEdits(base: SiteContentData, edits: SiteEdits | null | undefined): SiteContentData {
  const out = structuredClone(base)
  if (!edits) return out
  for (const [path, value] of Object.entries(edits.text)) {
    if (typeof value === 'string' && typeof getAt(out, path) === 'string' && !path.startsWith('textOverrides.')) {
      setAt(out as unknown as Json, path, value)
    }
  }
  if (edits.overrides) out.textOverrides = { ...edits.overrides }
  if (!isObj(out.textOverrides)) out.textOverrides = {}
  return out
}

/** The edits that turn `base` into `working`. */
export function diffEdits(working: SiteContentData, base: SiteContentData): SiteEdits {
  const text: Record<string, string> = {}
  const walk = (b: unknown, prefix: string) => {
    if (!isObj(b)) return
    for (const [k, v] of Object.entries(b)) {
      const path = prefix ? `${prefix}.${k}` : k
      if (path === 'textOverrides') continue
      if (typeof v === 'string') {
        const now = getAt(working, path)
        if (now !== undefined && now !== v) text[path] = now
      } else walk(v, path)
    }
  }
  walk(base, '')
  return { text, overrides: { ...(working.textOverrides ?? {}) } }
}

export function readDraft(): SiteEdits | null {
  try {
    const v = JSON.parse(localStorage.getItem(ADMIN_DRAFT_KEY) ?? 'null')
    return isSiteEdits(v) ? v : null
  } catch {
    return null
  }
}

export const hasAdminSession = (): boolean => {
  try {
    return !!localStorage.getItem(SESSION_KEY)
  } catch {
    return false
  }
}

/** The published edits, or null if they can't be loaded within `timeoutMs` (the built text is shown then). */
export async function fetchPublishedEdits(timeoutMs = 1500): Promise<SiteEdits | null> {
  const ctrl = new AbortController()
  const timer = setTimeout(() => ctrl.abort(), timeoutMs)
  try {
    const res = await fetch(`${SUPABASE_URL}/rest/v1/site_content?id=eq.1&select=edits`, {
      headers: { apikey: SUPABASE_KEY, Accept: 'application/json' },
      signal: ctrl.signal,
      cache: 'no-store',
    })
    if (!res.ok) return null
    const rows = (await res.json()) as { edits: unknown }[]
    return isSiteEdits(rows[0]?.edits) ? rows[0].edits : null
  } catch {
    return null
  } finally {
    clearTimeout(timer)
  }
}

/** The content every page renders from. Filled in by main.ts before the page is drawn. */
export const SITE_CONTENT: SiteContentData = structuredClone(BUILT_CONTENT)

/** The published edits as loaded on this page. */
export let PUBLISHED_EDITS: SiteEdits | null = null

export function setSiteContent(content: SiteContentData, published: SiteEdits | null): void {
  for (const k of Object.keys(SITE_CONTENT)) delete (SITE_CONTENT as unknown as Json)[k]
  Object.assign(SITE_CONTENT, structuredClone(content))
  PUBLISHED_EDITS = published
}
