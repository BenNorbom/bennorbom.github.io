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
type StatKey = keyof typeof SITE_CONTENT.prosect.stats

const INSTALLER: Record<Desktop, RegExp> = {
  windows: /^(Prosect|AnatomyViz)-Setup-.*\.exe$/i, // releases before v1.3.1 were named AnatomyViz
  mac: /^Prosect-.*\.dmg$/i,
}

/**
 * App screenshots (e2e/site-shots.spec.ts in the Prosect repo): the app laid out in a 1000x625 window and rendered
 * at 2.5x, shown about 1150 px wide, so the app's own text appears a little larger than in the app itself. Small
 * screens get the phone app instead (390x844 at 3x), which stays readable at phone width. w and h are CSS sizes.
 */
const SHOT = {
  hero: {
    src: 'hero.webp', w: 1000, h: 625,
    alt: 'A Prosect lesson introducing biceps brachii: its origin on the scapula glows green and its insertion on the radius glows purple, with its facts and the origin of its name',
    phone: 'phone-hero.webp',
  },
  s1: {
    src: 'lesson.webp', w: 932, h: 625,
    alt: 'A Prosect lesson introducing teres major: its origin on the scapula glows green and its insertion on the humerus glows purple, with its facts and the origin of its name',
    phone: 'phone-lesson.webp',
  },
  s2: { src: 'pins.webp', w: 932, h: 625, alt: 'A Prosect pin-labelling round on the shoulder muscles, with numbered pins on the model and the names to place', phone: 'phone-pins.webp' },
  s3: {
    src: 'explore.webp', w: 932, h: 625,
    alt: 'Prosect Explore with the bones, arteries, veins and nerves of the chest shown and the clavicle selected, with the origin of its name',
    phone: 'phone-explore.webp',
  },
} as const
const PHONE = { w: 390, h: 844 }

const ICON = {
  windows: '<rect x="2" y="3" width="20" height="14" rx="2"/><path d="M8 21h8M12 17v4"/>',
  mac: '<path d="M4 5a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v10H4z"/><path d="M2 19h20"/>',
  iphone: '<rect x="6" y="2" width="12" height="20" rx="2.5"/><path d="M11 18h2"/>',
  f1: '<path d="M21 12a9 9 0 1 1-3-6.7L21 8"/><path d="M21 3v5h-5"/>',
  f2: '<path d="M9 12l2 2 4-4"/><path d="M12 3l7 3v5c0 4.5-3 8.3-7 10-4-1.7-7-5.5-7-10V6z"/>',
  f3: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="3"/><path d="M12 1v4M12 19v4M1 12h4M19 12h4"/>',
  f4: '<path d="M4 19.5V5a2 2 0 0 1 2-2h13v15H6a2 2 0 0 0-2 2z"/><path d="M4 19.5A2 2 0 0 0 6 21h13"/><path d="M9 8h6M9 11h4"/>',
  download: '<path d="M12 3v12M7 10l5 5 5-5"/><path d="M5 21h14"/>',
  plus: '<rect x="3.5" y="3.5" width="17" height="17" rx="4"/><path d="M12 8v8M8 12h8"/>',
  external: '<path d="M7 17L17 7M9 7h8v8"/>',
  arrowDown: '<path d="M12 5v14M6 13l6 6 6-6"/>',
} as const

const svg = (paths: string, cls: string) =>
  `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`

/** The visitor's device, so their download can be offered first. iPads report themselves as Macs with touch. */
function visitorPlatform(): Platform {
  const ua = navigator.userAgent
  if (/iPhone|iPad|iPod/i.test(ua) || (/Macintosh/i.test(ua) && navigator.maxTouchPoints > 1)) return 'iphone'
  return /Mac/i.test(navigator.platform || ua) ? 'mac' : 'windows'
}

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
      if (platform === mine && heroNote) heroNote.textContent = `Free · ${note}`
    }
  } catch {
    for (const platform of ['windows', 'mac'] as Desktop[]) container.querySelector<HTMLElement>(`#avSize-${platform}`)!.textContent = 'Opens the latest release on GitHub'
    if (heroNote && mine !== 'iphone') heroNote.textContent = 'Free · opens the latest release on GitHub'
  }
}

