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

  section.innerHTML = `
    <article class="mx-auto max-w-[1440px] px-4 py-6 text-stone-100 sm:px-8 sm:py-10 lg:pb-20">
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
