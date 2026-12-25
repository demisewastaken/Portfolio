# Portfolio OS

A **Light-mode-default**, Light/Dark macOS Liquid Glass desktop OS portfolio website built with **Vite**, **React**, **TypeScript**, and **Tailwind CSS**. Uses original minimal brand iconography, custom PNG dock artwork, classic blue macOS-style desktop folders, and relative asset paths so it works both locally and under any GitHub Pages repository subpath.

## Features

- **Liquid Glass Light, Dark & Auto (IST) Themes** — Defaults to **Light Mode** with an accessible Sun/Moon toggle in the Menu Bar, an `Auto` IST option in Control Center, and `Light` / `Dark` / `Auto (IST)` cards in Settings (`6 AM–6 PM IST` Light, `6 PM–6 AM IST` Dark), persisted in `localStorage`.
- **Spotlight (`⌘K` / `Ctrl+K`), Mission Control (`F3` / `Alt+M`) & Desktop Menu** — Unified centered Spotlight launcher, all-windows Mission Control overview, right-click desktop context menu (`>= 768px`) with draggable Sticky Notes (`portfolio-sticky-notes`), and a collapsible Focus Timer + synthesized Web Audio Ambient Sound widget (`Rain` / `Hum`).
- **One-Click Recruiter View (`?view=summary`)** — Clean printable single-sheet summary pulled live from `portfolio.ts`, accessible via the Menu Bar **Summary** pill, `?view=summary` query parameter, Spotlight, or `summary` / `recruiter` in Terminal.
- **Dual Wallpaper Slots + Built-in Fallbacks** — Optional `wallpaper-light.jpg` and `wallpaper-dark.jpg` slots with airy sky/pearl Light fallback waves and deep midnight-navy Dark fallback silk ribbons.
- **Modern Liquid Glass Top Menu Bar** — Custom optically balanced geometric SVG status icons (brand mark, Wi-Fi, Battery, Sound toggle, Theme toggle, Spotlight quick-jump search, two-track Control Center toggle, and live clock).
- **Classic Blue macOS Desktop Folders** — Layered cerulean-to-sky blue SVG folders (`Gallery`, `Projects`, `Hobbies`, `Terminal`, and `Contact`) with embossed category glyphs centered on each front flap.
- **Custom PNG Dock Icons & Reordering** — Floating Liquid Glass dock capsule powered directly by 11 PNG files in `public/images/icons/` (including external shortcuts for **DiChess** and **GharKhoj**), featuring configurable rAF hover magnification, glass tooltips, open-window dots, desktop drag-and-drop reordering persisted in `localStorage`, and full macOS toggle semantics (open / restore / focus / minimize topmost / Show Desktop).
- **Window Manager** — Reusable Liquid Glass `WindowFrame` with smooth GPU-only open/close/minimize/restore animations, enlarged clickable traffic-light hit targets, dragging (zero lag while dragging), maximize/restore, and bring-to-front focus stacking.
- **All 8 Interactive Windows** — Complete `About Me` hero card with portrait and categorized skills, Finder-style `Projects` browser, real `Gallery` (`All Photos`, `Certificates`, `Photography`, `Events`) with Quick Look lightbox, Notes-style `Hobbies` journal, `Academics` timeline (`Class 10 → Class 12 → B.Tech CSE`), interactive `Terminal` console, `Contact` Mail/Compose window (`mailto:` + Copy Message), and persistent `Settings`.
- **Draggable Desktop Folders** — Move any folder around the desktop (`>= 768px`); positions clamp cleanly inside the usable viewport and persist in `localStorage` (`portfolio-folder-positions`). Reset anytime from **Settings → Desktop → Reset Folder Positions** or **Menu Bar → View → Reset Folder Positions**.
- **Responsive Layout** — Clean mobile and tablet experience with all 5 folders visible inside `390px`, dead-centered scrollable windows, and horizontally fitted dock.

## Folder Structure

