import { SITE_CONTENT } from '../../siteContent'
import { esc } from '../../layout'

const REPO = 'BenNorbom/Prosect'
/** Used until (or if) the newest release can't be looked up: the releases page always lists the installers. */
const RELEASES_URL = `https://github.com/${REPO}/releases/latest`
const IMG = '/images/prosect'

type Platform = 'windows' | 'mac' | 'iphone'
type Desktop = Exclude<Platform, 'iphone'>
type ShowcaseKey = keyof typeof SITE_CONTENT.prosect.showcase
type FeatureKey = keyof typeof SITE_CONTENT.prosect.features

const INSTALLER: Record<Desktop, RegExp> = {
  windows: /^(Prosect|AnatomyViz)-Setup-.*\.exe$/i, // releases before v1.3.1 were named AnatomyViz
  mac: /^Prosect-.*\.dmg$/i,
}

const SHOWCASE_IMAGE: Record<ShowcaseKey, { src: string; alt: string }> = {
  s1: { src: 'lesson-build-up.webp', alt: 'A Prosect lesson introducing teres major, with its origin on the scapula in green and its insertion on the humerus in purple' },
  s2: { src: 'quiz-pins.webp', alt: 'A Prosect quiz asking to label numbered pins on the pectoral and shoulder muscles' },
  s3: { src: 'explore-aortic-arch.webp', alt: 'Prosect showing the arch of the aorta highlighted inside a see-through chest' },
}

const ICON = {
  windows: '<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/>',
  mac: '<path d="M4 5a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v10H4z"/><path d="M2 19h20"/>',
  iphone: '<rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M11 18h2"/>',
  f1: '<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>',
  f2: '<path d="M9 12l2 2 4-4"/><path d="M12 3l7 3v5c0 4.5-3 8.3-7 10-4-1.7-7-5.5-7-10V6z"/>',
  f3: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/><path d="M12 1v4M12 19v4M1 12h4M19 12h4"/>',
  f4: '<path d="M17.5 19a4.5 4.5 0 1 0-1.4-8.8A6 6 0 0 0 4.5 12 3.5 3.5 0 0 0 6 19z"/>',
  download: '<path d="M12 3v12M7 10l5 5 5-5"/><path d="M5 21h14"/>',
  external: '<path d="M7 17L17 7M9 7h8v8"/>',
} as const

const svg = (paths: string, cls: string) =>
  `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`

/** The visitor's device, so their download can be offered first. */
function visitorPlatform(): Platform {
  const ua = navigator.userAgent
  if (/iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1)) return 'iphone'
  return /Mac/i.test(navigator.platform || ua) ? 'mac' : 'windows'
}

const href = (p: Platform) => (p === 'iphone' ? SITE_CONTENT.prosect.download.iphone.url : RELEASES_URL)
const external = (p: Platform) => (p === 'iphone' ? 'target="_blank" rel="noopener noreferrer"' : '')

/** Points every download button at the newest release's installers and shows the version and size. */
async function linkLatestInstallers(container: HTMLElement, mine: Platform): Promise<void> {
  const heroNote = container.querySelector<HTMLElement>('#avHeroNote')
  try {
    const res = await fetch(`https://api.github.com/repos/${REPO}/releases/latest`, { headers: { Accept: 'application/vnd.github+json' } })
    if (!res.ok) throw new Error(String(res.status))
    const release = (await res.json()) as { tag_name: string; assets: { name: string; size: number; browser_download_url: string }[] }
    const version = `Version ${release.tag_name.replace(/^v/, '')}`
    for (const platform of ['windows', 'mac'] as Desktop[]) {
      const asset = release.assets.find((a) => INSTALLER[platform].test(a.name))
      if (!asset) continue
      container.querySelectorAll<HTMLAnchorElement>(`[data-installer="${platform}"]`).forEach((a) => (a.href = asset.browser_download_url))
      const note = `${version} · ${Math.round(asset.size / 1e6)} MB`
      container.querySelector<HTMLElement>(`#avSize-${platform}`)!.textContent = note
      if (platform === mine && heroNote) heroNote.textContent = `${note} · Free`
    }
  } catch {
    for (const platform of ['windows', 'mac'] as Desktop[]) container.querySelector<HTMLElement>(`#avSize-${platform}`)!.textContent = 'Opens the latest release on GitHub'
    if (heroNote && mine !== 'iphone') heroNote.textContent = 'Free · opens the latest release on GitHub'
  }
}

