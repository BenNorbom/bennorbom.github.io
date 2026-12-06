import { defineConfig } from 'vite'
import tailwindcss from '@tailwindcss/vite'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))

export default defineConfig({
  // The site is served from the root of bennorbom.github.io, so pages in subfolders share /assets/.
  base: '/',
  plugins: [tailwindcss()],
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
        marchhold: path.resolve(__dirname, 'marchhold/index.html'),
        admin: path.resolve(__dirname, 'admin/index.html'),
      },
    },
  },
})
