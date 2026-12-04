// Copies the text edits published from the admin page (Supabase table public.site_content) into
// src/content.json, so the repository keeps an up-to-date copy. Run by the deploy workflow before
// each build and once a day. Leaves the file untouched if Supabase can't be reached.
//   node scripts/pull-content.mjs
import fs from 'node:fs'

const SUPABASE_URL = 'https://bztyjczryenlukfttmoa.supabase.co'
const SUPABASE_KEY = 'sb_publishable_qzbAzBkST6lSaMx-JdYKUQ_CT-fxWpV'
const FILE = new URL('../src/content.json', import.meta.url)

const isObj = (v) => typeof v === 'object' && v !== null && !Array.isArray(v)

let rows
try {
  const res = await fetch(`${SUPABASE_URL}/rest/v1/site_content?id=eq.1&select=edits`, { headers: { apikey: SUPABASE_KEY } })
  if (!res.ok) throw new Error(`HTTP ${res.status}: ${(await res.text()).slice(0, 200)}`)
  rows = await res.json()
} catch (e) {
  console.log(`Could not load the published text (${e.message}); keeping src/content.json as it is.`)
  process.exit(0)
}
const edits = rows[0]?.edits
if (!isObj(edits) || !isObj(edits.text)) {
  console.log('No published text edits yet.')
  process.exit(0)
}

const before = fs.readFileSync(FILE, 'utf8')
const content = JSON.parse(before)
let applied = 0
for (const [path, value] of Object.entries(edits.text)) {
  const parts = path.split('.')
  let cur = content
  for (const k of parts.slice(0, -1)) cur = isObj(cur) ? cur[k] : undefined
  const last = parts.at(-1)
  // Same rule as the site (applyEdits in src/siteContent.ts): only text that still exists.
  if (isObj(cur) && typeof cur[last] === 'string' && typeof value === 'string' && parts[0] !== 'textOverrides') {
    cur[last] = value
    applied++
  }
}
if (isObj(edits.overrides)) content.textOverrides = edits.overrides
const after = JSON.stringify(content, null, 2) + '\n'
if (after === before.replace(/\r\n/g, '\n')) console.log('src/content.json already matches the published text.')
else {
  fs.writeFileSync(FILE, after)
  console.log(`Updated src/content.json with the published text (${applied} edited texts).`)
}