/** An app screenshot in a window frame. */
function screenshot(src: string, alt: string, eager = false): string {
  return `
    <figure class="relative rounded-xl overflow-hidden border border-white/10 bg-[#111318] shadow-2xl shadow-black/60">
      <div class="flex items-center gap-1.5 px-3.5 h-7 sm:h-8 border-b border-white/[0.06] bg-[#17191f]" aria-hidden="true">
        <span class="w-2.5 h-2.5 rounded-full bg-white/15"></span>
        <span class="w-2.5 h-2.5 rounded-full bg-white/15"></span>
        <span class="w-2.5 h-2.5 rounded-full bg-white/15"></span>
      </div>
      <img src="${IMG}/${src}" alt="${esc(alt)}" width="1400" height="880" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async" class="block w-full h-auto" />
    </figure>`
}

function steps(platform: Platform): string {
  const group = SITE_CONTENT.prosect.install[platform] as Record<string, string>
  return Object.keys(group)
    .filter((k) => /^step\d+$/.test(k))
    .sort((a, b) => Number(a.slice(4)) - Number(b.slice(4)))
    .map(
      (k, i) => `
        <li data-edit-box class="flex gap-3">
          <span class="shrink-0 w-5 h-5 mt-0.5 rounded-full bg-white/[0.06] text-slate-400 text-[11px] font-semibold flex items-center justify-center">${i + 1}</span>
          <span data-edit-key="prosect.install.${platform}.${k}" class="text-sm text-slate-400 leading-relaxed whitespace-pre-line">${esc(group[k])}</span>
        </li>`,
    )
    .join('')
}

function platformCard(platform: Platform, mine: Platform): string {
  const d = SITE_CONTENT.prosect.download
  const p = d[platform]
  const isMine = platform === mine
  const button = isMine
    ? 'bg-emerald-500 hover:bg-emerald-400 text-slate-950'
    : 'bg-white/[0.07] hover:bg-white/[0.12] text-white ring-1 ring-inset ring-white/10'
  return `
    <div id="get-${platform}" class="scroll-mt-24 flex flex-col rounded-2xl p-6 sm:p-7 border ${
      isMine ? 'border-emerald-500/40 bg-emerald-500/[0.04]' : 'border-white/[0.08] bg-white/[0.02]'
    }">
      <div class="flex items-center gap-3">
        <span class="w-10 h-10 rounded-xl flex items-center justify-center ${isMine ? 'bg-emerald-500/15 text-emerald-300' : 'bg-white/[0.06] text-slate-300'}">${svg(ICON[platform], 'w-5 h-5')}</span>
        <h3 data-edit-key="prosect.download.${platform}.name" class="text-lg font-semibold text-white">${esc(p.name)}</h3>
      </div>
      <p data-edit-box data-edit-key="prosect.download.${platform}.requirement" class="mt-4 text-sm text-slate-400 leading-relaxed">${esc(p.requirement)}</p>
      <div class="mt-auto pt-6 flex flex-col gap-2">
        <a ${platform === 'iphone' ? '' : `data-installer="${platform}"`} href="${href(platform)}" ${external(platform)}
           class="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-xl text-sm font-semibold transition ${button}">
          ${svg(platform === 'iphone' ? ICON.external : ICON.download, 'w-4 h-4')}
          <span data-edit-key="prosect.download.${platform}.buttonLabel">${esc(p.buttonLabel)}</span>
        </a>
        <span ${platform === 'iphone' ? '' : `id="avSize-${platform}"`} data-no-edit class="h-4 text-center text-[11px] font-mono text-slate-500">${
          platform === 'iphone' ? 'bennorbom.github.io/Prosect' : '&nbsp;'
        }</span>
      </div>
      <details class="group mt-5 pt-5 border-t border-white/[0.07]">
        <summary class="flex items-center justify-between cursor-pointer list-none text-sm font-medium text-slate-300 hover:text-white [&::-webkit-details-marker]:hidden">
          <span data-edit-key="prosect.download.stepsLabel">${esc(d.stepsLabel)}</span>
          <svg class="w-4 h-4 text-slate-500 transition group-open:rotate-180" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg>
        </summary>
        <ol class="mt-4 flex flex-col gap-3">${steps(platform)}</ol>
      </details>
    </div>`
}

