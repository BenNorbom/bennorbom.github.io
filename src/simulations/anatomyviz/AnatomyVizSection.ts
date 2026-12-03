import { SITE_CONTENT } from '../../siteContent'
import { esc } from '../../layout'

const REPO = 'BenNorbom/AnatomyViz'
/** Used until (or if) the newest release can't be looked up: the releases page always lists the installer. */
const RELEASES_URL = `https://github.com/${REPO}/releases/latest`

type FeatureKey = keyof typeof SITE_CONTENT.anatomyViz.features

function steps(prefix: string, group: Record<string, string>): string {
  return Object.keys(group)
    .filter((k) => /^step\d+$/.test(k))
    .sort((a, b) => Number(a.slice(4)) - Number(b.slice(4)))
    .map(
      (k, i) => `
        <li data-edit-box class="flex gap-3">
          <span class="shrink-0 w-6 h-6 rounded-full bg-emerald-500/15 border border-emerald-500/35 text-emerald-300 text-xs font-bold flex items-center justify-center">${i + 1}</span>
          <span data-edit-key="${prefix}.${k}" class="text-sm text-slate-300 leading-relaxed pt-0.5 whitespace-pre-line">${esc(group[k])}</span>
        </li>`,
    )
    .join('')
}

/** Points the download button at the newest release's installer and shows its version and size. */
async function linkLatestInstaller(container: HTMLElement): Promise<void> {
  const link = container.querySelector<HTMLAnchorElement>('#avDownloadLink')!
  const note = container.querySelector<HTMLElement>('#avVersionNote')!
  try {
    const res = await fetch(`https://api.github.com/repos/${REPO}/releases/latest`, { headers: { Accept: 'application/vnd.github+json' } })
    if (!res.ok) throw new Error(String(res.status))
    const release = (await res.json()) as { tag_name: string; assets: { name: string; size: number; browser_download_url: string }[] }
    const exe = release.assets.find((a) => /^AnatomyViz-Setup-.*\.exe$/i.test(a.name))
    if (!exe) throw new Error('no installer')
    link.href = exe.browser_download_url
    note.textContent = `Version ${release.tag_name.replace(/^v/, '')} · ${Math.round(exe.size / 1e6)} MB`
  } catch {
    note.textContent = 'Opens the latest release on GitHub'
  }
}