```text
.
├── .github/
│   └── workflows/
│       └── deploy.yml          # GitHub Pages CI/CD workflow
├── public/
│   ├── certificates/           # Real certificate scans/badges (exact case)
│   │   ├── dastan.png
│   │   ├── icpc.jpg
│   │   ├── leetcode100days.png
│   │   ├── ml.jpg
│   │   ├── python.jpg
│   │   └── unstop.jpg
│   ├── images/
│   │   ├── events/             # Real event photos (optimized .jpg)
│   │   ├── icons/              # Custom PNG dock icons (11 total)
│   │   │   ├── aboutme.png
│   │   │   ├── academics.png
│   │   │   ├── chess.png       # External DiChess Dock shortcut
│   │   │   ├── desktop.png
│   │   │   ├── gallery.png
│   │   │   ├── gharkhoj.png    # External GharKhoj Dock shortcut
│   │   │   ├── mail.png
│   │   │   ├── notes.png
│   │   │   ├── project.png
│   │   │   ├── settings.png
│   │   │   └── terminal.png
│   │   ├── logos/              # Social & hobby PNG/SVG brand logos
│   │   ├── photography/        # Optimized web-safe photography (.JPG/.jpg)
│   │   ├── og-preview.jpg      # 1200x630 Open Graph / Twitter preview
│   │   ├── profile.jpeg        # Portrait photo used across About, Contact & Settings
│   │   └── wallpaper-*.jpg     # Custom Light/Dark wallpapers
│   └── resume/
│       └── Resume.pdf          # Resume PDF (exact capital R for GitHub Pages)
├── src/
│   ├── components/
│   │   ├── AboutWindow.tsx         # Hero "About Me" window with portrait & skills
│   │   ├── AcademicsWindow.tsx     # Verified transcripts & SVG SGPA chart
│   │   ├── ContactWindow.tsx       # Mail-inspired info & mailto Compose window
│   │   ├── DesktopContextMenu.tsx  # Portal right-click desktop actions menu
│   │   ├── DesktopFolder.tsx       # Draggable blue macOS folder with embossed glyph
│   │   ├── Dock.tsx                # 11-icon reorderable Dock with rAF magnification
│   │   ├── FocusWidget.tsx         # Collapsible Pomodoro & Web Audio ambient widget
│   │   ├── GalleryWindow.tsx       # Real Gallery with zoom/pan Quick Look lightbox
│   │   ├── HobbiesWindow.tsx       # Notes-inspired hobbies & Chess.com profile card
│   │   ├── MatrixOverlay.tsx       # Terminal digital-rain canvas overlay (lazy)
│   │   ├── MenuBar.tsx             # Liquid Glass menu bar, Summary & status controls
│   │   ├── MissionControl.tsx      # All-windows overview (F3 / Alt+M)
│   │   ├── ProjectsWindow.tsx      # Finder-style project browser & case study view
│   │   ├── RecruiterView.tsx       # Printable ?view=summary sheet (lazy)
│   │   ├── SettingsWindow.tsx      # Appearance, Glass, Dock, Desktop & About OS settings
│   │   ├── SpotlightModal.tsx      # Centered ⌘K / Ctrl+K launcher modal
│   │   ├── StickyNoteWidget.tsx    # Draggable persisted desktop sticky notes
│   │   ├── TerminalWindow.tsx      # Terminal-first interactive shell console
│   │   ├── Wallpaper.tsx           # Custom photo & ambient gradient wallpapers + scrim
│   │   └── WindowFrame.tsx         # Liquid Glass OS window container & animations
│   ├── data/
│   │   └── portfolio.ts        # Single source of truth for personal details & content
│   ├── types/
│   │   ├── settings.ts         # Persisted OS settings & accent swatches
│   │   └── window.ts           # Window state & metadata types
│   ├── App.tsx                 # Theme state, desktop layout & window manager
│   ├── index.css               # Tailwind CSS v4 import & Liquid Glass tokens
│   ├── main.tsx                # React entry point
│   └── vite-env.d.ts           # Vite client types
├── index.html
├── package.json
├── tsconfig.json
└── vite.config.ts              # Configured with base: './'
```

## Customizing Your Portfolio

All personal details, wallpapers, dock icons, projects, gallery pieces, skills, and folders live in one file:

**[`src/data/portfolio.ts`](./src/data/portfolio.ts)**

