import { esc } from '../layout'
import { SITE_CONTENT } from '../siteContent'

export function mountMarchHold(section: HTMLElement): void {
  const game = SITE_CONTENT.marchhold
  const copy = (key: keyof typeof game) => `<span data-edit-key="marchhold.${key}">${esc(game[key])}</span>`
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
        <figure><img src="/images/marchhold/village.webp" width="1600" height="900" alt="A settlement rendered by MarchHold v1.0.0" class="w-full rounded-lg border border-stone-700"><figcaption class="mt-2 text-sm text-stone-400">MarchHold v${copy('version')} in-game view</figcaption></figure>
      </div>
      <div class="my-14 grid gap-8 border-y border-stone-700 py-8 sm:grid-cols-2">
        <section><h2 class="font-serif text-3xl">${copy('firstTitle')}</h2><p class="mt-3 leading-relaxed text-stone-300">${copy('first')}</p></section>
        <section><h2 class="font-serif text-3xl">${copy('playTitle')}</h2><p class="mt-3 leading-relaxed text-stone-300">${copy('play')}</p></section>
      </div>
      <section><h2 class="font-serif text-3xl">${copy('previewTitle')}</h2><p class="mt-3 mb-5 text-stone-300">${copy('preview')}</p>
        <img src="/images/marchhold/preview.webp" width="1671" height="941" loading="lazy" alt="Concept for v1.1 showing the Food group with thirteen workers and ten farm slots" class="w-full rounded-lg"></section>
    </article>`
}

