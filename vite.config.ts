import { defineConfig, type Plugin } from 'vite'
import tailwindcss from '@tailwindcss/vite'
import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

function liveTextSavePlugin(): Plugin {
  let lastBrowserSaveTime = 0

  return {
    name: 'live-text-save-plugin',
    handleHotUpdate(ctx) {
      if (ctx.file.replace(/\\/g, '/').endsWith('/src/siteContent.ts')) {
        // When saved from the in-browser live text editor, suppress full-page HMR reload so cursor & simulations stay uninterrupted
        if (Date.now() - lastBrowserSaveTime < 4000) {
          return []
        }
      }
      return undefined
    },
    configureServer(server) {
      server.middlewares.use('/__save-site-content', (req, res) => {
        if (req.method !== 'POST') {
          res.statusCode = 405
          res.end(JSON.stringify({ ok: false, error: 'Method not allowed' }))
          return
        }
        const chunks: Buffer[] = []
        req.on('data', chunk => chunks.push(Buffer.from(chunk)))
        req.on('end', async () => {
          try {
            const body = JSON.parse(Buffer.concat(chunks).toString('utf8'))
            if (!body || typeof body.content !== 'object' || body.content === null) {
              res.statusCode = 400
              res.end(JSON.stringify({ ok: false, error: 'Invalid content payload' }))
              return
            }
            const targetFile = path.resolve(server.config.root, 'src', 'content.json')
            lastBrowserSaveTime = Date.now()
            await fs.writeFile(targetFile, JSON.stringify(body.content, null, 2) + '\n', 'utf8')
            res.setHeader('Content-Type', 'application/json')
            res.statusCode = 200
            res.end(JSON.stringify({ ok: true, file: 'src/content.json', savedAt: new Date().toISOString() }))
          } catch (err) {
            res.statusCode = 500
            res.end(
              JSON.stringify({
                ok: false,
                error: err instanceof Error ? err.message : 'Failed to write src/content.json',
              }),
            )
          }
        })
      })
    },
  }
}

export default defineConfig({
  // The site is served from the root of bennorbom.github.io, so pages in subfolders share /assets/.
  base: '/',
  plugins: [tailwindcss(), liveTextSavePlugin()],
  build: {
    target: 'es2022',
    outDir: 'dist',
    assetsInlineLimit: 0,
    rollupOptions: {
      // One HTML page per section of the site (each gets its own address and search listing).
      input: {
        home: path.resolve(__dirname, 'index.html'),
        research: path.resolve(__dirname, 'research/index.html'),
        anatomy: path.resolve(__dirname, 'anatomy/index.html'),
        blackHole: path.resolve(__dirname, 'black-hole/index.html'),
        project64: path.resolve(__dirname, 'project-64/index.html'),
      },
    },
  },
})
