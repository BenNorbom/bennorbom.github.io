/**
 * ============================================================================
 * SITE TEXT & LINKS — stored in src/content.json
 * ============================================================================
 * Every heading, paragraph, button label, link and download path on the website
 * lives in src/content.json. Edit it in either of two ways:
 *
 *   1. On the website itself: click "Edit" in the footer (or add ?edit to the
 *      address), click any text and type. Locally (npm run dev) edits save straight
 *      into src/content.json; on the live site, "Publish" commits them to GitHub
 *      and the site rebuilds in about a minute.
 *   2. By hand in src/content.json.
 *
 * `textOverrides` holds edits to text that has no named key (simulation labels,
 * buttons and so on): original text → replacement text.
 */
import contentJson from './content.json'

export type SiteContentData = typeof contentJson & { textOverrides: Record<string, string> }

/** The content this build was made from (what visitors see). */
export const BUILT_CONTENT = contentJson as SiteContentData

/** Unpublished edits on this device (the site owner's browser only): { base, content }. */
export const DRAFT_KEY = 'siteEditor.draft'
/** What this device last published: { at, base, content }, shown until the rebuilt site catches up. */
export const PUBLISHED_KEY = 'siteEditor.published'
const PUBLISHED_GRACE_MS = 10 * 60 * 1000

export interface StoredEdits {
  /** The content the edits were made on top of. */
  base: unknown
  /** The edited content. */
  content: unknown
  at?: number
}

type Json = Record<string, unknown>
const isObj = (v: unknown): v is Json => typeof v === 'object' && v !== null && !Array.isArray(v)

/**
 * Applies the changes that turned `base` into `mine` onto `target`, leaf by leaf, so edits
 * made on one version of the content carry over to a newer one without undoing anything else.
 */
export function applyChanges<T>(target: T, base: unknown, mine: unknown): T {
  if (!isObj(mine) || !isObj(target)) {
    return (JSON.stringify(mine) === JSON.stringify(base) ? target : mine) as T
  }
  const out: Json = { ...target }
  const b = isObj(base) ? base : {}
  for (const k of new Set([...Object.keys(mine), ...Object.keys(b)])) {
    if (!(k in mine)) {
      if (k in b) delete out[k] // removed on purpose (e.g. a text override that was undone)
    } else if (isObj(mine[k]) && isObj(out[k])) {
      out[k] = applyChanges(out[k], b[k], mine[k])
    } else if (JSON.stringify(mine[k]) !== JSON.stringify(b[k])) {
      out[k] = mine[k]
    }
  }
  return out as T
}

export function readStored(key: string): StoredEdits | null {
  try {
    const raw = localStorage.getItem(key)
    const v = raw ? JSON.parse(raw) : null
    return isObj(v) && 'content' in v ? (v as unknown as StoredEdits) : null
  } catch {
    return null
  }
}

function withEdits(edits: StoredEdits | null): SiteContentData | null {
  if (!edits) return null
  const merged = applyChanges(structuredClone(BUILT_CONTENT), edits.base, edits.content)
  if (!isObj(merged.textOverrides)) merged.textOverrides = {}
  return merged
}

function recentlyPublished(): StoredEdits | null {
  const p = readStored(PUBLISHED_KEY)
  if (!p || typeof p.at !== 'number') return null
  const merged = withEdits(p)
  if (Date.now() - p.at > PUBLISHED_GRACE_MS || JSON.stringify(merged) === JSON.stringify(BUILT_CONTENT)) {
    try { localStorage.removeItem(PUBLISHED_KEY) } catch { /* ignore */ }
    return null
  }
  return p
}

/** The content to render: built content, plus this device's just-published edits and draft (if any). */
function initialContent(): SiteContentData {
  let content = structuredClone(BUILT_CONTENT)
  const published = recentlyPublished()
  if (published) content = applyChanges(content, published.base, published.content)
  const draft = readStored(DRAFT_KEY)
  if (draft) content = applyChanges(content, draft.base, draft.content)
  if (!isObj(content.textOverrides)) content.textOverrides = {}
  return content
}

export const SITE_CONTENT: SiteContentData = initialContent()
