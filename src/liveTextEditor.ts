/**
 * Edit the website's text on the page itself.
 *
 * - Text with a named key (data-edit-key) is stored at that key in src/content.json.
 * - Any other text (simulation labels, buttons, notes) is stored in content.textOverrides
 *   as original text → replacement, and replaced wherever that text appears.
 *
 * Locally (npm run dev) every edit is written straight into src/content.json.
 * On the live site edits are kept as a draft in this browser until "Publish", which commits
 * src/content.json to GitHub with the owner's token; the site then rebuilds in about a minute.
 */
import {
  BUILT_CONTENT,
  DRAFT_KEY,
  PUBLISHED_KEY,
  SITE_CONTENT,
  applyChanges,
  readStored,
  type SiteContentData,
} from './siteContent'
import { PAGE_HREF, esc } from './layout'

const REPO = 'BenNorbom/bennorbom.github.io'
const BRANCH = 'main'
const CONTENT_PATH = 'src/content.json'
const TOKEN_KEY = 'siteEditor.token'
const OPEN_KEY = 'siteEditor.open'
const EDITING_KEY = 'siteEditor.editing'
const IS_DEV = !import.meta.env.PROD
const TOKEN_HELP =
  'https://github.com/settings/personal-access-tokens/new?name=Website%20text%20editor&description=Lets%20the%20website%20editor%20publish%20text%20changes&contents=write'

const SKIP_TAGS = new Set(['INPUT', 'SELECT', 'OPTION', 'TEXTAREA', 'SCRIPT', 'STYLE', 'CANVAS', 'svg', 'SVG'])

const norm = (s: string): string => s.replace(/ /g, ' ').replace(/\s+/g, ' ').trim()

function getAt(obj: unknown, path: string): string {
  let cur: unknown = obj
  for (const k of path.split('.')) {
    if (typeof cur !== 'object' || cur === null) return ''
    cur = (cur as Record<string, unknown>)[k]
  }
  return typeof cur === 'string' ? cur : ''
}

function setAt(obj: Record<string, unknown>, path: string, value: string): void {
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
    const empty = getAt(content, el.dataset.editKey!).trim().length === 0
    const box = el.closest<HTMLElement>('[data-edit-box]') || el
    const hide = empty && !showEmpty
    box.classList.toggle('hidden', hide)
    box.style.display = hide ? 'none' : ''
  })
}

// ---------------------------------------------------------------------------------------------
// Text overrides for text without a named key
// ---------------------------------------------------------------------------------------------

/** Original text of each text node an override has replaced. */
const originalOf = new WeakMap<Text, string>()

function isOutsideEditing(node: Node, root: HTMLElement): boolean {
  const el = node.parentElement
  if (!el || !root.contains(el)) return false
  return !el.closest('[data-edit-key], [data-no-edit], #liveTextEditorBar, [contenteditable="true"]')
}

/** Puts every override in place (and puts back the original where an override was removed). */
function applyOverrides(root: HTMLElement, overrides: Record<string, string>): void {
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  const nodes: Text[] = []
  for (let n = walker.nextNode(); n; n = walker.nextNode()) nodes.push(n as Text)
  for (const node of nodes) {
    if (!isOutsideEditing(node, root) || SKIP_TAGS.has(node.parentElement!.tagName)) continue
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

function watchOverrides(root: HTMLElement, getOverrides: () => Record<string, string>): void {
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

/** An element whose text can be edited as an override: it holds only text, inside the page. */
function overrideTarget(start: EventTarget | null, root: HTMLElement): HTMLElement | null {
  let el = start instanceof Element ? (start as HTMLElement) : null
  if (!el || !root.contains(el)) return null
  if (el.closest('[data-edit-key], [data-no-edit], #liveTextEditorBar')) return null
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

// ---------------------------------------------------------------------------------------------
// Publishing to GitHub (live site)
// ---------------------------------------------------------------------------------------------

function toBase64(text: string): string {
  const bytes = new TextEncoder().encode(text)
  let bin = ''
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000))
  return btoa(bin)
}

function fromBase64(b64: string): string {
  const bin = atob(b64.replace(/\n/g, ''))
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)))
}

class PublishError extends Error {
  constructor(message: string, readonly badToken = false) {
    super(message)
  }
}

