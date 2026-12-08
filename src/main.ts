import './style.css'
import { renderHeader, renderFooter, type PageId } from './layout'
import { renderHome } from './pages/home'
import { initMobileAdaptation } from './mobileMode'
import { BUILT_CONTENT, SITE_CONTENT, adminToken, applyEdits, readDraft, readPending, setSiteContent } from './siteContent'
import { syncEmptyTextBoxes, watchOverrides } from './textDisplay'

initMobileAdaptation()

const PAGES: PageId[] = ['home', 'research', 'anatomy', 'black-hole', 'project-64', 'marchhold', 'admin']
const requested = document.body.dataset.page as PageId | undefined
const page: PageId = requested && PAGES.includes(requested) ? requested : 'home'

const SECTION_BG: Record<Exclude<PageId, 'home'>, string> = {
  research: 'bg-[radial-gradient(ellipse_at_top_right,rgba(244,63,94,0.07),transparent_58%)]',
  anatomy: 'bg-[radial-gradient(ellipse_at_top_left,rgba(16,185,129,0.08),transparent_58%)]',
  'black-hole': 'bg-[radial-gradient(ellipse_at_top,rgba(14,165,233,0.09),transparent_60%)]',
  'project-64': 'bg-[radial-gradient(ellipse_at_top_left,rgba(16,185,129,0.07),transparent_58%)]',
  marchhold: '',
  admin: '',
}

/** Leftovers of earlier editors (public editor with GitHub token, Supabase sign-in): no longer used. */
function forgetOldEditor(): void {
  try {
    for (const k of ['siteEditor.draft', 'siteEditor.published', 'siteEditor.token', 'sb-bztyjczryenlukfttmoa-auth-token']) localStorage.removeItem(k)
    for (const k of ['siteEditor.open', 'siteEditor.editing']) sessionStorage.removeItem(k)
  } catch {
    /* storage blocked */
  }
}

async function start(): Promise<void> {
  forgetOldEditor()
  let content = BUILT_CONTENT
  const admin = !!adminToken()
  // In the admin's browser only: what they just published (until the rebuilt site has it) and unpublished edits.
  if (admin) content = applyEdits(applyEdits(content, readPending()), readDraft())
  setSiteContent(content)

  const app = document.querySelector<HTMLDivElement>('#app')!
  app.innerHTML = page === 'marchhold' ? '<div id="page-section"></div>' : `
    ${renderHeader(page)}
    <main class="min-h-[70vh]">
      ${page === 'home' ? renderHome() : `<section id="page-section" class="relative ${SECTION_BG[page]}"></section>`}
    </main>
    ${renderFooter()}
  `

  const section = document.querySelector<HTMLElement>('#page-section')
  // Each page loads only its own code.
  if (page === 'research') (await import('./simulations/dbs/DbsBrainSection')).mountDbsBrainSection(section!)
  else if (page === 'anatomy') (await import('./simulations/prosect/ProsectSection')).mountProsectSection(section!)
  else if (page === 'black-hole') (await import('./simulations/blackhole/BlackHoleSection')).mountBlackHoleSection(section!)
  else if (page === 'project-64') (await import('./simulations/project64/Project64Section')).mountProject64Section(section!)
  else if (page === 'marchhold') (await import('./pages/marchhold')).mountMarchHold(section!)
  else if (page === 'admin') (await import('./admin/adminPage')).mountAdminPage(section!)
  // Jump to an anchor such as /black-hole/#wallpaper-download once the section exists.
  if (location.hash) document.getElementById(decodeURIComponent(location.hash.slice(1)))?.scrollIntoView()

  syncEmptyTextBoxes(SITE_CONTENT)
  watchOverrides(app, () => SITE_CONTENT.textOverrides)

  // Only the admin, signed in on /admin/, loads the editor; visitors never download it.
  if (admin && page !== 'admin') (await import('./admin/editor')).mountAdminEditor()
}

void start()
