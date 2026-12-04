/**
 * The site owner's text editor (admin version of the site). Loaded only in a browser that has
 * signed in on /admin/ with the admin username and password.
 *
 * - Text with a named key (data-edit-key) is stored at that key (e.g. "prosect.title").
 * - Any other text (simulation labels, buttons, notes) is stored in textOverrides as
 *   original text → replacement, and replaced wherever that text appears.
 *
 * Edits are kept as a draft in this browser until "Publish", which commits src/content.json to
 * GitHub; the site rebuilds with them in about a minute.
 */
import {
  ADMIN_DRAFT_KEY,
  ADMIN_PENDING_KEY,
  ADMIN_TOKEN_KEY,
  BUILT_CONTENT,
  SITE_CONTENT,
  adminToken,
  applyEdits,
  diffEdits,
  readDraft,
  readPending,
  type SiteContentData,
  type SiteEdits,
} from '../siteContent'
import { PAGE_HREF, esc } from '../layout'
import { SKIP_TAGS, applyOverrides, getAt, norm, originalOf, setAt, syncEmptyTextBoxes } from '../textDisplay'
import { AdminError, errorText, publishEdits } from './auth'

const EDITING_KEY = 'siteAdmin.editing'

/** An element whose text can be edited as an override: it holds only text, inside the page. */
function overrideTarget(start: EventTarget | null, root: HTMLElement): HTMLElement | null {
  let el = start instanceof Element ? (start as HTMLElement) : null
  if (!el || !root.contains(el)) return null
  if (el.closest('[data-edit-key], [data-no-edit], #siteAdminBar')) return null
  // Allow clicking the text inside a tiny wrapper (e.g. <b> inside a span) by walking up to a text-only element.
  while (el && el !== root) {
    if (SKIP_TAGS.has(el.tagName) || el.closest('svg')) return null
    const kids = Array.from(el.childNodes)
    const textOnly = kids.length > 0 && kids.every((k) => k.nodeType === Node.TEXT_NODE)
    if (textOnly && norm(el.textContent ?? '')) return el
    if (kids.some((k) => k.nodeType === Node.TEXT_NODE && norm((k as Text).data))) return null // mixed text and elements
    el = el.parentElement
  }
  return null
}

const sameEdits = (a: SiteEdits, b: SiteEdits) =>
  JSON.stringify(applyEdits(BUILT_CONTENT, a)) === JSON.stringify(applyEdits(BUILT_CONTENT, b))

