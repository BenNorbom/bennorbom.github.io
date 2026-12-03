/**
 * Showing the site text, for every visitor:
 * - boxes whose text was emptied are hidden;
 * - `textOverrides` (edits to text without a named key, such as simulation labels and buttons)
 *   replace that text wherever it appears, including text a simulation adds later.
 */
import type { SiteContentData } from './siteContent'

export const SKIP_TAGS = new Set(['INPUT', 'SELECT', 'OPTION', 'TEXTAREA', 'SCRIPT', 'STYLE', 'CANVAS', 'svg', 'SVG'])

export const norm = (s: string): string => s.replace(/ /g, ' ').replace(/\s+/g, ' ').trim()

export function getAt(obj: unknown, path: string): string | undefined {
  let cur: unknown = obj
  for (const k of path.split('.')) {
    if (typeof cur !== 'object' || cur === null) return undefined
    cur = (cur as Record<string, unknown>)[k]
  }
  return typeof cur === 'string' ? cur : undefined
}

export function setAt(obj: Record<string, unknown>, path: string, value: string): void {
  const parts = path.split('.')
  let cur = obj
  for (const k of parts.slice(0, -1)) {
    if (typeof cur[k] !== 'object' || cur[k] === null) cur[k] = {}
    cur = cur[k] as Record<string, unknown>
  }
  cur[parts[parts.length - 1]] = value
}

/** Hides every editable element (or its [data-edit-box] container) whose text is empty. */
export function syncEmptyTextBoxes(content: SiteContentData, showEmpty = false): void {
  document.querySelectorAll<HTMLElement>('[data-edit-key]').forEach((el) => {
    const empty = (getAt(content, el.dataset.editKey!) ?? '').trim().length === 0
    const box = el.closest<HTMLElement>('[data-edit-box]') || el
    const hide = empty && !showEmpty
    box.classList.toggle('hidden', hide)
    box.style.display = hide ? 'none' : ''
  })
}

/** Original text of each text node an override has replaced. */
export const originalOf = new WeakMap<Text, string>()

function isOverridable(node: Node, root: HTMLElement): boolean {
  const el = node.parentElement
  if (!el || !root.contains(el)) return false
  return !el.closest('[data-edit-key], [data-no-edit], #siteAdminBar, [contenteditable="true"]')
}

/** Puts every override in place (and puts back the original where an override was removed). */
export function applyOverrides(root: HTMLElement, overrides: Record<string, string>): void {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  const nodes: Text[] = []
  for (let n = walker.nextNode(); n; n = walker.nextNode()) nodes.push(n as Text)
  for (const node of nodes) {
    if (!isOverridable(node, root) || SKIP_TAGS.has(node.parentElement!.tagName)) continue
    const current = norm(node.data)
    const original = originalOf.get(node) ?? current
    if (!original) continue
    const wanted = Object.prototype.hasOwnProperty.call(overrides, original) ? overrides[original] : original
    if (current === wanted) continue
    // A script changed this text since the override was applied: treat the new text as the original.
    if (originalOf.has(node) && current !== original && current !== overrides[original]) {
      originalOf.delete(node)
      continue
    }
    const lead = node.data.match(/^\s*/)![0]
    const trail = node.data.match(/\s*$/)![0]
    originalOf.set(node, original)
    node.data = lead + wanted + trail
  }
}

/** Keeps the overrides applied as the page (and its simulations) change. */
export function watchOverrides(root: HTMLElement, getOverrides: () => Record<string, string>): void {
  let queued = false
  const run = () => {
    queued = false
    if (Object.keys(getOverrides()).length) applyOverrides(root, getOverrides())
  }
  run()
  new MutationObserver(() => {
    if (!queued) {
      queued = true
      requestAnimationFrame(run)
    }
  }).observe(root, { childList: true, subtree: true, characterData: true })
}
