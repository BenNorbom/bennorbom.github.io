import { esc } from '../layout'
import { SITE_CONTENT } from '../siteContent'

const SCREENSHOT_VERSION = '1.0.3-volley'

const GAMEPLAY_IMAGES = {
  orders: { file: 'orders', alt: 'Selected villagers with the gather wood order typed in the command box' },
  food: { file: 'food', alt: 'Villagers tending rows of crops with their food group selected' },
  build: { file: 'build', alt: 'A green hut placement preview beside buildings in the settlement' },
  battle: { file: 'grand-army-battle', alt: 'Arrows fly over the blue and red armies in Grand Army mode' },
} satisfies Record<keyof typeof SITE_CONTENT.marchhold.gameplay, { file: string; alt: string }>

function screenshot(file: string): string {
  return `/images/marchhold/${file}.webp?v=${SCREENSHOT_VERSION}`
}

/** The game's opening cinematic, recorded in the engine (MarchHold 1.0.9). */
const OPENING_VERSION = '1.0.9-v3'
function opening(file: string): string {
  return `/videos/marchhold/${file}?v=${OPENING_VERSION}`
}

const SOUND_OFF_ICON = `<svg viewBox="0 0 24 24" class="h-5 w-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H2v6h4l5 4V5z"/><path d="m23 9-6 6"/><path d="m17 9 6 6"/></svg>`
const SOUND_ON_ICON = `<svg viewBox="0 0 24 24" class="h-5 w-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H2v6h4l5 4V5z"/><path d="M15.5 8.5a5 5 0 0 1 0 7"/><path d="M19 5a10 10 0 0 1 0 14"/></svg>`
const REPLAY_ICON = `<svg viewBox="0 0 24 24" class="h-5 w-5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/></svg>`
const PLAY_ICON = `<svg viewBox="0 0 24 24" class="h-9 w-9" fill="currentColor" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l11-6.5a1 1 0 0 0 0-1.72l-11-6.5A1 1 0 0 0 8 5.5z"/></svg>`
const DOWN_ICON = `<svg viewBox="0 0 24 24" class="h-4 w-4" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg>`