async function github(token: string, path: string, init: RequestInit = {}): Promise<Response> {
  return fetch(`https://api.github.com/repos/${REPO}/contents/${path}`, {
    ...init,
    cache: 'no-store',
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${token}`,
      'X-GitHub-Api-Version': '2022-11-28',
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
    },
  })
}

/** Commits the edits (made on top of `base`) onto the repo's current content.json. */
async function publishToGitHub(token: string, base: unknown, mine: SiteContentData): Promise<SiteContentData> {
  for (let attempt = 0; attempt < 3; attempt++) {
    const res = await github(token, `${CONTENT_PATH}?ref=${BRANCH}`)
    if (res.status === 401) throw new PublishError('GitHub did not accept the token (expired or mistyped).', true)
    if (res.status === 403 || res.status === 404)
      throw new PublishError(`The token can't access ${REPO}. Give it that repository with Contents: Read and write.`, true)
    if (!res.ok) throw new PublishError(`GitHub error ${res.status} reading the content file.`)
    const file = (await res.json()) as { sha: string; content: string }
    const remote = JSON.parse(fromBase64(file.content)) as SiteContentData
    const merged = applyChanges(remote, base, mine)
    const put = await github(token, CONTENT_PATH, {
      method: 'PUT',
      body: JSON.stringify({
        message: 'Edit website text (from the in-page editor)',
        content: toBase64(JSON.stringify(merged, null, 2) + '\n'),
        sha: file.sha,
        branch: BRANCH,
      }),
    })
    if (put.ok) return merged
    if (put.status === 409 || put.status === 422) continue // changed in between: re-read and merge again
    if (put.status === 401) throw new PublishError('GitHub did not accept the token (expired or mistyped).', true)
    if (put.status === 403 || put.status === 404)
      throw new PublishError(`The token can read but not write ${REPO}. Set Contents to Read and write.`, true)
    throw new PublishError(`GitHub error ${put.status} saving the content file.`)
  }
  throw new PublishError('The content file kept changing on GitHub. Try Publish again.')
}

// ---------------------------------------------------------------------------------------------
// The editor
// ---------------------------------------------------------------------------------------------

export function mountLiveTextEditor(): void {
  const root = document.querySelector<HTMLElement>('#app')!
  const working: SiteContentData = structuredClone(SITE_CONTENT)
  let draftBase: unknown = readStored(DRAFT_KEY)?.base ?? structuredClone(BUILT_CONTENT)

  syncEmptyTextBoxes(working)
  watchOverrides(root, () => working.textOverrides)

  const params = new URLSearchParams(location.search)
  const hasDraft = !!readStored(DRAFT_KEY)
  const wantOpen = IS_DEV || params.has('edit') || hasDraft || sessionStorage.getItem(OPEN_KEY) === '1'

  let bar: HTMLDivElement | null = null
  let editMode = false
  let showEmpty = false
  let saveTimer: number | null = null
  let activeOverrideEl: { el: HTMLElement; original: string } | null = null

  const style = document.createElement('style')
  style.textContent = `
    body.live-text-edit-mode [data-edit-key], body.live-text-edit-mode .lte-candidate {
      outline: 1.5px dashed rgba(56, 189, 248, 0.55); outline-offset: 3px; border-radius: 4px; cursor: text !important;
      min-width: 24px; min-height: 1em;
    }
    body.live-text-edit-mode .lte-candidate { outline-color: rgba(167, 139, 250, 0.7); }
    body.live-text-edit-mode [data-edit-key]:hover { outline-color: rgba(56, 189, 248, 0.95); background-color: rgba(56, 189, 248, 0.08); }
    body.live-text-edit-mode [contenteditable="true"]:focus { outline: 2px solid #38bdf8; outline-offset: 4px; background-color: rgba(15, 23, 42, 0.85); }
    #liveTextEditorBar button { cursor: pointer; }
  `
  document.head.appendChild(style)

  const status = (text: string, tone: 'muted' | 'info' | 'busy' | 'ok' | 'error' = 'muted') => {
    const el = bar?.querySelector<HTMLElement>('#lteStatus')
    if (!el) return
    const color = { muted: 'text-slate-400', info: 'text-sky-300', busy: 'text-amber-300', ok: 'text-emerald-300', error: 'text-rose-400' }[tone]
    el.className = `font-mono text-[11px] px-1 ${color}`
    el.textContent = text
  }

  const hasUnpublished = () => !IS_DEV && !!readStored(DRAFT_KEY)

  function refreshButtons() {
    if (!bar) return
    const q = (id: string) => bar!.querySelector<HTMLElement>(id)!
    q('#lteToggle').textContent = editMode ? 'Done editing' : '✎ Edit text'
    q('#lteToggle').className = `px-3 py-1.5 rounded-xl font-bold transition ${editMode ? 'bg-amber-400 hover:bg-amber-300 text-slate-950' : 'bg-sky-500 hover:bg-sky-400 text-slate-950'}`
    q('#lteShowEmpty').classList.toggle('hidden', !editMode)
    q('#lteShowEmpty').textContent = showEmpty ? 'Hide empty boxes' : 'Show removed boxes'
    const dirty = hasUnpublished()
    q('#ltePublish').classList.toggle('hidden', IS_DEV || !dirty)
    q('#lteDiscard').classList.toggle('hidden', IS_DEV || !dirty)
  }

  // --- saving -------------------------------------------------------------------------------

  async function saveToDisk(): Promise<void> {
    status('Saving to src/content.json…', 'busy')
    try {
      const res = await fetch('/__save-site-content', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ content: working }),
      })
      const data = (await res.json()) as { ok?: boolean; error?: string }
      if (!res.ok || !data.ok) throw new Error(data.error || `HTTP ${res.status}`)
      status(`✓ Saved to src/content.json (${new Date().toLocaleTimeString()})`, 'ok')
    } catch (err) {
      status(`Save error: ${err instanceof Error ? err.message : 'failed'}`, 'error')
    }
  }

  function saveEdit() {
    if (IS_DEV) {
      if (saveTimer !== null) window.clearTimeout(saveTimer)
      status('Unsaved edits…', 'info')
      saveTimer = window.setTimeout(() => {
        saveTimer = null
        void saveToDisk()
      }, 450)
      return
    }
    if (JSON.stringify(applyChanges(structuredClone(BUILT_CONTENT), draftBase, working)) === JSON.stringify(BUILT_CONTENT)) {
      localStorage.removeItem(DRAFT_KEY)
      status('No unpublished changes', 'muted')
    } else {
      localStorage.setItem(DRAFT_KEY, JSON.stringify({ base: draftBase, content: working }))
      status('Draft saved in this browser. Click Publish to put it on the website.', 'info')
    }
    refreshButtons()
  }

  function showTokenForm(message?: string) {
    const form = bar!.querySelector<HTMLElement>('#lteTokenForm')!
    form.classList.remove('hidden')
    form.classList.add('flex')
    if (message) status(message, 'error')
    form.querySelector<HTMLInputElement>('input')!.focus()
  }

  async function publish() {
    const token = localStorage.getItem(TOKEN_KEY)
    if (!token) {
      showTokenForm()
      status('Paste your GitHub token to publish (needed once per browser).', 'info')
      return
    }
    status('Publishing…', 'busy')
    try {
      const merged = await publishToGitHub(token, draftBase, working)
      localStorage.setItem(PUBLISHED_KEY, JSON.stringify({ at: Date.now(), base: structuredClone(BUILT_CONTENT), content: merged }))
      localStorage.removeItem(DRAFT_KEY)
      draftBase = structuredClone(merged)
      status('✓ Published. Visitors see it in about a minute, once the site rebuilds.', 'ok')
    } catch (err) {
      if (err instanceof PublishError && err.badToken) {
        localStorage.removeItem(TOKEN_KEY)
        showTokenForm(err.message)
      } else {
        status(err instanceof Error ? err.message : 'Publishing failed. Check your connection.', 'error')
      }
    }
    refreshButtons()
  }

  // --- edit mode ----------------------------------------------------------------------------

  function setEditMode(on: boolean) {
    editMode = on
    if (!on) showEmpty = false
    sessionStorage.setItem(EDITING_KEY, on ? '1' : '0')
    document.body.classList.toggle('live-text-edit-mode', on)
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
      document.querySelectorAll('.lte-candidate').forEach((e) => e.classList.remove('lte-candidate'))
    }
    syncEmptyTextBoxes(working, on && showEmpty)
    refreshButtons()
    if (on) status('Click any text to edit it. Blue: page text. Purple: labels and buttons.', 'info')
    else if (!hasUnpublished() && !IS_DEV) status('', 'muted')
  }

  function openBar() {
    if (bar) return
    sessionStorage.setItem(OPEN_KEY, '1')
    const pageOptions = (Object.keys(PAGE_HREF) as (keyof typeof PAGE_HREF)[])
      .map((p) => {
        const href = PAGE_HREF[p]
        const here = location.pathname === href || (href !== '/' && location.pathname.startsWith(href))
        return `<option value="${href}" ${here ? 'selected' : ''}>${esc(p === 'home' ? 'Home' : p.replace('-', ' '))}</option>`
      })
      .join('')
    bar = document.createElement('div')
    bar.id = 'liveTextEditorBar'
    bar.className =
      'fixed bottom-4 right-4 left-4 sm:left-auto z-[9999] flex flex-col gap-2 rounded-2xl bg-slate-950/95 backdrop-blur-xl border border-sky-500/40 px-3.5 py-2.5 shadow-[0_15px_40px_-10px_rgba(14,165,233,0.45)] text-xs text-slate-200 sm:max-w-[640px]'
    bar.innerHTML = `
      <div class="flex flex-wrap items-center gap-2">
        <button type="button" id="lteToggle"></button>
        <select id="ltePage" title="Go to another page and keep editing" class="px-2 py-1.5 rounded-xl bg-slate-800 border border-slate-700 text-slate-200 capitalize">${pageOptions}</select>
        <button type="button" id="ltePublish" class="hidden px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold">Publish</button>
        <button type="button" id="lteDiscard" class="hidden px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700">Discard draft</button>
        <button type="button" id="lteShowEmpty" class="hidden px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700"></button>
        <button type="button" id="lteClose" title="Close the editor" class="ml-auto px-2 py-1 rounded-lg text-slate-500 hover:text-slate-200">&times;</button>
      </div>
      <form id="lteTokenForm" class="hidden flex-wrap items-center gap-2">
        <input type="password" autocomplete="off" placeholder="GitHub token (github_pat_…)" class="flex-1 min-w-[200px] px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-slate-100 font-mono text-[11px]" />
        <button type="submit" class="px-3 py-1.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold">Save &amp; publish</button>
        <a href="${TOKEN_HELP}" target="_blank" rel="noopener noreferrer" class="text-sky-300 hover:text-sky-200 underline">Create a token</a>
      </form>
      <span id="lteStatus" class="font-mono text-[11px] text-slate-400 px-1">${IS_DEV ? 'Local: edits save into src/content.json' : ''}</span>`
    document.body.appendChild(bar)

    bar.querySelector('#lteToggle')!.addEventListener('click', () => setEditMode(!editMode))
    bar.querySelector('#ltePublish')!.addEventListener('click', () => void publish())
    bar.querySelector('#lteDiscard')!.addEventListener('click', () => {
      if (!confirm('Throw away the unpublished edits in this browser?')) return
      localStorage.removeItem(DRAFT_KEY)
      location.reload()
    })
    bar.querySelector('#lteShowEmpty')!.addEventListener('click', () => {
      showEmpty = !showEmpty
      syncEmptyTextBoxes(working, editMode && showEmpty)
      refreshButtons()
    })
    bar.querySelector('#lteClose')!.addEventListener('click', () => {
      setEditMode(false)
      sessionStorage.setItem(OPEN_KEY, '0')
      bar!.remove()
      bar = null
    })
    bar.querySelector<HTMLSelectElement>('#ltePage')!.addEventListener('change', (e) => {
      location.href = (e.target as HTMLSelectElement).value
    })
    bar.querySelector<HTMLFormElement>('#lteTokenForm')!.addEventListener('submit', (e) => {
      e.preventDefault()
      const input = bar!.querySelector<HTMLInputElement>('#lteTokenForm input')!
      const token = input.value.trim()
      if (!token) return
      localStorage.setItem(TOKEN_KEY, token)
      input.value = ''
      const form = bar!.querySelector<HTMLElement>('#lteTokenForm')!
      form.classList.add('hidden')
      form.classList.remove('flex')
      void publish()
    })

    refreshButtons()
    if (hasUnpublished()) status('You have unpublished edits in this browser.', 'info')
  }

  // --- events -------------------------------------------------------------------------------

  document.getElementById('siteEditOpen')?.addEventListener('click', () => {
    openBar()
    setEditMode(true)
  })

  // Typing in a keyed element updates content.json's value (and every other element showing it).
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
    saveEdit()
  })

  // Clicking text in edit mode edits it instead of following links or pressing buttons.
  document.addEventListener(
    'click',
    (e) => {
      if (!editMode || !bar || bar.contains(e.target as Node)) return
      const target = e.target as HTMLElement
      if ((target.closest('[data-no-edit]') as HTMLElement | null)?.id === 'siteEditOpen') return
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
        other.classList.remove('lte-candidate')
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
      applyOverrides(root, working.textOverrides)
      saveEdit()
      return
    }
    if (!editMode) return
    const keyed = el.closest?.<HTMLElement>('[data-edit-key]')
    if (keyed && !getAt(working, keyed.dataset.editKey!).trim() && !showEmpty) {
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
    if (editMode && IS_DEV && (e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
      e.preventDefault()
      void saveToDisk()
    }
  })

  // Outline label/button text under the pointer so it is clear it can be edited.
  document.addEventListener('mouseover', (e) => {
    if (!editMode) return
    const el = overrideTarget(e.target, root)
    document.querySelectorAll('.lte-candidate').forEach((c) => c !== el && c.classList.remove('lte-candidate'))
    if (el && el !== activeOverrideEl?.el) el.classList.add('lte-candidate')
  })

  if (wantOpen) {
    openBar()
    if (params.has('edit') || sessionStorage.getItem(EDITING_KEY) === '1') setEditMode(true)
  }

  ;(window as unknown as Record<string, unknown>).__liveTextEditor = {
    isEditMode: () => editMode,
    setEditMode: (on: boolean) => {
      openBar()
      setEditMode(on)
    },
    getContent: () => working,
  }
}
