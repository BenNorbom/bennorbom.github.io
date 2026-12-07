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
| `/marchhold/` | MarchHold: full-screen opening cinematic, download, gameplay | `marchhold/index.html`, `src/pages/marchhold.ts`, `public/videos/marchhold/` |
| `/admin/` | Site owner sign-in (turns on text editing in that browser; not in the menu, not indexed) | `admin/index.html`, `src/admin/` |

The header, footer and menu are in `src/layout.ts`. Don't add a page at `/Prosect/`: that address belongs to the Prosect repo's iPhone app (addresses are case-sensitive). `public/prosect/` and `public/AnatomyViz/` only redirect there (AnatomyViz was Prosect's old name).

The Prosect download buttons find the newest Windows and Mac installers on the Prosect GitHub releases when the page opens, so a new Prosect release needs no website change.

## Editing the text (admin)

All text lives in [`src/content.json`](./src/content.json). The site owner edits it on the website itself:

1. Open **https://bennorbom.github.io/admin/** and sign in with the admin username and password.
2. Go to any page and click **✎ Edit text** in the Admin bar at the bottom. Click any text and type. Blue outlines are page text; purple outlines are labels and buttons. The page menu in the bar moves between pages while editing.
3. Edits are kept in your browser until you click **Publish**, which commits `src/content.json` to GitHub; the site rebuilds with them in about a minute. **Discard changes** throws away what you haven't published.

Visitors never see the editor or download its code.

**How the sign-in works without a server** (`src/admin/auth.ts`): the site is static, so there is nothing that could check a password. Instead, the username and password unlock a GitHub key: a fine-grained token that can only change this repository's files, stored in [`public/admin-lock.json`](./public/admin-lock.json) encrypted with AES-256-GCM under a key derived from the username and password (PBKDF2-SHA256, 600,000 rounds). Signing in means decrypting it; without the right username and password the key can't be read, and without the key nothing can be changed. Because the encrypted file is public, the password must be strong (at least 12 characters; a browser-generated password is best).

**One-time setup:** open `/admin/` (it shows a setup form while `public/admin-lock.json` doesn't exist), choose a username and password, and paste a GitHub key: GitHub → Settings → Developer settings → **Fine-grained tokens → Generate new token**, *Only select repositories* → `BenNorbom/bennorbom.github.io`, **Contents: Read and write**, longest expiration. The setup form links to that page. When the key expires, sign in and use **Change username, password or GitHub key** to paste a new one. A forgotten password can't be recovered: delete `public/admin-lock.json` in the repository and set up again.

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

## MarchHold opening video

The MarchHold page opens on the game's opening cinematic, full screen and muted, with buttons for sound and replay. The files in `public/videos/marchhold/` are recorded from the game itself with Godot's Movie Maker (see the MarchHold README): `opening-900.mp4` for wider screens, `opening-540.mp4` for phones, and `opening-poster.webp`, which shows before the video loads and for visitors who prefer reduced motion. After replacing them, change `OPENING_VERSION` in `src/pages/marchhold.ts` so browsers fetch the new files.
