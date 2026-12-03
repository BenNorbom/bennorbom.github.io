// /admin/: the site owner signs in here. Once signed in with an admin account, every page of the site
// shows the text editor in this browser (see ./editor.ts). Visitors who open /admin/ can't edit anything:
// the database only accepts changes from accounts listed in public.site_admins.
import type { Session } from '@supabase/supabase-js'
import { ADMIN_DRAFT_KEY } from '../siteContent'
import { PAGE_HREF, esc } from '../layout'
import { ADMIN_URL, currentSession, errorText, isAdmin, supabase } from './client'

const MIN_PASSWORD = 8
const input = 'w-full px-3 py-2.5 rounded-xl bg-slate-950 border border-slate-700 text-slate-100 text-sm focus:outline-none focus:border-sky-400'
const primary = 'px-4 py-2.5 rounded-xl bg-sky-500 hover:bg-sky-400 text-slate-950 font-bold text-sm disabled:opacity-50 cursor-pointer'
const plain = 'px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 text-sm cursor-pointer'

export function mountAdminPage(section: HTMLElement): void {
  section.innerHTML = `
    <div class="max-w-md mx-auto px-4 py-16">
      <div data-no-edit class="rounded-2xl bg-slate-900/80 border border-slate-800 p-6 sm:p-7 flex flex-col gap-4 shadow-lg">
        <h1 class="text-2xl font-bold text-white">Site admin</h1>
        <div id="adminBody" class="flex flex-col gap-4"><p class="text-sm text-slate-400">Loading…</p></div>
      </div>
    </div>`
  const body = section.querySelector<HTMLElement>('#adminBody')!
  let recovering = /type=recovery/.test(location.hash) // opened from a "choose a new password" email

  supabase().auth.onAuthStateChange((event) => {
    if (event === 'PASSWORD_RECOVERY') {
      recovering = true
      void render()
    }
  })

  async function render(): Promise<void> {
    const session = await currentSession()
    if (recovering && session) return renderNewPassword(session)
    if (!session) return renderSignIn()
    let admin = false
    let problem = ''
    try {
      admin = await isAdmin(session)
    } catch (e) {
      problem = errorText(e)
    }
    renderSignedIn(session, admin, problem)
  }

  function renderSignIn(mode: 'in' | 'up' = 'in', message = '', tone: 'ok' | 'error' = 'error'): void {
    body.innerHTML = `
      <p class="text-sm text-slate-400">Sign in to edit the text on this website.</p>
      <div class="flex gap-2 text-sm">
        <button type="button" data-mode="in" class="${mode === 'in' ? 'px-3 py-1.5 rounded-lg bg-slate-700 text-white' : 'px-3 py-1.5 rounded-lg text-slate-400 hover:text-white'} cursor-pointer">Sign in</button>
        <button type="button" data-mode="up" class="${mode === 'up' ? 'px-3 py-1.5 rounded-lg bg-slate-700 text-white' : 'px-3 py-1.5 rounded-lg text-slate-400 hover:text-white'} cursor-pointer">Create account</button>
      </div>
      <form id="adminForm" class="flex flex-col gap-3">
        <input name="email" type="email" autocomplete="username" placeholder="Email" required class="${input}" />
        <input name="password" type="password" autocomplete="${mode === 'in' ? 'current-password' : 'new-password'}" minlength="${mode === 'up' ? MIN_PASSWORD : 1}"
               placeholder="${mode === 'in' ? 'Password' : `Password (at least ${MIN_PASSWORD} characters)`}" required class="${input}" />
        <div class="flex flex-wrap items-center gap-2">
          <button type="submit" class="${primary}">${mode === 'in' ? 'Sign in' : 'Create account'}</button>
          ${mode === 'in' ? `<button type="button" id="adminForgot" class="text-xs text-slate-400 hover:text-sky-300 cursor-pointer">Forgot password?</button>` : ''}
        </div>
      </form>
      <p id="adminMsg" class="text-sm ${tone === 'ok' ? 'text-emerald-300' : 'text-rose-400'}">${esc(message)}</p>
      ${mode === 'up' ? `<p class="text-xs text-slate-500">This is the same kind of account as in the Prosect app: if you already have one there, sign in with it instead.</p>` : ''}`
    body.querySelectorAll<HTMLButtonElement>('[data-mode]').forEach((b) =>
      b.addEventListener('click', () => renderSignIn(b.dataset.mode as 'in' | 'up')),
    )
    const form = body.querySelector<HTMLFormElement>('#adminForm')!
    const msg = (text: string, ok = false) => {
      const el = body.querySelector<HTMLElement>('#adminMsg')!
      el.className = `text-sm ${ok ? 'text-emerald-300' : 'text-rose-400'}`
      el.textContent = text
    }
    form.addEventListener('submit', async (e) => {
      e.preventDefault()
      const email = (form.elements.namedItem('email') as HTMLInputElement).value.trim()
      const password = (form.elements.namedItem('password') as HTMLInputElement).value
      const button = form.querySelector<HTMLButtonElement>('button[type=submit]')!
      button.disabled = true
      msg('')
      try {
        if (mode === 'in') {
          const { error } = await supabase().auth.signInWithPassword({ email, password })
          if (error) throw new Error(error.message === 'Invalid login credentials' ? 'Wrong email or password.' : error.message)
          await render()
          return
        }
        const { data, error } = await supabase().auth.signUp({ email, password, options: { emailRedirectTo: ADMIN_URL } })
        if (error) throw new Error(error.message)
        if (data.session) await render()
        else renderSignIn('in', `Almost done: open the link we emailed to ${email} to confirm it, then sign in here.`, 'ok')
      } catch (err) {
        msg(errorText(err))
        button.disabled = false
      }
    })
    body.querySelector('#adminForgot')?.addEventListener('click', async () => {
      const email = (form.elements.namedItem('email') as HTMLInputElement).value.trim()
      if (!email) return msg('Enter your email above first.')
      const { error } = await supabase().auth.resetPasswordForEmail(email, { redirectTo: ADMIN_URL })
      msg(error ? error.message : `If ${email} has an account, we emailed it a link to choose a new password.`, !error)
    })
  }

  function renderNewPassword(session: Session): void {
    body.innerHTML = `
      <p class="text-sm text-slate-300">Choose a new password for <b>${esc(session.user.email ?? '')}</b>.</p>
      <form id="adminPw" class="flex flex-col gap-3">
        <input type="email" autocomplete="username" value="${esc(session.user.email ?? '')}" readonly hidden />
        <input name="password" type="password" autocomplete="new-password" minlength="${MIN_PASSWORD}" required placeholder="New password (at least ${MIN_PASSWORD} characters)" class="${input}" />
        <button type="submit" class="${primary} w-fit">Save password</button>
      </form>
      <p id="adminMsg" class="text-sm text-rose-400"></p>`
    const form = body.querySelector<HTMLFormElement>('#adminPw')!
    form.addEventListener('submit', async (e) => {
      e.preventDefault()
      const password = (form.elements.namedItem('password') as HTMLInputElement).value
      const { error } = await supabase().auth.updateUser({ password })
      if (error) {
        body.querySelector<HTMLElement>('#adminMsg')!.textContent = error.message
        return
      }
      recovering = false
      history.replaceState(null, '', location.pathname)
      await render()
    })
  }

  function renderSignedIn(session: Session, admin: boolean, problem: string): void {
    const pages = (Object.keys(PAGE_HREF) as (keyof typeof PAGE_HREF)[])
      .filter((p) => p !== 'admin')
      .map((p) => `<a href="${PAGE_HREF[p]}" class="${plain} capitalize">${p === 'home' ? 'Home' : esc(p.replace('-', ' '))}</a>`)
      .join('')
    const status = admin
      ? `<p class="text-sm text-emerald-300">Editing is on in this browser. Open any page, click <b>✎ Edit text</b> in the bar at the bottom, then click any text and type. <b>Publish</b> puts your changes live straight away.</p>
         <div class="flex flex-wrap gap-2">${pages}</div>`
      : `<p class="text-sm text-amber-300">This account can't edit the site yet.</p>
         <p class="text-xs text-slate-400 leading-relaxed">${
           problem
             ? `The database answered: ${esc(problem)}. Run <code>supabase/site-admin.sql</code> from the website repo in the Supabase SQL Editor.`
             : 'Add it as an admin: run the last statement of <code>supabase/site-admin.sql</code> (from the website repo) in the Supabase SQL Editor with this email, then reload this page.'
         }</p>`
    body.innerHTML = `
      <p class="text-sm text-slate-300">Signed in as <b>${esc(session.user.email ?? '')}</b>.</p>
      ${status}
      <div><button type="button" id="adminSignOut" class="${plain}">Sign out</button></div>`
    body.querySelector('#adminSignOut')!.addEventListener('click', async () => {
      if (localStorage.getItem(ADMIN_DRAFT_KEY) && !confirm('You have unpublished edits in this browser. Sign out and throw them away?')) return
      localStorage.removeItem(ADMIN_DRAFT_KEY)
      await supabase().auth.signOut()
      renderSignIn('in', 'Signed out.', 'ok')
    })
  }

  void render()
}