/** A screenshot of the app; on small screens the phone app's version. `chrome` adds a window title bar. */
function shot(key: keyof typeof SHOT, opts: { chrome?: boolean; eager?: boolean } = {}): string {
  const s = SHOT[key]
  return `
    <figure class="relative mx-auto max-w-[360px] sm:max-w-none rounded-[1.75rem] sm:rounded-2xl overflow-hidden bg-[#121419] ring-1 ring-white/10 shadow-[0_40px_120px_-40px_rgba(0,0,0,0.9)]">
      ${
        opts.chrome
          ? `<div class="hidden sm:flex items-center gap-2 px-4 h-9 border-b border-white/[0.06] bg-[#181a20]" aria-hidden="true">
               <span class="w-3 h-3 rounded-full bg-white/[0.12]"></span><span class="w-3 h-3 rounded-full bg-white/[0.12]"></span><span class="w-3 h-3 rounded-full bg-white/[0.12]"></span>
             </div>`
          : ''
      }
      <picture>
        <source media="(max-width: 639px)" srcset="${IMG}/${s.phone}" width="${PHONE.w}" height="${PHONE.h}" />
        <img src="${IMG}/${s.src}" alt="${esc(s.alt)}" width="${s.w}" height="${s.h}" ${opts.eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async" class="block w-full h-auto" />
      </picture>
    </figure>`
}

/** Primary call to action for the visitor's own platform. */
function primaryButton(mine: Platform, size: 'lg' | 'md' = 'lg'): string {
  const c = SITE_CONTENT.prosect.download
  const attrs = mine === 'iphone' ? `href="${c.iphone.url}"` : `data-installer="${mine}" href="${RELEASES_URL}"`
  const dims = size === 'lg' ? 'h-12 px-7 text-[15px]' : 'h-11 px-6 text-sm'
  return `
    <a ${attrs} class="inline-flex items-center justify-center gap-2.5 ${dims} rounded-full bg-white text-slate-950 font-semibold hover:bg-emerald-200 transition">
      ${svg(mine === 'iphone' ? ICON.plus : ICON.download, 'w-[18px] h-[18px]')}
      <span data-edit-key="prosect.download.${mine}.buttonLabel">${esc(c[mine].buttonLabel)}</span>
    </a>`
}

function steps(platform: Platform): string {
  const group = SITE_CONTENT.prosect.install[platform] as Record<string, string>
  return Object.keys(group)
    .filter((k) => /^step\d+$/.test(k))
    .sort((a, b) => Number(a.slice(4)) - Number(b.slice(4)))
    .map(
      (k, i) => `
        <li data-edit-box class="flex gap-3">
          <span class="shrink-0 w-5 h-5 mt-0.5 rounded-full bg-white/[0.07] text-slate-400 text-[11px] font-semibold flex items-center justify-center">${i + 1}</span>
          <span data-edit-key="prosect.install.${platform}.${k}" class="text-sm text-slate-400 leading-relaxed whitespace-pre-line">${esc(group[k])}</span>
        </li>`,
    )
    .join('')
}

