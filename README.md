# Benjamin Norbom — Interactive Portfolio & Simulations

Official interactive website showcasing **Benjamin Norbom**'s research, visualization software, autonomous hardware, and real-time physics simulations:

1. **Asterion — Real-Time Kerr Black Hole Ray-Tracing Simulation & Downloadable Windows Wallpaper**
   - WebGL2 4th-order Runge-Kutta geodesic ray tracing in Kerr spacetime (`a/M = +0.80`) along an elliptical passage skimming `0.55 M` above the accretion disk.
   - Includes a standalone **Black Hole Wallpaper** Windows 10/11 installer (`release-assets/Black-Hole-Wallpaper-1.0.0-setup.exe`) containing *only* the live desktop wallpaper + system-tray/lock-screen controls (no extra app menu or unrelated scenes, and zero modifications needed in your private `FlyBy` repo).
2. **Deep Brain Stimulation (DBS) Research & Interactive 3D Synthetic Brain Visualizer**
   - Direct link to your peer-reviewed article in *Deep Brain Stimulation* (`https://doi.org/10.1016/j.jdbs.2026.08.003`).
   - 100% synthetic, non-patient whole-brain white-matter tractography (`3,200` streamlines across 6 major human pathways + 3D cortical/brainstem shell) with **one unilateral Medtronic 3387 electrode**.
   - Powered by **217,600 real `cnn_103_class` predictions** across all **4 contacts (`0–3`)** and **17 pulse widths (`60–500 µs`)**, controlled strictly in **Volts (`V`)**.
3. **Project 64 — Autonomous Chessboard & Real-Time Movement Planner**
   - Full interactive 3D simulator for the under-board XY gantry + 12V electromagnet + 32-slot side graveyards + half-square lattice router + square-edge neighbor nudging.

---

## Pages

| Address | Page | File |
|---|---|---|
| `/` | About me + links to everything | `index.html`, `src/pages/home.ts` |
| `/research/` | DBS research + 3D visualizer | `research/index.html`, `src/simulations/dbs/` |
| `/anatomy/` | Prosect download (Windows + Mac) + install instructions | `anatomy/index.html`, `src/simulations/prosect/` |
| `/black-hole/` | Black hole simulation + wallpaper download | `black-hole/index.html`, `src/simulations/blackhole/` |
| `/project-64/` | Project 64 simulator | `project-64/index.html`, `src/simulations/project64/` |
| `/admin/` | Site owner sign-in (turns on text editing in that browser; not in the menu, not indexed) | `admin/index.html`, `src/admin/` |

The header, footer and menu are in `src/layout.ts`. Don't add a page at `/Prosect/`: that address belongs to the Prosect repo's iPhone app (addresses are case-sensitive). `public/prosect/` and `public/AnatomyViz/` only redirect there (AnatomyViz was Prosect's old name).

The Prosect download buttons find the newest Windows and Mac installers on the Prosect GitHub releases when the page opens, so a new Prosect release needs no website change.

## Editing the text (admin)

All text lives in [`src/content.json`](./src/content.json). The site owner edits it on the website itself:

1. Open **https://bennorbom.github.io/admin/** and sign in with the admin account.
2. Go to any page and click **✎ Edit text** in the Admin bar at the bottom. Click any text and type. Blue outlines are page text; purple outlines are labels and buttons. The page menu in the bar moves between pages while editing.
3. Edits are kept in your browser until you click **Publish**; visitors see them on their next page load. **Discard changes** throws away what you haven't published.

Visitors never see the editor or download its code. Only accounts listed in the Supabase table `site_admins` can publish: the database refuses anyone else.

How it works: published edits are one row in the Supabase table `site_content` (the same Supabase project as Prosect's accounts). Every page loads that row before it draws (and falls back to the built text after 1.5 s). Every earlier version is kept in `site_content_history`. The deploy workflow copies the edits into `src/content.json` before every build and once a day (`scripts/pull-content.mjs`), so the repository always holds a recent copy. Text you change in `src/content.json` by hand shows on the site unless that same text was edited on the admin page, which wins.

**One-time setup:** run [`supabase/site-admin.sql`](./supabase/site-admin.sql) in the Supabase SQL Editor, with your email in its last statement, after creating your account (on `/admin/` → Create account, or in the Prosect app) and confirming the email. In Supabase → Authentication → URL Configuration, add `https://bennorbom.github.io/admin/` to **Redirect URLs** so confirmation and password-reset emails come back to the admin page.

Labels and buttons that have no named key are stored in `textOverrides` (original text → new text) and replaced wherever that text appears.

---

## Local Development & Preview

```powershell
npm install
npm run dev
```

Open `http://127.0.0.1:5173/` in your browser. To build the production static site into `dist/`:

```powershell
npm run build
```

---

## Launching for Free (Hosting Comparison & 1-Command Deploy)

- **Recommended Option A — GitHub Pages + GitHub Releases (100% Free, Single Account):**
  - Creating the public repository `BenNorbom/BenNorbom.github.io` hosts the site at **`https://bennorbom.github.io/`** via `.github/workflows/deploy.yml`, and **GitHub Releases** on that same repo hosts the ~106 MB `Black-Hole-Wallpaper-1.0.0-setup.exe` installer for free (up to 2 GB per file, unlimited public downloads) while keeping `BenNorbom/FlyBy` completely private.
  - Whenever you finish reviewing and editing your text, run:
    ```powershell
    .\deploy-to-github.ps1
    ```
- **Option B — Cloudflare Pages + GitHub Releases (Also 100% Free):**
  - Cloudflare Pages offers unlimited static bandwidth on a global CDN (`benjamin-norbom.pages.dev` or a custom domain like `benjaminnorbom.com`), paired with the same GitHub Release URL for the >25 MB `.exe` wallpaper installer.
