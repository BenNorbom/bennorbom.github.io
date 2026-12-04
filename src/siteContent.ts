/**
 * ============================================================================
 * SITE TEXT & LINKS — stored in src/content.json
 * ============================================================================
 * Every heading, paragraph, button label, link and download path on the website
 * lives in src/content.json.
 *
 * The site owner edits it on the admin version of the site: sign in on /admin/ with the admin
 * username and password, then click text on any page. "Publish" commits src/content.json to
 * GitHub and the site rebuilds in about a minute (see src/admin/).
 *
 * `textOverrides` holds edits to text that has no named key (simulation labels,
 * buttons and so on): original text → replacement text.
 */
import contentJson from './content.json'
import { getAt, setAt } from './textDisplay'

export type SiteContentData = typeof contentJson & { textOverrides: Record<string, string> }

/** The content this build was made from (what visitors see). */
export const BUILT_CONTENT = contentJson as SiteContentData

/** The admin's unpublished edits in this browser (SiteEdits). */
export const ADMIN_DRAFT_KEY = 'siteAdmin.draft'
/** What the admin last published ({ at, edits }), shown in their browser until the rebuilt site has it. */
export const ADMIN_PENDING_KEY = 'siteAdmin.pending'
const PENDING_MS = 15 * 60 * 1000
/** The unlocked GitHub key: sessionStorage (this tab) or localStorage ("keep me signed in"). */
export const ADMIN_TOKEN_KEY = 'siteAdmin.token'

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

export const sameContent = (a: SiteContentData, b: SiteContentData): boolean => JSON.stringify(a) === JSON.stringify(b)

function readJson(key: string): unknown {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null')
  } catch {
    return null
  }
}

export function readDraft(): SiteEdits | null {
  const v = readJson(ADMIN_DRAFT_KEY)
  return isSiteEdits(v) ? v : null
}

/** The admin's last publish, while the site is still rebuilding with it (then it is forgotten). */
export function readPending(): SiteEdits | null {
  const v = readJson(ADMIN_PENDING_KEY) as { at?: number; edits?: unknown } | null
  if (!v || typeof v.at !== 'number' || !isSiteEdits(v.edits)) return null
  if (Date.now() - v.at > PENDING_MS || sameContent(applyEdits(BUILT_CONTENT, v.edits), BUILT_CONTENT)) {
    try {
      localStorage.removeItem(ADMIN_PENDING_KEY)
    } catch {
      /* ignore */
    }
    return null
  }
  return v.edits
}

export function adminToken(): string | null {
  try {
    return sessionStorage.getItem(ADMIN_TOKEN_KEY) ?? localStorage.getItem(ADMIN_TOKEN_KEY)
  } catch {
    return null
  }
}

/** The content every page renders from. Filled in by main.ts before the page is drawn. */
export const SITE_CONTENT: SiteContentData = structuredClone(BUILT_CONTENT)

export function setSiteContent(content: SiteContentData): void {
  for (const k of Object.keys(SITE_CONTENT)) delete (SITE_CONTENT as unknown as Json)[k]
  Object.assign(SITE_CONTENT, structuredClone(content))
}
