import { esc } from '../layout'
import { SITE_CONTENT } from '../siteContent'

const GAMEPLAY_IMAGES = {
  orders: 'Selected villagers with the gather wood order typed in the command box',
  food: 'Villagers tending rows of crops on a farm',
  build: 'A hut placement preview beside buildings in the settlement',
  battle: 'Spear and shield units meeting in a field between settlements',
} satisfies Record<keyof typeof SITE_CONTENT.marchhold.gameplay, string>

export function mountMarchHold(section: HTMLElement): void {
  const game = SITE_CONTENT.marchhold
  const copy = (key: Exclude<keyof typeof game, 'gameplay'>) => `<span data-edit-key="marchhold.${key}">${esc(game[key])}</span>`
  const gameplay = (Object.keys(GAMEPLAY_IMAGES) as (keyof typeof GAMEPLAY_IMAGES)[]).map((key) => {
    const feature = game.gameplay[key]
    return `
      <figure class="overflow-hidden rounded-lg border border-stone-700 bg-stone-900">
        <img src="/images/marchhold/${key}.webp" width="1600" height="900" loading="lazy" decoding="async" alt="${esc(GAMEPLAY_IMAGES[key])}" class="block h-auto w-full border-b border-stone-700">
        <figcaption class="p-5 sm:p-6">
          <h3 data-edit-key="marchhold.gameplay.${key}.title" class="font-serif text-2xl text-stone-100">${esc(feature.title)}</h3>
          <p data-edit-key="marchhold.gameplay.${key}.text" class="mt-2 leading-relaxed text-stone-300">${esc(feature.text)}</p>
        </figcaption>
      </figure>`
  }).join('')

  section.innerHTML = `
    <article class="mx-auto max-w-7xl px-5 py-12 sm:px-8 lg:py-20 text-stone-100">
      <div class="grid gap-8 items-center lg:grid-cols-[0.85fr_1.15fr]">
        <div>
          <h1 class="font-serif text-6xl sm:text-7xl tracking-tight">${copy('title')}</h1>
          <p class="mt-6 text-lg leading-relaxed text-stone-300">${copy('lead')}</p>
          <a href="${esc(game.installer)}" class="inline-flex mt-8 rounded-md bg-amber-200 px-6 py-3 font-bold text-stone-950 hover:bg-amber-100 focus-visible:outline-2">${copy('download')}</a>
          <p class="mt-3 text-sm text-stone-300">v${copy('version')} · ${copy('size')}<br>${copy('requirements')}</p>
          <a href="${esc(game.notes)}" class="inline-block mt-3 underline text-amber-200">Release notes</a>
        </div>
        <img src="/images/marchhold/fortified-town.webp" width="1600" height="900" fetchpriority="high" alt="A fortified settlement seen from a stone tower in MarchHold" class="block h-auto w-full rounded-lg border border-stone-700">
      </div>
      <section aria-labelledby="marchhold-gameplay" class="mt-12 border-t border-stone-700 pt-8 sm:mt-16 sm:pt-10">
        <h2 id="marchhold-gameplay" class="font-serif text-4xl">${copy('gameplayTitle')}</h2>
        <div class="mt-6 grid gap-5 md:grid-cols-2">${gameplay}</div>
      </section>
      <div class="mt-12 grid gap-8 border-t border-stone-700 pt-8 sm:mt-16 sm:grid-cols-2">
        <section><h2 class="font-serif text-3xl">${copy('firstTitle')}</h2><p class="mt-3 leading-relaxed text-stone-300">${copy('first')}</p></section>
        <section><h2 class="font-serif text-3xl">${copy('playTitle')}</h2><p class="mt-3 leading-relaxed text-stone-300">${copy('play')}</p></section>
      </div>
    </article>`
}