export async function mountAdminEditor(): Promise<void> {
  if (!adminToken()) return

  const root = document.querySelector<HTMLElement>('#app')!
  const working: SiteContentData = structuredClone(SITE_CONTENT)
  // What the site has (or will have once it has rebuilt with the last publish).
  let published: SiteEdits = readPending() ?? { text: {}, overrides: { ...BUILT_CONTENT.textOverrides } }
  const draft = readDraft()
  if (draft && sameEdits(draft, published)) localStorage.removeItem(ADMIN_DRAFT_KEY) // already published

  let editMode = false
  let showEmpty = false
  let activeOverrideEl: { el: HTMLElement; original: string } | null = null

  const style = document.createElement('style')
  style.textContent = `
    body.site-edit-mode [data-edit-key], body.site-edit-mode .sae-candidate {
      outline: 1.5px dashed rgba(56, 189, 248, 0.55); outline-offset: 3px; border-radius: 4px; cursor: text !important;
      min-width: 24px; min-height: 1em;
    }
    body.site-edit-mode .sae-candidate { outline-color: rgba(167, 139, 250, 0.7); }
    body.site-edit-mode [data-edit-key]:hover { outline-color: rgba(56, 189, 248, 0.95); background-color: rgba(56, 189, 248, 0.08); }
    body.site-edit-mode [contenteditable="true"]:focus { outline: 2px solid #38bdf8; outline-offset: 4px; background-color: rgba(15, 23, 42, 0.85); }
    #siteAdminBar button { cursor: pointer; }
  `
  document.head.appendChild(style)

  const pageOptions = (Object.keys(PAGE_HREF) as (keyof typeof PAGE_HREF)[])
    .map((p) => {
      const href = PAGE_HREF[p]
      const here = location.pathname === href || (href !== '/' && location.pathname.startsWith(href))
      return `<option value="${href}" ${here ? 'selected' : ''}>${esc(p === 'home' ? 'Home' : p.replace('-', ' '))}</option>`
    })
    .join('')
  const bar = document.createElement('div')
  bar.id = 'siteAdminBar'
  bar.className =
    'fixed bottom-4 right-4 left-4 sm:left-auto z-[9999] flex flex-col gap-2 rounded-2xl bg-slate-950/95 backdrop-blur-xl border border-sky-500/40 px-3.5 py-2.5 shadow-[0_15px_40px_-10px_rgba(14,165,233,0.45)] text-xs text-slate-200 sm:max-w-[640px]'
  bar.innerHTML = `
    <div class="flex flex-wrap items-center gap-2">
      <span class="font-mono text-[10px] uppercase tracking-wider text-sky-300/80">Admin</span>
      <button type="button" id="saeToggle"></button>
      <select id="saePage" title="Go to another page and keep editing" class="px-2 py-1.5 rounded-xl bg-slate-800 border border-slate-700 text-slate-200 capitalize">${pageOptions}</select>
      <button type="button" id="saePublish" class="hidden px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold">Publish</button>
      <button type="button" id="saeDiscard" class="hidden px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700">Discard changes</button>
      <button type="button" id="saeShowEmpty" class="hidden px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700"></button>
      <button type="button" id="saeMin" title="Hide this bar until the next page" class="ml-auto px-2 py-1 rounded-lg text-slate-500 hover:text-slate-200">&times;</button>
    </div>
    <span id="saeStatus" class="font-mono text-[11px] text-slate-400 px-1"></span>`
  document.body.appendChild(bar)
  const q = (id: string) => bar.querySelector<HTMLElement>(id)!

  const status = (text: string, tone: 'muted' | 'info' | 'busy' | 'ok' | 'error' = 'muted') => {
    const color = { muted: 'text-slate-400', info: 'text-sky-300', busy: 'text-amber-300', ok: 'text-emerald-300', error: 'text-rose-400' }[tone]
    q('#saeStatus').className = `font-mono text-[11px] px-1 ${color}`
    q('#saeStatus').textContent = text
  }

  const hasUnpublished = () => !!readDraft()

  function refreshButtons() {
    q('#saeToggle').textContent = editMode ? 'Done editing' : '✎ Edit text'
    q('#saeToggle').className = `px-3 py-1.5 rounded-xl font-bold transition ${editMode ? 'bg-amber-400 hover:bg-amber-300 text-slate-950' : 'bg-sky-500 hover:bg-sky-400 text-slate-950'}`
    q('#saeShowEmpty').classList.toggle('hidden', !editMode)
    q('#saeShowEmpty').textContent = showEmpty ? 'Hide empty boxes' : 'Show removed boxes'
    const dirty = hasUnpublished()
    q('#saePublish').classList.toggle('hidden', !dirty)
    q('#saeDiscard').classList.toggle('hidden', !dirty)
  }

  function saveDraft() {
    const edits = diffEdits(working, BUILT_CONTENT)
    if (sameEdits(edits, published)) {
      localStorage.removeItem(ADMIN_DRAFT_KEY)
      status('No unpublished changes', 'muted')
    } else {
      localStorage.setItem(ADMIN_DRAFT_KEY, JSON.stringify(edits))
      status('Saved in this browser. Click Publish to put it on the website.', 'info')
    }
    refreshButtons()
  }

  async function publish() {
    status('Publishing…', 'busy')
    try {
      const token = adminToken()
      if (!token) throw new Error('You were signed out. Sign in again on /admin/ (your changes are kept), then Publish.')
      const edits = diffEdits(working, BUILT_CONTENT)
      await publishEdits(token, edits)
      published = edits
      localStorage.setItem(ADMIN_PENDING_KEY, JSON.stringify({ at: Date.now(), edits }))
      localStorage.removeItem(ADMIN_DRAFT_KEY)
      status('✓ Published. The website shows it in about a minute, once it has rebuilt.', 'ok')
    } catch (err) {
      status(err instanceof AdminError && err.badKey ? `${err.message} (Your changes are kept.)` : errorText(err), 'error')
    }
    refreshButtons()
  }

  function setEditMode(on: boolean) {
    editMode = on
    if (!on) showEmpty = false
    sessionStorage.setItem(EDITING_KEY, on ? '1' : '0')
    document.body.classList.toggle('site-edit-mode', on)
    document.querySelectorAll<HTMLElement>('[data-edit-key]').forEach((el) => {
      if (on) {
        el.setAttribute('contenteditable', 'true')
        el.setAttribute('spellcheck', 'true')
      } else {
        el.removeAttribute('contenteditable')
        el.removeAttribute('spellcheck')
      }
    })
    if (!on) {
      activeOverrideEl?.el.blur()
      document.querySelectorAll('.sae-candidate').forEach((e) => e.classList.remove('sae-candidate'))
    }
    syncEmptyTextBoxes(working, on && showEmpty)
    refreshButtons()
    if (on) status('Click any text to edit it. Blue: page text. Purple: labels and buttons.', 'info')
    else if (!hasUnpublished()) status('', 'muted')
  }

  q('#saeToggle').addEventListener('click', () => setEditMode(!editMode))
  q('#saePublish').addEventListener('click', () => void publish())
  q('#saeDiscard').addEventListener('click', () => {
    if (!confirm('Throw away the unpublished changes in this browser?')) return
    localStorage.removeItem(ADMIN_DRAFT_KEY)
    location.reload()
  })
  q('#saeShowEmpty').addEventListener('click', () => {
    showEmpty = !showEmpty
    syncEmptyTextBoxes(working, editMode && showEmpty)
    refreshButtons()
  })
  q('#saeMin').addEventListener('click', () => {
    setEditMode(false)
    bar.remove()
  })
  bar.querySelector<HTMLSelectElement>('#saePage')!.addEventListener('change', (e) => {
    location.href = (e.target as HTMLSelectElement).value
  })

  // Typing in a keyed element updates that key (and every other element showing it).
  document.addEventListener('input', (e) => {
    if (!editMode) return
    const el = (e.target as HTMLElement | null)?.closest<HTMLElement>('[data-edit-key]')
    if (!el) return
    const key = el.dataset.editKey!
    const value = (el.innerText ?? '').replace(/ /g, ' ').replace(/\r\n/g, '\n').replace(/\n{3,}/g, '\n\n').trim()
    setAt(working as unknown as Record<string, unknown>, key, value)
    document.querySelectorAll<HTMLElement>(`[data-edit-key="${key}"]`).forEach((other) => {
      if (other !== el) other.textContent = value
    })
    saveDraft()
  })

  // Clicking text in edit mode edits it instead of following links or pressing buttons.
  document.addEventListener(
    'click',
    (e) => {
      if (!editMode || bar.contains(e.target as Node)) return
      const target = e.target as HTMLElement
      const keyed = target.closest<HTMLElement>('[data-edit-key]')
      const other = keyed ? null : overrideTarget(target, root)
      if (keyed || other) {
        e.preventDefault()
        e.stopPropagation()
      }
      if (keyed) {
        keyed.focus()
        return
      }
      if (other && activeOverrideEl?.el !== other) {
        const textNode = other.firstChild as Text
        activeOverrideEl = { el: other, original: originalOf.get(textNode) ?? norm(other.textContent ?? '') }
        other.classList.remove('sae-candidate')
        other.setAttribute('contenteditable', 'true')
        other.focus()
        // Put the caret inside the text; otherwise the browser can keep the selection where it was.
        const range = document.createRange()
        range.selectNodeContents(other)
        range.collapse(false)
        const sel = window.getSelection()
        sel?.removeAllRanges()
        sel?.addRange(range)
        return
      }
      if (!other && target.closest('a')) e.preventDefault() // stay on the page while editing
    },
    true,
  )

  // Leaving an override element stores its new text (or removes the override if put back).
  document.addEventListener('focusout', (e) => {
    const el = e.target as HTMLElement
    if (activeOverrideEl && el === activeOverrideEl.el) {
      const { original } = activeOverrideEl
      activeOverrideEl = null
      const value = norm(el.innerText ?? '')
      el.removeAttribute('contenteditable')
      el.textContent = value
      const changed = value !== original
      if (changed) working.textOverrides[original] = value
      else delete working.textOverrides[original]
      const textNode = el.firstChild as Text | null
      if (textNode && changed) originalOf.set(textNode, original)
      SITE_CONTENT.textOverrides = { ...working.textOverrides } // the page-wide watcher reads these
      applyOverrides(root, working.textOverrides)
      saveDraft()
      return
    }
    if (!editMode) return
    const keyed = el.closest?.<HTMLElement>('[data-edit-key]')
    if (keyed && !(getAt(working, keyed.dataset.editKey!) ?? '').trim() && !showEmpty) {
      const box = keyed.closest<HTMLElement>('[data-edit-box]') || keyed
      box.classList.add('hidden')
      box.style.display = 'none'
    }
  })

  document.addEventListener('keydown', (e) => {
    if (activeOverrideEl && e.key === 'Enter') {
      e.preventDefault()
      activeOverrideEl.el.blur()
    } else if (activeOverrideEl && e.key === 'Escape') {
      activeOverrideEl.el.textContent = working.textOverrides[activeOverrideEl.original] ?? activeOverrideEl.original
      activeOverrideEl.el.blur()
    }
  })

  // Outline label/button text under the pointer so it is clear it can be edited.
  document.addEventListener('mouseover', (e) => {
    if (!editMode) return
    const el = overrideTarget(e.target, root)
    document.querySelectorAll('.sae-candidate').forEach((c) => c !== el && c.classList.remove('sae-candidate'))
    if (el && el !== activeOverrideEl?.el) el.classList.add('sae-candidate')
  })

  // Signed out in another tab: stop offering to edit.
  window.addEventListener('storage', (e) => {
    if (e.key === ADMIN_TOKEN_KEY && !adminToken()) {
      setEditMode(false)
      bar.remove()
    }
  })

  refreshButtons()
  if (sessionStorage.getItem(EDITING_KEY) === '1') setEditMode(true)
  if (hasUnpublished()) status('You have unpublished changes in this browser.', 'info')
  ;(window as unknown as Record<string, unknown>).__siteAdmin = {
    isEditMode: () => editMode,
    setEditMode,
    getContent: () => working,
  }
}