export function mountMarchHold(section: HTMLElement): void {
  const game = SITE_CONTENT.marchhold
  const copy = (key: Exclude<keyof typeof game, 'gameplay'>) => `<span data-edit-key="marchhold.${key}">${esc(game[key])}</span>`
  const features = Object.keys(GAMEPLAY_IMAGES) as (keyof typeof GAMEPLAY_IMAGES)[]
  const tabs = features.map((key, index) => `
    <button type="button" id="marchhold-tab-${key}" role="tab" aria-controls="marchhold-panel-${key}"
      aria-selected="${index === 0}" tabindex="${index === 0 ? 0 : -1}"
      class="min-h-12 cursor-pointer rounded-lg border border-transparent px-3 py-2 text-sm font-semibold text-stone-300 hover:bg-stone-800 hover:text-white focus-visible:outline-2 focus-visible:outline-amber-200 focus-visible:outline-offset-2 aria-selected:border-amber-200/45 aria-selected:bg-amber-200/12 aria-selected:text-amber-100 sm:text-base">
      <span data-edit-key="marchhold.gameplay.${key}.title">${esc(game.gameplay[key].title)}</span>
    </button>`).join('')
  const panels = features.map((key, index) => {
    const { file, alt } = GAMEPLAY_IMAGES[key]
    return `
      <div id="marchhold-panel-${key}" role="tabpanel" aria-labelledby="marchhold-tab-${key}" tabindex="0" ${index === 0 ? '' : 'hidden'}>
        <figure class="overflow-hidden rounded-xl border border-stone-700 bg-stone-950">
          <img src="${screenshot(file)}" width="1920" height="1080" loading="lazy" decoding="async" alt="${esc(alt)}" class="block h-auto w-full">
          <figcaption data-edit-key="marchhold.gameplay.${key}.text" class="border-t border-stone-700 bg-stone-900 px-5 py-4 leading-relaxed text-stone-200 sm:px-7 sm:py-5">${esc(game.gameplay[key].text)}</figcaption>
        </figure>
      </div>`
  }).join('')

  const control = 'inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-lg border border-white/25 bg-black/45 px-3.5 py-2 text-sm font-semibold text-stone-100 backdrop-blur-md hover:border-amber-200 hover:text-amber-100 focus-visible:outline-2 focus-visible:outline-amber-200 focus-visible:outline-offset-2'

  section.innerHTML = `
    <section id="marchhold-opening" aria-labelledby="marchhold-opening-label" class="relative isolate h-[100svh] min-h-[26rem] w-full overflow-hidden bg-black">
      <video id="marchhold-opening-video" class="absolute inset-0 h-full w-full object-cover" muted playsinline preload="auto"
        poster="${opening('opening-poster.webp')}" aria-describedby="marchhold-opening-label">
        <source src="${opening('opening-540.mp4')}" type="video/mp4" media="(max-width: 900px)">
        <source src="${opening('opening-900.mp4')}" type="video/mp4">
      </video>
      <div aria-hidden="true" class="pointer-events-none absolute inset-x-0 bottom-0 h-48 bg-gradient-to-t from-black/85 via-black/40 to-transparent"></div>
      <button type="button" id="marchhold-opening-play" hidden aria-label="Play the opening"
        class="absolute left-1/2 top-1/2 inline-flex h-20 w-20 -translate-x-1/2 -translate-y-1/2 cursor-pointer items-center justify-center rounded-full border border-white/40 bg-black/55 pl-1 text-amber-100 backdrop-blur-md hover:border-amber-200 hover:bg-black/70 focus-visible:outline-2 focus-visible:outline-amber-200 focus-visible:outline-offset-4">${PLAY_ICON}</button>
      <div class="absolute inset-x-0 bottom-0 flex flex-wrap items-end justify-between gap-3 px-4 pb-5 sm:px-8 sm:pb-7">
        <div class="flex flex-wrap items-center gap-3">
          <a href="${esc(game.installer)}" class="inline-flex min-h-11 items-center rounded-lg bg-amber-200 px-4 py-2.5 text-sm font-bold text-stone-950 hover:bg-amber-100 focus-visible:outline-2 focus-visible:outline-amber-200 focus-visible:outline-offset-2 sm:px-5">${copy('download')}</a>
          <p id="marchhold-opening-label" class="text-sm text-stone-300 [text-shadow:0_1px_3px_rgba(0,0,0,0.9)]">${copy('cinematicLabel')}</p>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <button type="button" id="marchhold-opening-sound" aria-pressed="false" class="${control}">
            <span data-icon>${SOUND_OFF_ICON}</span><span data-label>${copy('soundOn')}</span>
          </button>
          <button type="button" id="marchhold-opening-replay" class="${control}">${REPLAY_ICON}<span>${copy('replay')}</span></button>
          <a href="#marchhold-about" class="${control}"><span>${copy('more')}</span>${DOWN_ICON}</a>
        </div>
      </div>
    </section>

    <article id="marchhold-about" class="mx-auto max-w-[1440px] scroll-mt-20 px-4 py-6 text-stone-100 sm:px-8 sm:py-10 lg:pb-20">
      <section aria-labelledby="marchhold-title" class="relative isolate overflow-hidden rounded-2xl border border-stone-800 bg-stone-900 md:min-h-[34rem] lg:min-h-[39rem]">
        <img src="${screenshot('battlefield')}" width="1920" height="1080" fetchpriority="high"
          alt="A first-person view of arrows in flight above two armies on an open battlefield"
          class="block aspect-video h-auto w-full object-cover md:absolute md:inset-0 md:h-full md:object-[center_58%]">
        <div aria-hidden="true" class="pointer-events-none absolute inset-0 hidden bg-[linear-gradient(90deg,rgba(12,10,9,0.98)_0%,rgba(12,10,9,0.91)_24%,rgba(12,10,9,0.56)_43%,transparent_77%)] md:block"></div>
        <div class="relative px-5 py-7 sm:px-8 sm:py-9 md:flex md:min-h-[34rem] md:max-w-[34rem] md:flex-col md:justify-center md:py-12 lg:min-h-[39rem] lg:pl-14">
          <h1 id="marchhold-title" class="font-serif text-5xl tracking-tight sm:text-6xl lg:text-7xl">${copy('title')}</h1>
          <p class="mt-4 max-w-[34ch] text-base leading-relaxed text-stone-200 sm:text-lg">${copy('lead')}</p>
          <div class="mt-7 flex flex-wrap items-center gap-3">
            <a href="${esc(game.installer)}" class="inline-flex min-h-11 items-center rounded-lg bg-amber-200 px-4 py-2.5 text-sm font-bold text-stone-950 hover:bg-amber-100 focus-visible:outline-2 focus-visible:outline-amber-200 focus-visible:outline-offset-2 sm:px-5">${copy('download')}</a>
            <a href="#marchhold-gameplay" class="inline-flex min-h-11 items-center rounded-lg border border-stone-400/70 bg-stone-950/60 px-4 py-2.5 text-sm font-semibold text-stone-100 hover:border-amber-200 hover:text-amber-100 focus-visible:outline-2 focus-visible:outline-amber-200 focus-visible:outline-offset-2">${copy('gameplayLink')}</a>
          </div>
          <p class="mt-4 text-sm leading-6 text-stone-300">v${copy('version')} · ${copy('size')}<br>${copy('requirements')}</p>
          <a href="${esc(game.notes)}" class="mt-2 inline-block w-fit text-sm text-amber-200 underline underline-offset-4">Release notes</a>
        </div>
      </section>

      <div class="mx-auto mt-10 grid max-w-6xl gap-5 lg:grid-cols-2">
        <figure class="overflow-hidden rounded-2xl border border-slate-700 bg-slate-950">
          <img src="/images/marchhold/title-screen-1.1.3.webp" width="1600" height="900" loading="lazy" decoding="async"
            alt="The Training Grounds menu overlooking a timber archery range with straw targets"
            class="block h-auto w-full">
          <figcaption class="border-t border-slate-700 px-5 py-4 text-slate-200">Training Grounds opens at the archery range.</figcaption>
        </figure>
        <figure class="overflow-hidden rounded-2xl border border-slate-700 bg-slate-950">
          <img src="/images/marchhold/online-1.1.3.webp" width="1600" height="900" loading="lazy" decoding="async"
            alt="The Online menu with two armies in the valley above the rank and ladder panels"
            class="block h-auto w-full">
          <figcaption class="border-t border-slate-700 px-5 py-4 text-slate-200">See your rank and all six league crests on the Online tab.</figcaption>
        </figure>
      </div>

      <section id="marchhold-gameplay" aria-labelledby="marchhold-gameplay-title" class="mx-auto mt-12 max-w-6xl scroll-mt-28 sm:mt-16">
        <h2 id="marchhold-gameplay-title" class="font-serif text-4xl tracking-tight sm:text-5xl">${copy('gameplayTitle')}</h2>
        <div class="mt-5 rounded-2xl border border-stone-800 bg-stone-900/80 p-2 sm:mt-6 sm:p-3">
          <div role="tablist" aria-labelledby="marchhold-gameplay-title" class="mb-2 grid grid-cols-2 gap-2 sm:mb-3 md:grid-cols-4">${tabs}</div>
          ${panels}
        </div>
      </section>

      <section aria-labelledby="marchhold-matches-title" class="mx-auto mt-12 max-w-6xl sm:mt-16">
        <h2 id="marchhold-matches-title" class="font-serif text-4xl tracking-tight sm:text-5xl">${copy('playTitle')}</h2>
        <div class="mt-5 overflow-hidden rounded-2xl border border-stone-800 bg-stone-900/80 sm:mt-6">
          <img src="${screenshot('fortified-town')}" width="1920" height="1080" loading="lazy" decoding="async"
            alt="A fortified town in Grand Army mode, seen from a stone tower"
            class="block aspect-video h-auto w-full object-cover object-[center_61%] md:aspect-[5/2]">
          <div class="grid gap-6 border-t border-stone-800 p-5 sm:p-7 md:grid-cols-3 md:gap-8">
            <section><h3 class="font-serif text-2xl">${copy('firstTitle')}</h3><p class="mt-2 leading-relaxed text-stone-300">${copy('first')}</p></section>
            <section><h3 class="font-serif text-2xl">${copy('soloTitle')}</h3><p class="mt-2 leading-relaxed text-stone-300">${copy('play')}</p></section>
            <section><h3 class="font-serif text-2xl">${copy('onlineTitle')}</h3><p class="mt-2 leading-relaxed text-stone-300">${copy('online')}</p></section>
          </div>
        </div>
      </section>
    </article>`

  mountOpening(section, game.soundOn, game.soundOff)

  const tabButtons = Array.from(section.querySelectorAll<HTMLButtonElement>('[role="tab"]'))
  const tabPanels = Array.from(section.querySelectorAll<HTMLElement>('[role="tabpanel"]'))
  const selectTab = (index: number) => {
    tabButtons.forEach((button, position) => {
      const active = index === position
      button.setAttribute('aria-selected', String(active))
      button.tabIndex = active ? 0 : -1
      tabPanels[position].hidden = !active
    })
  }
  tabButtons.forEach((button, index) => {
    button.addEventListener('click', () => selectTab(index))
    button.addEventListener('keydown', (event) => {
      if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
      let next: number
      switch (event.key) {
        case 'ArrowRight':
          next = (index + 1) % tabButtons.length
          break
        case 'ArrowLeft':
          next = (index - 1 + tabButtons.length) % tabButtons.length
          break
        case 'Home':
          next = 0
          break
        case 'End':
          next = tabButtons.length - 1
          break
        default:
          return
      }
      event.preventDefault()
      selectTab(next)
      tabButtons[next].focus()
    })
  })
}

