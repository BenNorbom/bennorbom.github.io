// Supabase connection for the admin page and the text editor (loaded only by the site owner).
import { createClient, type Session, type SupabaseClient } from '@supabase/supabase-js'
import { SESSION_KEY, SUPABASE_KEY, SUPABASE_URL, type SiteEdits } from '../siteContent'

export const ADMIN_URL = 'https://bennorbom.github.io/admin/'

let client: SupabaseClient | null = null

export function supabase(): SupabaseClient {
  client ??= createClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, storageKey: SESSION_KEY },
  })
  return client
}

export async function currentSession(): Promise<Session | null> {
  const { data } = await supabase().auth.getSession()
  return data.session
}

/** True if the signed-in account is listed in public.site_admins (each user can only see their own row). */
export async function isAdmin(session: Session): Promise<boolean> {
  const { data, error } = await supabase().from('site_admins').select('user_id').eq('user_id', session.user.id).maybeSingle()
  if (error) throw new Error(error.message)
  return !!data
}

/** Saves the edits as the live site text. Visitors see them on their next page load. */
export async function publishEdits(edits: SiteEdits, session: Session): Promise<void> {
  const { data, error } = await supabase()
    .from('site_content')
    .update({ edits, updated_at: new Date().toISOString(), updated_by: session.user.id })
    .eq('id', 1)
    .select('id')
  if (error) throw new Error(error.message)
  if (!data?.length) throw new Error('The database did not accept the change: this account is not a site admin.')
}

export const errorText = (e: unknown): string =>
  e instanceof TypeError ? 'Could not reach the server. Check your connection.' : e instanceof Error ? e.message : String(e)