1. **Identity, Bio & Categorized Skills** — Edit `portfolio` (`name`, `roleBadge`, `greeting`, `bio`, `institution`, `location`, `availability`) and `skillGroups` (`Languages`, `Frontend & Mobile`, `Backend & Data`, `AI & Core`).
2. **Theme & Default Mode** — Light Mode is the default on first visit; choose **Light**, **Dark**, or **Auto (IST)** (`6 AM–6 PM IST` Light, `6 PM–6 AM IST` Dark) in **Settings → Appearance** (or toggle quickly via the Menu Bar / Control Center).
3. **Custom Wallpapers** — Drop `wallpaper-light.jpg` and/or `wallpaper-dark.jpg` into `public/images/` and update `portfolio.wallpapers` (set either field to `null` to use built-in abstract Liquid Glass waves).
4. **Custom Dock Icons (`public/images/icons/`)** — All 11 PNG icons load via `resolveAssetUrl()`: `desktop.png` (pinned first), `aboutme.png`, `gallery.png`, `project.png`, `notes.png`, `academics.png`, `mail.png`, `terminal.png`, `chess.png` (external **DiChess** shortcut), `gharkhoj.png` (external **GharKhoj** shortcut), and `settings.png`. Both external shortcuts pull `liveUrl` directly from `projects`. Drag icons horizontally on desktop or reorder via **Settings → Dock**.
5. **Profile Photo** — Wired to `public/images/profile.jpeg` (`profileImage: 'images/profile.jpeg'`) across `About Me`, `Contact`, `Settings`, and `Recruiter View`, with automatic `DG` monogram fallback on error.
6. **Hobbies** — Edit the `hobbies` array (`iconPath`, `darkInvert`, optional `profileLink`, optional `teaser`) inside `src/data/portfolio.ts`.
7. **Academics Transcript** — Edit `academicsData` in `src/data/portfolio.ts` for B.Tech CSE semester tables, Cambridge A Level / AS Level results, and Class 10 SEE records (no certificate scans or private IDs are stored in the repository).
8. **Terminal** — Interactive read-only shell supporting `help`, `whoami`, `resume` (alias `cv`), `projects`, `academics`, `skills`, `hobbies`, `contact`, `summary` (`recruiter`), `ls [dir]`, `cat <file>`, `neofetch`, `matrix`, `confetti`, `chess`, `history`, `theme`, `open <window>`, and `clear`, with `Tab` autocomplete, `↑`/`↓` history, and clickable command chips.
9. **Projects & Fullscreen Case Studies** — Five real projects (`DiChess`, `GharKhoj`, `Paytm Soundbox-to-Credit`, `Sweet 19`, and `Cashify E-Commerce Clone`) live in `src/data/portfolio.ts` in showcase order `1 → 5`, with multi-repo link support (`repoLinks`) for `DiChess` (`Frontend` / `Backend`). Cover screenshots live in `public/images/`: `dichess.png`, `gharkhoj.png`, `paytmsoundbox.png`, `birthday.png`, and `cashifyclone.png` (missing images fall back cleanly to inline `ProjectArtwork`).
10. **Gallery (Certificates, Photography & Events)** — Certificates load from `public/certificates/` (`object-contain`), Photography from `public/images/photography/`, and Events from `public/images/events/` with zoom/pan Quick Look lightbox (`1x–4x`, wheel zoom, drag pan, `Hide Info`).
11. **Settings, Dock Tab, Focus Widget & Persistence** — Preferences (`themeMode`, `accent`, `wallpaperChoice`, `wallpaperDim`, `glassIntensity`, `reduceMotion`, `dockAutoHide`, `dockSize`, `dockMagnification`, `dockMagnificationLevel`, `dockShowIndicators`, `dockShowTooltips`, `dockOrder`, `showFolderLabels`, `showFocusWidget`) persist under `portfolio-settings`; draggable folder coordinates persist under `portfolio-folder-positions`; optional sticky notes persist under `portfolio-sticky-notes`. Customize Dock auto-hide, icon size (`Small`/`Medium`/`Large`), magnification level (`Subtle`/`Normal`/`Large`), running dots, hover tooltips, order, and resets inside **Settings → Dock**.
12. **Resume / CV PDF** — Wired to `public/resume/Resume.pdf` (exact capital `R` for GitHub Pages) via `resumePath: 'resume/Resume.pdf'` and `resumeDownloadName: 'Dikshit_Ghimire_Resume.pdf'`. Accessible from **About Me**, **Menu Bar → Studio**, **Spotlight**, **Recruiter View**, **Desktop Context Menu**, and the `resume` / `cv` Terminal command.
13. **Contact, Email & Socials** — Direct email (`dikshitghimire100@gmail.com`) and 6 live social links with custom logos in `public/images/logos/`. `ContactWindow` validates the form client-side and builds a `mailto:` draft plus a **Copy Message** button with zero backend calls.
14. **Folders, Dock & Open Graph** — Update `desktopFolders` and `dockApps` directly. For rich link previews on LinkedIn/X/WhatsApp, replace `./images/og-preview.jpg` inside `index.html` with your absolute GitHub Pages URL (`https://demisewastaken.github.io/<REPO_NAME>/images/og-preview.jpg`) after pushing.

All local assets under `public/` are automatically resolved with `import.meta.env.BASE_URL` so paths work identically in local dev, preview, and GitHub Pages subpaths.

## Running Locally

```bash
npm install
npm run dev
```

Useful verification commands:

```bash
npx tsc --noEmit   # TypeScript type check
npm run build      # Production build into ./dist
npm run preview    # Preview the built site locally
```

## Deploying to GitHub Pages

This project is pre-configured with `base: './'` in `vite.config.ts` and includes `.github/workflows/deploy.yml`.

1. Initialize Git and push to a GitHub repository:
   ```bash
   git init
   git add .
   git commit -m "Initial portfolio OS setup"
   git branch -M main
   git remote add origin https://github.com/<your-username>/<your-repo>.git
   git push -u origin main
   ```
2. In your GitHub repository, open **Settings → Pages**.
3. Under **Build and deployment → Source**, choose **GitHub Actions**.
4. Every push to `main` automatically runs `npm ci`, typechecks, builds `./dist`, and deploys via `actions/deploy-pages`.