export function mountProsectSection(container: HTMLElement): void {
  const c = SITE_CONTENT.prosect
  const mine = visitorPlatform()
  const others = (['windows', 'mac', 'iphone'] as Platform[]).filter((p) => p !== mine)

  const showcase = (Object.keys(c.showcase) as ShowcaseKey[])
    .map((k, i) => {
      const s = c.showcase[k]
      return `
        <div class="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14 items-center">
          <div class="lg:col-span-5 ${i % 2 ? 'lg:order-last' : ''}">
            <p data-edit-box data-edit-key="prosect.showcase.${k}.kicker" class="text-sm font-semibold text-emerald-400">${esc(s.kicker)}</p>
            <h2 data-edit-box data-edit-key="prosect.showcase.${k}.title" class="mt-2 text-2xl sm:text-3xl font-bold tracking-tight text-white text-balance">${esc(s.title)}</h2>
            <p data-edit-box data-edit-key="prosect.showcase.${k}.text" class="mt-4 text-base sm:text-[17px] text-slate-400 leading-relaxed whitespace-pre-line text-pretty">${esc(s.text)}</p>
          </div>
          <div class="lg:col-span-7">${screenshot(SHOWCASE_IMAGE[k].src, SHOWCASE_IMAGE[k].alt)}</div>
        </div>`
    })
    .join('')

  const features = (Object.keys(c.features) as FeatureKey[])
    .map(
      (k) => `
        <div data-edit-box class="pt-6 border-t border-white/10">
          ${svg(ICON[k], 'w-5 h-5 text-emerald-400')}
          <h3 data-edit-key="prosect.features.${k}.title" class="mt-4 text-[15px] font-semibold text-white">${esc(c.features[k].title)}</h3>
          <p data-edit-key="prosect.features.${k}.text" class="mt-1.5 text-sm text-slate-400 leading-relaxed whitespace-pre-line">${esc(c.features[k].text)}</p>
        </div>`,
    )
    .join('')

  container.innerHTML = `
    <div class="max-w-6xl mx-auto px-5 sm:px-8">

      <section class="pt-12 sm:pt-20 pb-20 sm:pb-28 grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-10 items-center">
        <div class="lg:col-span-5">
          <div class="flex items-center gap-3">
            <img src="${IMG}/icon.png" alt="" width="44" height="44" class="w-11 h-11 rounded-[11px] ring-1 ring-white/10" />
            <span data-edit-box data-edit-key="prosect.hero.eyebrow" class="text-sm font-medium text-slate-400">${esc(c.hero.eyebrow)}</span>
          </div>
          <h1 data-edit-box data-edit-key="prosect.hero.title" class="mt-7 text-4xl sm:text-5xl lg:text-[3.4rem] font-bold tracking-tight text-white leading-[1.06] text-balance">${esc(c.hero.title)}</h1>
          <p data-edit-box data-edit-key="prosect.hero.tagline" class="mt-6 text-lg text-slate-400 leading-relaxed max-w-xl text-pretty">${esc(c.hero.tagline)}</p>
          <div class="mt-9 flex flex-col items-start gap-3">
            <a ${mine === 'iphone' ? '' : `data-installer="${mine}"`} href="${href(mine)}" ${external(mine)}
               class="inline-flex items-center gap-2.5 h-12 px-6 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[15px] font-semibold transition shadow-[0_10px_40px_-10px_rgba(16,185,129,0.6)]">
              ${svg(mine === 'iphone' ? ICON.external : ICON.download, 'w-[18px] h-[18px]')}
              <span data-edit-key="prosect.download.${mine}.buttonLabel">${esc(c.download[mine].buttonLabel)}</span>
            </a>
            <p class="text-[13px] text-slate-500">
              <span id="avHeroNote" data-no-edit class="font-mono text-xs">${mine === 'iphone' ? 'Free · no download needed' : '&nbsp;'}</span>
            </p>
            <p class="text-sm text-slate-400">
              <span data-edit-key="prosect.hero.alsoLabel">${esc(c.hero.alsoLabel)}</span>
              ${others
                .map((p) => `<a href="#get-${p}" class="text-slate-200 hover:text-emerald-300 underline decoration-white/20 underline-offset-4 transition">${esc(c.download[p].name)}</a>`)
                .join(' <span class="text-slate-500 px-0.5">·</span> ')}
            </p>
          </div>
        </div>
        <div class="lg:col-span-7 relative">
          <div aria-hidden="true" class="absolute -inset-10 bg-[radial-gradient(closest-side,rgba(16,185,129,0.18),transparent)] blur-2xl"></div>
          <div class="relative">${screenshot('explore-body.webp', 'Prosect showing the full muscular system of the human body in 3D, with a searchable list of structures', true)}</div>
        </div>
      </section>

      <section class="pb-24 sm:pb-32 flex flex-col gap-20 sm:gap-28">${showcase}</section>

      <section class="pb-24 sm:pb-32 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-8 gap-y-10">${features}</section>

      <section id="prosect-download" class="scroll-mt-20 pb-24 sm:pb-28">
        <div class="text-center max-w-2xl mx-auto">
          <h2 data-edit-box data-edit-key="prosect.download.title" class="text-3xl sm:text-4xl font-bold tracking-tight text-white">${esc(c.download.title)}</h2>
          <p data-edit-box data-edit-key="prosect.download.subtitle" class="mt-4 text-lg text-slate-400">${esc(c.download.subtitle)}</p>
        </div>
        <div class="mt-12 grid grid-cols-1 md:grid-cols-3 gap-5 items-start">
          ${(['windows', 'mac', 'iphone'] as Platform[]).map((p) => platformCard(p, mine)).join('')}
        </div>
        <div class="mt-12 max-w-3xl mx-auto text-center">
          <h3 data-edit-box data-edit-key="prosect.install.updates.title" class="text-sm font-semibold text-slate-200">${esc(c.install.updates.title)}</h3>
          <p data-edit-box data-edit-key="prosect.install.updates.text" class="mt-2 text-sm text-slate-500 leading-relaxed whitespace-pre-line">${esc(c.install.updates.text)}</p>
          <a href="https://github.com/${REPO}/releases" target="_blank" rel="noopener noreferrer" class="mt-4 inline-flex items-center gap-1 text-sm text-slate-300 hover:text-emerald-300 transition">
            <span data-edit-key="prosect.download.releasesLabel">${esc(c.download.releasesLabel)}</span> ${svg(ICON.external, 'w-3.5 h-3.5')}
          </a>
        </div>
      </section>

      <div class="py-8 border-t border-white/[0.07] flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4">
        <p data-edit-box data-edit-key="prosect.credits" class="text-xs text-slate-500 leading-relaxed max-w-3xl">${esc(c.credits)}</p>
        <a href="https://github.com/${REPO}" target="_blank" rel="noopener noreferrer" class="shrink-0 inline-flex items-center gap-1 text-xs text-slate-400 hover:text-white transition">
          <span data-edit-key="prosect.sourceLabel">${esc(c.sourceLabel)}</span> ${svg(ICON.external, 'w-3 h-3')}
        </a>
      </div>
    </div>`

  void linkLatestInstallers(container, mine)
}
