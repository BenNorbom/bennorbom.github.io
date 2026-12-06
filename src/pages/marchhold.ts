import { esc } from '../layout'
import { SITE_CONTENT } from '../siteContent'

const GAMEPLAY_IMAGES = {
  orders: 'Selected villagers with the gather wood order typed in the command box',
  food: 'Villagers tending rows of crops on a farm',
  build: 'A hut placement preview beside buildings in the settlement',
  battle: 'Blue and red armies clash across a wide field in Grand Army mode',
} satisfies Record<keyof typeof SITE_CONTENT.marchhold.gameplay, string>

export function mountMarchHold(section: HTMLElement): void {
  const game = SITE_CONTENT.marchhold
  const copy = (key: Exclude<keyof typeof game, 'gameplay'>) => `<span data-edit-key="marchhold.${key}">${esc(game[key])}</span>`
  const gameplay = (Object.keys(GAMEPLAY_IMAGES) as (keyof typeof GAMEPLAY_IMAGES)[]).map((key) => {
    const feature = game.gameplay[key]
    const battle = key === 'battle'
    return `
      <figure>
        <figcaption class="grid items-baseline gap-2 lg:grid-cols-2 lg:gap-10">
          <h3 data-edit-key="marchhold.gameplay.${key}.title" class="font-serif text-3xl text-stone-100 sm:text-4xl">${esc(feature.title)}</h3>
          <p data-edit-key="marchhold.gameplay.${key}.text" class="leading-relaxed text-stone-300">${esc(feature.text)}</p>
        </figcaption>
        <img src="/images/marchhold/${battle ? 'grand-army-battle' : key}.webp" width="${battle ? 1920 : 1600}" height="${battle ? 1080 : 900}" loading="lazy" decoding="async" alt="${esc(GAMEPLAY_IMAGES[key])}" class="mt-5 block h-auto w-full rounded-xl border border-stone-700 sm:mt-7">
      </figure>`
  }).join('')

  section.innerHTML = `
    <article class="mx-auto max-w-7xl px-5 py-12 sm:px-8 lg:py-20 text-stone-100">
      <div class="text-center">
        <div>
          <h1 class="font-serif text-6xl sm:text-7xl tracking-tight">${copy('title')}</h1>
          <p class="mx-auto mt-6 max-w-2xl text-lg leading-relaxed text-stone-300">${copy('lead')}</p>
          <a href="${esc(game.installer)}" class="inline-flex mt-8 rounded-md bg-amber-200 px-6 py-3 font-bold text-stone-950 hover:bg-amber-100 focus-visible:outline-2">${copy('download')}</a>
          <p class="mt-3 text-sm text-stone-300">v${copy('version')} · ${copy('size')}<br>${copy('requirements')}</p>
          <a href="${esc(game.notes)}" class="inline-block mt-3 underline text-amber-200">Release notes</a>
        </div>
        <img src="/images/marchhold/fortified-town.webp" width="1600" height="900" fetchpriority="high" alt="A fortified settlement seen from a stone tower in MarchHold" class="mx-auto mt-8 block h-auto w-full max-w-6xl rounded-xl border border-stone-700 sm:mt-12">
      </div>
      <section aria-labelledby="marchhold-gameplay" class="mx-auto mt-12 max-w-6xl border-t border-stone-700 pt-8 sm:mt-16 sm:pt-10">
        <h2 id="marchhold-gameplay" class="font-serif text-4xl">${copy('gameplayTitle')}</h2>
        <div class="mt-7 grid gap-9 sm:mt-10 sm:gap-16">${gameplay}</div>
      </section>
      <div class="mt-12 grid gap-8 border-t border-stone-700 pt-8 sm:mt-16 sm:grid-cols-2">
        <section><h2 class="font-serif text-3xl">${copy('firstTitle')}</h2><p class="mt-3 leading-relaxed text-stone-300">${copy('first')}</p></section>
        <section><h2 class="font-serif text-3xl">${copy('playTitle')}</h2><p class="mt-3 leading-relaxed text-stone-300">${copy('play')}</p></section>
      </div>
    </article>`
}