/**
 * The full-screen opening at the top of the page. It starts muted (browsers only autoplay silent video)
 * and slides up under the translucent header so it fills the whole window. Visitors who ask for
 * reduced motion get the poster and a play button instead of autoplay. It plays once and stays on the
 * title at the end; only Watch again starts it over.
 */
function mountOpening(section: HTMLElement, soundOn: string, soundOff: string): void {
  const hero = section.querySelector<HTMLElement>('#marchhold-opening')!
  const video = section.querySelector<HTMLVideoElement>('#marchhold-opening-video')!
  const play = section.querySelector<HTMLButtonElement>('#marchhold-opening-play')!
  const sound = section.querySelector<HTMLButtonElement>('#marchhold-opening-sound')!
  const replay = section.querySelector<HTMLButtonElement>('#marchhold-opening-replay')!

  const header = document.querySelector<HTMLElement>('header')
  if (header) {
    const tuck = () => { hero.style.marginTop = `-${header.offsetHeight}px` }
    tuck()
    new ResizeObserver(tuck).observe(header)
  }

  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  let wanted = !reduced            // whether it should be playing when on screen
  const start = () => {
    void video.play().then(() => { play.hidden = true }).catch(() => { play.hidden = false })
  }
  video.addEventListener('pause', () => { if (!video.ended && wanted && !document.hidden) play.hidden = false })
  video.addEventListener('playing', () => { play.hidden = true })
  // Hold the last frame (the title): don't restart on scrolling back or turning the sound on.
  video.addEventListener('ended', () => { wanted = false })
  if (wanted) start()
  else play.hidden = false

  play.addEventListener('click', () => { wanted = true; start() })
  replay.addEventListener('click', () => {
    wanted = true
    video.currentTime = 0
    start()
  })
  sound.addEventListener('click', () => {
    video.muted = !video.muted
    if (!video.muted && !video.ended) {
      wanted = true
      start()
    }
    sound.setAttribute('aria-pressed', String(!video.muted))
    sound.querySelector('[data-icon]')!.innerHTML = video.muted ? SOUND_OFF_ICON : SOUND_ON_ICON
    sound.querySelector('[data-label]')!.textContent = video.muted ? soundOn : soundOff
  })

  // Pause while scrolled away, so it costs nothing while the visitor reads the rest of the page.
  new IntersectionObserver(([entry]) => {
    if (!wanted) return
    if (entry.isIntersecting) start()
    else video.pause()
  }, { threshold: 0.15 }).observe(hero)
}
