import { SITE_CONTENT } from './siteContent'

export type PageId = 'home' | 'research' | 'anatomy' | 'black-hole' | 'project-64' | 'marchhold' | 'admin'

/** Escapes text for safe insertion into HTML. */
export function esc(text: string): string {
  return text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
}

/** Page addresses. /Prosect/ is the Prosect repo's iPhone app; /prosect/ and /AnatomyViz/ are redirects to it (public/). */
export const PAGE_HREF: Record<PageId, string> = {
  home: '/',
  research: '/research/',
  anatomy: '/anatomy/',
  marchhold: 'https://playmarchhold.com/', // its own site; /marchhold/ redirects there (public/)
  'black-hole': '/black-hole/',
  'project-64': '/project-64/',
  admin: '/admin/', // the site owner's sign-in (not in the menu)
}

const GITHUB_ICON = `<svg class="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12"/></svg>`
const LINKEDIN_ICON = `<svg class="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24" aria-hidden="true"><path d="M20.447 20.452h-3.554v-5.569c0-1.328-.027-3.037-1.852-3.037-1.853 0-2.136 1.445-2.136 2.939v5.667H9.351V9h3.414v1.561h.046c.477-.9 1.637-1.85 3.37-1.85 3.601 0 4.267 2.37 4.267 5.455v6.286zM5.337 7.433a2.062 2.062 0 01-2.063-2.065 2.064 2.064 0 112.063 2.065zm1.782 13.019H3.555V9h3.564v11.452zM22.225 0H1.771C.792 0 0 .774 0 1.729v20.542C0 23.227.792 24 1.771 24h20.451C23.2 24 24 23.227 24 22.271V1.729C24 .774 23.2 0 22.222 0h.003z"/></svg>`

function navLink(page: PageId, current: PageId, key: string, label: string): string {
  const active = page === current
  return `
    <a href="${PAGE_HREF[page]}" ${active ? 'aria-current="page"' : ''}
       class="shrink-0 px-2.5 py-1.5 rounded-lg transition ${active ? 'text-white bg-slate-800/90 border border-slate-700/80' : 'text-slate-300 hover:text-white hover:bg-slate-800/80 border border-transparent'}">
      <span data-edit-key="${key}">${esc(label)}</span>
    </a>`
}

export function renderHeader(current: PageId): string {
  const { identity, nav, dbs } = SITE_CONTENT
  return `
  <header class="sticky top-0 z-50 backdrop-blur-xl bg-[#05070d]/85 border-b border-slate-800/80">
    <div class="max-w-[1520px] mx-auto px-4 sm:px-6 lg:px-8 py-2 lg:py-0 lg:h-16 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-2 lg:gap-4">
      <div class="flex items-center justify-between gap-2">
        <a href="/" class="flex items-center gap-2.5 group shrink-0">
          <span class="w-8 h-8 rounded-lg bg-gradient-to-br from-rose-500/25 via-indigo-500/20 to-sky-400/25 border border-slate-700/80 flex items-center justify-center font-mono text-xs font-bold text-white group-hover:border-rose-400/60 transition">BN</span>
          <div class="flex flex-col">
            <span data-edit-box data-edit-key="identity.fullName" class="font-display font-bold text-sm sm:text-base tracking-tight text-white">${esc(identity.fullName)}</span>
            <span data-edit-box data-edit-key="identity.tagline" class="text-[10px] font-mono text-slate-400">${esc(identity.tagline)}</span>
          </div>
        </a>
        <div class="flex lg:hidden items-center gap-1.5">
          <a href="${identity.githubUrl}" target="_blank" rel="noopener noreferrer" aria-label="GitHub Profile"
             class="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-slate-900 text-slate-200 border border-slate-700/80 text-[11px] font-medium">${GITHUB_ICON}<span>GitHub</span></a>
          <a href="${identity.linkedinUrl}" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn Profile"
             class="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#0a66c2]/20 text-sky-200 border border-[#0a66c2]/45 text-[11px] font-medium">${LINKEDIN_ICON}<span>LinkedIn</span></a>
        </div>
      </div>

      <nav aria-label="Pages" class="flex items-center gap-1.5 sm:gap-2 text-xs font-medium overflow-x-auto no-scrollbar whitespace-nowrap">
        ${navLink('home', current, 'nav.home', nav.home)}
        ${navLink('research', current, 'nav.dbsResearch', nav.dbsResearch)}
        ${navLink('anatomy', current, 'nav.prosect', nav.prosect)}
        ${navLink('marchhold', current, 'nav.marchhold', nav.marchhold)}
        ${navLink('black-hole', current, 'nav.blackHole', nav.blackHole)}
        ${navLink('project-64', current, 'nav.project64', nav.project64)}
        <span class="hidden lg:block w-px h-5 bg-slate-800 mx-1"></span>
        <a href="${identity.githubUrl}" target="_blank" rel="noopener noreferrer" aria-label="GitHub Profile"
           class="hidden lg:inline-flex shrink-0 items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-slate-200 border border-slate-700/80 transition">${GITHUB_ICON}<span>GitHub</span></a>
        <a href="${identity.linkedinUrl}" target="_blank" rel="noopener noreferrer" aria-label="LinkedIn Profile"
           class="hidden lg:inline-flex shrink-0 items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#0a66c2]/20 hover:bg-[#0a66c2]/30 text-sky-200 border border-[#0a66c2]/45 transition">${LINKEDIN_ICON}<span>LinkedIn</span></a>
        <a href="${dbs.paper.url}" target="_blank" rel="noopener noreferrer"
           class="hidden xl:inline-flex shrink-0 items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-200 border border-rose-500/35 transition">
          <span data-edit-key="nav.paperButton">${esc(nav.paperButton)}</span> &nearr;
        </a>
      </nav>
    </div>
  </header>`
}

export function renderFooter(): string {
  const { identity, dbs, blackHole, footer, nav } = SITE_CONTENT
  return `
  <footer class="border-t border-slate-800/80 bg-slate-950/90">
    <div class="max-w-[1520px] mx-auto px-4 sm:px-6 lg:px-8 py-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-400">
      <div class="space-y-1">
        <p class="font-semibold text-slate-200">&copy; ${new Date().getFullYear()} <span data-edit-key="footer.copyrightName">${esc(footer.copyrightName)}</span></p>
        <p data-edit-box data-edit-key="footer.note" class="whitespace-pre-line">${esc(footer.note)}</p>
      </div>
      <div class="flex flex-wrap items-center gap-4 font-mono text-[11px]">
        <a href="${dbs.paper.url}" target="_blank" rel="noopener noreferrer" class="hover:text-rose-300 transition">DBS Paper (DOI: ${esc(dbs.paper.doi)})</a>
        <a href="${PAGE_HREF.anatomy}" class="hover:text-emerald-300 transition">${esc(nav.prosect)}</a>
        <a href="${blackHole.download.downloadUrl}" download="${blackHole.download.fileName}" class="hover:text-sky-300 transition">Black Hole Wallpaper (.exe)</a>
        <a href="${identity.githubUrl}" target="_blank" rel="noopener noreferrer" class="hover:text-white transition">GitHub</a>
        <a href="${identity.linkedinUrl}" target="_blank" rel="noopener noreferrer" class="hover:text-sky-300 transition">LinkedIn</a>
      </div>
    </div>
  </footer>`
}
