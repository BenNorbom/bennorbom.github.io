import { SITE_CONTENT } from '../siteContent'
import { esc, PAGE_HREF, type PageId } from '../layout'

type CardKey = keyof typeof SITE_CONTENT.home.cards

const CARDS: { key: CardKey; page: PageId; accent: string; glow: string }[] = [
  { key: 'research', page: 'research', accent: 'text-rose-300 border-rose-500/30 hover:border-rose-400/60', glow: 'from-rose-500/15' },
  { key: 'prosect', page: 'anatomy', accent: 'text-emerald-300 border-emerald-500/30 hover:border-emerald-400/60', glow: 'from-emerald-500/15' },
  { key: 'blackHole', page: 'black-hole', accent: 'text-sky-300 border-sky-500/30 hover:border-sky-400/60', glow: 'from-sky-500/15' },
  { key: 'marchhold', page: 'marchhold', accent: 'text-yellow-200 border-yellow-600/30 hover:border-yellow-400/60', glow: 'from-yellow-600/15' },
  { key: 'project64', page: 'project-64', accent: 'text-amber-300 border-amber-500/30 hover:border-amber-400/60', glow: 'from-amber-500/15' },
]

export function renderHome(): string {
  const { hero, home } = SITE_CONTENT
  const cards = CARDS.map(({ key, page, accent, glow }) => {
    const c = home.cards[key]
    return `
      <a href="${PAGE_HREF[page]}"
         class="group relative overflow-hidden rounded-2xl bg-slate-900/75 border ${accent} p-5 sm:p-6 flex flex-col gap-2.5 shadow-lg transition">
        <div class="pointer-events-none absolute inset-0 bg-gradient-to-br ${glow} to-transparent opacity-60"></div>
        <h3 data-edit-key="home.cards.${key}.title" class="relative text-lg font-bold tracking-tight text-white">${esc(c.title)}</h3>
        <p data-edit-key="home.cards.${key}.blurb" class="relative text-sm text-slate-300 leading-relaxed flex-1 whitespace-pre-line">${esc(c.blurb)}</p>
        <span class="relative inline-flex items-center gap-1.5 text-xs font-semibold ${accent.split(' ')[0]}">
          <span data-edit-key="home.cards.${key}.cta">${esc(c.cta)}</span>
          <span class="transition group-hover:translate-x-0.5">&rarr;</span>
        </span>
      </a>`
  }).join('')

  return `
    <section class="border-b border-slate-800/60 bg-[radial-gradient(ellipse_at_top_left,rgba(244,63,94,0.08),transparent_55%),radial-gradient(ellipse_at_top_right,rgba(14,165,233,0.08),transparent_55%)]">
      <div class="max-w-[1520px] mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-14 flex flex-col gap-5">
        <div class="space-y-1.5 max-w-4xl">
          <div data-edit-box style="${hero.eyebrow.trim() ? '' : 'display:none'}" class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-slate-900/90 border border-slate-700/80 text-[11px] font-mono tracking-wider uppercase text-slate-300">
            <span data-edit-key="hero.eyebrow">${esc(hero.eyebrow)}</span>
          </div>
          <h1 data-edit-box data-edit-key="hero.heading" class="text-3xl sm:text-5xl font-bold tracking-tight text-white">${esc(hero.heading)}</h1>
          <p data-edit-box data-edit-key="hero.subheading" class="text-base sm:text-lg text-slate-200 font-medium whitespace-pre-line">${esc(hero.subheading.trim())}</p>
        </div>
        <div data-edit-box class="rounded-2xl bg-slate-900/75 border border-slate-800/90 p-5 sm:p-7 shadow-lg space-y-2.5 max-w-4xl">
          <h2 data-edit-key="hero.aboutTitle" class="text-base sm:text-lg font-bold tracking-tight text-white">${esc(hero.aboutTitle.trim())}</h2>
          <p data-edit-key="hero.description" class="text-sm sm:text-[15px] text-slate-200 leading-7 whitespace-pre-line">${esc(hero.description.trim())}</p>
        </div>
      </div>
    </section>

    <section>
      <div class="max-w-[1520px] mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12 flex flex-col gap-5">
        <h2 data-edit-box data-edit-key="home.exploreTitle" class="text-xl sm:text-2xl font-bold tracking-tight text-white">${esc(home.exploreTitle)}</h2>
        <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">${cards}</div>
      </div>
    </section>`
}
