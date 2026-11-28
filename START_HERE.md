# Start here: build and publish the CampusLife website

You need: **Node.js 20 or newer** (nodejs.org, LTS), **Claude Code**, **GitHub Desktop**, and a GitHub account.

## 1. Put the folder where GitHub Desktop expects it
Unzip this folder to, for example, `Documents/GitHub/campuslife`. The folder name becomes the repo name and the site address: `https://<your-username>.github.io/campuslife/`.

## 2. Make it a GitHub repository (GitHub Desktop)
1. **File → Add local repository…** → choose the `campuslife` folder → click **create a repository** → **Create repository**.
2. Click **Publish repository**. Untick **Keep this code private** (GitHub Pages is free for public repos; private repos need GitHub Pro, which is free with the Student Developer Pack).

## 3. Build with Claude Code
1. In GitHub Desktop: **Repository → Open in Terminal** (Mac) or **Open in Command Prompt** (Windows).
2. Type `claude` and press Enter.
3. Paste the prompt from `KICKOFF_PROMPT.md`.
4. Read Claude's M0 plan, answer its questions, and reply "Approved, go ahead". It then builds milestone by milestone. When it asks to run commands like `npm install` or `npm run build`, allow them.
5. To look at the site while it's being built, ask Claude to run `npm run dev` and open the address it prints (usually `http://localhost:5173`).

## 4. Publish (first time)
1. After a milestone finishes (it runs `npm run build`, which updates `docs/`), go to GitHub Desktop: write a summary such as "M3 required screens", click **Commit to main**, then **Push origin**.
2. On github.com, open the repo → **Settings → Pages** → **Source: Deploy from a branch** → Branch **main**, folder **/docs** → **Save**.
3. After 1–2 minutes the site is live at `https://<your-username>.github.io/campuslife/`.

## 5. Every update after that
Claude builds → GitHub Desktop **Commit** → **Push**. The site updates within a minute or two.

## Useful links once it's live
- Any screen: `…/campuslife/#/?device=iphone&theme=dark&screen=E1&event=startup-weekend`
- Clean screenshot of a screen: add `&chrome=0`
- All screenshots for the slideshow and report: ask Claude to run `npm run capture` (they go into `captures/`)

## What's in this folder
| Path | What |
|---|---|
| `CLAUDE.md` | The full brief Claude Code follows |
| `KICKOFF_PROMPT.md` | Your first message to Claude Code |
| `design/hifi/` | High-fidelity Liquid Glass screens, light and dark (SVG boards + one PNG per screen) |
| `design/` | Outline, wireframes v2 (with real events), per-screen images, backgrounds, editable cover and thumbnail SVGs |
| `data/` | 15 final sample events, 6 clubs, the demo student |
| `assets/` | Nav icons, logos, IBM Plex Sans Arabic, event covers |