function platformCard(platform: Platform, mine: Platform): string {
  const d = SITE_CONTENT.prosect.download
  const p = d[platform]
  const isMine = platform === mine
  // An iPhone card seen on a computer offers a code to scan: opening the phone app on a computer is no use.
  const qr = platform === 'iphone' && mine !== 'iphone'
  const button = isMine ? 'bg-white text-slate-950 hover:bg-emerald-200' : 'bg-white/[0.06] text-white hover:bg-white/[0.11] ring-1 ring-inset ring-white/10'
  const action = qr
    ? `<div class="flex items-center gap-4">
         <img src="${IMG}/iphone-qr.svg" alt="QR code for bennorbom.github.io/Prosect" width="96" height="96" class="shrink-0 w-24 h-24 rounded-lg bg-white p-2" />
         <p data-edit-box data-edit-key="prosect.download.iphone.qrNote" class="text-[13px] text-slate-400 leading-relaxed">${esc(d.iphone.qrNote)}</p>
       </div>
       <a href="${d.iphone.url}" target="_blank" rel="noopener noreferrer" data-no-edit class="h-4 text-center text-[11px] font-mono text-slate-500 hover:text-slate-300 transition">bennorbom.github.io/Prosect</a>`
    : `<a ${platform === 'iphone' ? `href="${d.iphone.url}"` : `data-installer="${platform}" href="${RELEASES_URL}"`}
          class="inline-flex items-center justify-center gap-2 h-11 px-5 rounded-full text-sm font-semibold transition ${button}">
         ${svg(platform === 'iphone' ? ICON.plus : ICON.download, 'w-4 h-4')}
         <span data-edit-key="prosect.download.${platform}.buttonLabel">${esc(p.buttonLabel)}</span>
       </a>
       <span ${platform === 'iphone' ? '' : `id="avSize-${platform}"`} data-no-edit class="h-4 text-center text-[11px] font-mono text-slate-500">${
         platform === 'iphone' ? 'bennorbom.github.io/Prosect' : '&nbsp;'
       }</span>`
  return `
    <div id="get-${platform}" class="scroll-mt-24 flex flex-col rounded-3xl p-7 ${isMine ? 'bg-white/[0.05] ring-1 ring-emerald-400/30' : 'bg-white/[0.025] ring-1 ring-white/[0.07]'}">
      <div class="flex items-center gap-3">
        <span class="text-slate-300">${svg(ICON[platform], 'w-5 h-5')}</span>
        <h3 data-edit-key="prosect.download.${platform}.name" class="text-lg font-semibold text-white">${esc(p.name)}</h3>
      </div>
      <p data-edit-box data-edit-key="prosect.download.${platform}.requirement" class="mt-3 text-sm text-slate-400 leading-relaxed min-h-[2.75rem]">${esc(p.requirement)}</p>
      <div class="mt-6 flex flex-col justify-center gap-2.5 md:min-h-[8.25rem]">${action}</div>
      <details class="group mt-6 pt-5 border-t border-white/[0.07]">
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

  const stats = (Object.keys(c.stats) as StatKey[])
    .map(
      (k) => `
        <div data-edit-box class="text-center">
          <div data-edit-key="prosect.stats.${k}.value" class="font-display text-3xl sm:text-5xl font-semibold tracking-tight text-white">${esc(c.stats[k].value)}</div>
          <div data-edit-key="prosect.stats.${k}.label" class="mt-2 text-xs sm:text-sm text-slate-400 text-balance">${esc(c.stats[k].label)}</div>
        </div>`,
    )
    .join('')

  const showcase = (Object.keys(c.showcase) as ShowcaseKey[])
    .map((k, i) => {
      const s = c.showcase[k]
      return `
        <div>
          <div class="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-10 items-end">
            <div class="lg:col-span-6">
              <p class="flex items-center gap-3 text-sm font-medium text-emerald-300">
                <span class="font-mono text-xs text-emerald-400/60">0${i + 1}</span>
                <span data-edit-box data-edit-key="prosect.showcase.${k}.kicker">${esc(s.kicker)}</span>
              </p>
              <h2 data-edit-box data-edit-key="prosect.showcase.${k}.title" class="mt-4 text-3xl sm:text-[2.6rem] font-semibold tracking-tight text-white leading-[1.08] text-balance">${esc(s.title)}</h2>
            </div>
            <p data-edit-box data-edit-key="prosect.showcase.${k}.text" class="lg:col-span-5 lg:col-start-8 text-base sm:text-[17px] text-slate-400 leading-relaxed whitespace-pre-line text-pretty">${esc(s.text)}</p>
          </div>
          <div class="mt-10 sm:mt-12 max-w-6xl mx-auto">${shot(k)}</div>
        </div>`
    })
    .join('')

  const features = (Object.keys(c.features) as FeatureKey[])
    .map(
      (k) => `
        <div data-edit-box>
          <span class="inline-flex w-10 h-10 rounded-xl items-center justify-center bg-emerald-400/10 text-emerald-300">${svg(ICON[k], 'w-5 h-5')}</span>
          <h3 data-edit-key="prosect.features.${k}.title" class="mt-5 text-base font-semibold text-white">${esc(c.features[k].title)}</h3>
          <p data-edit-key="prosect.features.${k}.text" class="mt-2 text-sm text-slate-400 leading-relaxed whitespace-pre-line text-pretty">${esc(c.features[k].text)}</p>
        </div>`,
    )
    .join('')

  container.innerHTML = `
    <div class="max-w-7xl mx-auto px-5 sm:px-8">

      <section class="pt-14 sm:pt-20 text-center">
        <div class="inline-flex items-center gap-2.5 rounded-full bg-white/[0.04] ring-1 ring-white/10 pl-1.5 pr-4 py-1.5">
          <img src="${IMG}/icon.png" alt="" width="28" height="28" class="w-7 h-7 rounded-full" />
          <span data-edit-box data-edit-key="prosect.hero.eyebrow" class="text-[13px] font-medium text-slate-300">${esc(c.hero.eyebrow)}</span>
        </div>
        <h1 data-edit-box data-edit-key="prosect.hero.title" class="mt-7 mx-auto max-w-4xl text-[2.75rem] sm:text-6xl lg:text-7xl font-semibold tracking-[-0.03em] text-white leading-[1.02] text-balance">${esc(c.hero.title)}</h1>
        <p data-edit-box data-edit-key="prosect.hero.tagline" class="mt-6 mx-auto max-w-2xl text-lg sm:text-xl text-slate-400 leading-relaxed text-balance">${esc(c.hero.tagline)}</p>
        <div class="mt-9 flex flex-wrap items-center justify-center gap-3">
          ${primaryButton(mine)}
          <a href="#how" class="inline-flex items-center gap-2 h-12 px-6 rounded-full text-[15px] font-medium text-slate-200 ring-1 ring-inset ring-white/15 hover:bg-white/[0.05] transition">
            <span data-edit-key="prosect.hero.secondaryLabel">${esc(c.hero.secondaryLabel)}</span>
            ${svg(ICON.arrowDown, 'w-4 h-4')}
          </a>
        </div>
        <p class="mt-5 text-[13px] text-slate-500">
          <span id="avHeroNote" data-no-edit class="font-mono text-xs">${mine === 'iphone' ? 'Free · installs from Safari' : '&nbsp;'}</span>
        </p>
        <p class="mt-2 text-sm text-slate-400">
          <span data-edit-key="prosect.hero.alsoLabel">${esc(c.hero.alsoLabel)}</span>
          ${others
            .map((p) => `<a href="#get-${p}" class="text-slate-200 hover:text-emerald-300 underline decoration-white/20 underline-offset-4 transition">${esc(c.download[p].name)}</a>`)
            .join(' <span class="text-slate-600 px-0.5">·</span> ')}
        </p>
        <div class="relative mt-14 sm:mt-16 max-w-6xl mx-auto">
          <div aria-hidden="true" class="absolute inset-x-[8%] -top-10 bottom-1/3 bg-[radial-gradient(closest-side,rgba(16,185,129,0.22),transparent)] blur-3xl"></div>
          <div class="relative">${shot('hero', { chrome: true, eager: true })}</div>
        </div>
      </section>

      <section class="mt-20 sm:mt-24 py-10 sm:py-14 border-y border-white/[0.07] grid grid-cols-3 gap-4 sm:gap-10">${stats}</section>

      <section id="how" class="scroll-mt-20 pt-24 sm:pt-32 flex flex-col gap-24 sm:gap-32">${showcase}</section>

      <section class="mt-24 sm:mt-32 relative overflow-hidden rounded-[2rem] ring-1 ring-white/[0.08] bg-[linear-gradient(135deg,rgba(255,255,255,0.05),rgba(255,255,255,0.01))]">
        <div aria-hidden="true" class="absolute -right-24 -top-24 w-[32rem] h-[32rem] bg-[radial-gradient(closest-side,rgba(16,185,129,0.16),transparent)]"></div>
        <div class="relative grid grid-cols-1 md:grid-cols-2 items-center gap-10 px-7 sm:px-14 py-12 sm:py-14">
          <div>
            <p data-edit-box data-edit-key="prosect.phone.kicker" class="text-sm font-medium text-emerald-300">${esc(c.phone.kicker)}</p>
            <h2 data-edit-box data-edit-key="prosect.phone.title" class="mt-4 text-3xl sm:text-4xl font-semibold tracking-tight text-white leading-[1.1] text-balance">${esc(c.phone.title)}</h2>
            <p data-edit-box data-edit-key="prosect.phone.text" class="mt-5 text-base sm:text-[17px] text-slate-400 leading-relaxed text-pretty max-w-md">${esc(c.phone.text)}</p>
            <div class="mt-8">${
              mine === 'iphone'
                ? primaryButton('iphone', 'md')
                : `<a href="#get-iphone" class="inline-flex items-center gap-2 h-11 px-6 rounded-full text-sm font-medium text-slate-200 ring-1 ring-inset ring-white/15 hover:bg-white/[0.05] transition">
                     <span data-edit-key="prosect.download.iphone.buttonLabel">${esc(c.download.iphone.buttonLabel)}</span>${svg(ICON.arrowDown, 'w-4 h-4')}
                   </a>`
            }</div>
          </div>
          <div class="hidden md:flex justify-center">
            <div class="w-[290px] rounded-[3rem] bg-[#0c0d10] p-3 ring-1 ring-white/15 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.8)]">
              <img src="${IMG}/phone-explore.webp" alt="${esc(SHOT.s3.alt.replace('Prosect Explore', 'Prosect on an iPhone'))}" width="${PHONE.w}" height="${PHONE.h}" loading="lazy" decoding="async" class="block w-full h-auto rounded-[2.35rem]" />
            </div>
          </div>
        </div>
      </section>

      <section class="pt-24 sm:pt-32 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-x-10 gap-y-12">${features}</section>

      <section id="prosect-download" class="scroll-mt-20 pt-28 sm:pt-36 pb-24 sm:pb-28">
        <div class="text-center">
          <h2 data-edit-box data-edit-key="prosect.download.title" class="text-4xl sm:text-5xl font-semibold tracking-tight text-white">${esc(c.download.title)}</h2>
          <p data-edit-box data-edit-key="prosect.download.subtitle" class="mt-4 text-lg text-slate-400">${esc(c.download.subtitle)}</p>
        </div>
        <div class="mt-14 grid grid-cols-1 md:grid-cols-3 gap-5 items-start max-w-6xl mx-auto">
          ${(['windows', 'mac', 'iphone'] as Platform[]).map((p) => platformCard(p, mine)).join('')}
        </div>
        <div class="mt-14 max-w-3xl mx-auto text-center">
          <h3 data-edit-box data-edit-key="prosect.install.updates.title" class="text-sm font-semibold text-slate-200">${esc(c.install.updates.title)}</h3>
          <p data-edit-box data-edit-key="prosect.install.updates.text" class="mt-2 text-sm text-slate-500 leading-relaxed whitespace-pre-line text-pretty">${esc(c.install.updates.text)}</p>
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