export function mountAnatomyVizSection(container: HTMLElement): void {
  const c = SITE_CONTENT.anatomyViz
  const features = (Object.keys(c.features) as FeatureKey[])
    .map(
      (k) => `
        <div data-edit-box class="rounded-xl bg-slate-900/70 border border-slate-800/90 p-4 space-y-1.5">
          <h3 data-edit-key="anatomyViz.features.${k}.title" class="text-sm font-bold text-white">${esc(c.features[k].title)}</h3>
          <p data-edit-key="anatomyViz.features.${k}.text" class="text-[13px] text-slate-300 leading-relaxed whitespace-pre-line">${esc(c.features[k].text)}</p>
        </div>`,
    )
    .join('')

  container.innerHTML = `
    <div class="max-w-[1520px] mx-auto px-4 sm:px-6 lg:px-8 py-12 flex flex-col gap-8">
      <div class="space-y-3 max-w-4xl">
        <div data-edit-box style="${c.eyebrow.trim() ? '' : 'display:none'}" class="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-emerald-500/10 border border-emerald-500/25 text-[11px] font-mono tracking-wider uppercase text-emerald-300">
          <span data-edit-key="anatomyViz.eyebrow">${esc(c.eyebrow)}</span>
        </div>
        <h1 data-edit-box data-edit-key="anatomyViz.title" class="text-2xl sm:text-4xl font-bold tracking-tight text-white leading-tight">${esc(c.title)}</h1>
      </div>

      <div class="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div data-edit-box class="xl:col-span-7 rounded-2xl bg-slate-900/75 border border-slate-800/90 p-5 sm:p-7 shadow-lg">
          <p data-edit-key="anatomyViz.description" class="text-sm sm:text-[15px] text-slate-200 leading-7 whitespace-pre-line">${esc(c.description.trim())}</p>
        </div>

        <div class="xl:col-span-5 flex flex-col gap-4">
          <div id="anatomyviz-download" class="scroll-mt-20 rounded-2xl bg-gradient-to-br from-slate-900/95 via-slate-900/90 to-emerald-950/40 border border-emerald-500/30 p-5 sm:p-6 flex flex-col gap-3 shadow-lg">
            <div data-edit-box data-edit-key="anatomyViz.download.badge" class="text-[11px] font-mono uppercase tracking-wider text-emerald-300">${esc(c.download.badge)}</div>
            <h2 data-edit-box data-edit-key="anatomyViz.download.title" class="text-lg sm:text-xl font-bold text-white">${esc(c.download.title)}</h2>
            <p data-edit-box data-edit-key="anatomyViz.download.subtitle" class="text-sm text-slate-300 leading-relaxed">${esc(c.download.subtitle)}</p>
            <div class="flex flex-col sm:flex-row sm:items-center gap-2.5 pt-1">
              <a id="avDownloadLink" href="${RELEASES_URL}"
                 class="inline-flex items-center justify-center gap-2.5 px-5 py-3 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm shadow-[0_0_30px_-5px_rgba(16,185,129,0.55)] transition">
                <svg class="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" /><polyline points="7 10 12 15 17 10" /><line x1="12" y1="15" x2="12" y2="3" /></svg>
                <span data-edit-key="anatomyViz.download.buttonLabel">${esc(c.download.buttonLabel)}</span>
              </a>
              <span id="avVersionNote" data-no-edit class="text-[11px] font-mono text-slate-400">Finding the latest version…</span>
            </div>
            <a href="https://github.com/${REPO}/releases" target="_blank" rel="noopener noreferrer" class="text-xs text-slate-400 hover:text-emerald-300 transition w-fit">
              <span data-edit-key="anatomyViz.download.releasesLabel">${esc(c.download.releasesLabel)}</span> &nearr;
            </a>
          </div>

          <div data-edit-box class="rounded-2xl bg-slate-900/75 border border-slate-800/90 p-5 flex flex-col gap-2.5">
            <h2 data-edit-key="anatomyViz.phone.title" class="text-base font-bold text-white">${esc(c.phone.title)}</h2>
            <p data-edit-key="anatomyViz.phone.text" class="text-sm text-slate-300 leading-relaxed">${esc(c.phone.text)}</p>
            <a href="${c.phone.url}" target="_blank" rel="noopener noreferrer"
               class="inline-flex items-center gap-1.5 w-fit px-4 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-100 border border-slate-700 font-semibold text-xs transition">
              <span data-edit-key="anatomyViz.phone.buttonLabel">${esc(c.phone.buttonLabel)}</span> &nearr;
            </a>
          </div>
        </div>
      </div>

      <div class="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">${features}</div>

      <section id="install" class="scroll-mt-20 flex flex-col gap-4">
        <h2 data-edit-box data-edit-key="anatomyViz.install.title" class="text-xl sm:text-2xl font-bold tracking-tight text-white">${esc(c.install.title)}</h2>
        <div class="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <div class="rounded-2xl bg-slate-900/75 border border-slate-800/90 p-5 sm:p-6 flex flex-col gap-3.5">
            <h3 data-edit-box data-edit-key="anatomyViz.install.windows.title" class="text-base font-bold text-white">${esc(c.install.windows.title)}</h3>
            <ol class="flex flex-col gap-3">${steps('anatomyViz.install.windows', c.install.windows)}</ol>
          </div>
          <div class="rounded-2xl bg-slate-900/75 border border-slate-800/90 p-5 sm:p-6 flex flex-col gap-3.5">
            <h3 data-edit-box data-edit-key="anatomyViz.install.iphone.title" class="text-base font-bold text-white">${esc(c.install.iphone.title)}</h3>
            <ol class="flex flex-col gap-3">${steps('anatomyViz.install.iphone', c.install.iphone)}</ol>
          </div>
        </div>
        <div data-edit-box class="rounded-2xl bg-slate-900/60 border border-slate-800/80 p-5 space-y-1.5">
          <h3 data-edit-key="anatomyViz.install.updates.title" class="text-sm font-bold text-white">${esc(c.install.updates.title)}</h3>
          <p data-edit-key="anatomyViz.install.updates.text" class="text-sm text-slate-300 leading-relaxed whitespace-pre-line">${esc(c.install.updates.text)}</p>
        </div>
      </section>

      <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-2 border-t border-slate-800/70">
        <p data-edit-box data-edit-key="anatomyViz.credits" class="text-[11px] text-slate-500 leading-relaxed max-w-4xl">${esc(c.credits)}</p>
        <a href="https://github.com/${REPO}" target="_blank" rel="noopener noreferrer" class="shrink-0 text-xs text-slate-400 hover:text-white transition">
          <span data-edit-key="anatomyViz.sourceLabel">${esc(c.sourceLabel)}</span> &nearr;
        </a>
      </div>
    </div>`

  void linkLatestInstaller(container)
}
