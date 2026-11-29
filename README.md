# CampusLife: interactive prototype

CampusLife helps University of Bahrain students discover, register for, manage and review campus events, and take part in clubs. This repository is a browser-based interactive prototype for the ITCS316 Human-Computer Interaction group project. It is shown inside device frames (iPhone, two iPhones, iPad, MacBook) or as a full-screen web app.

Everything runs in the browser. There is no backend, no real sign-in and no network calls; data comes from `data/*.json` and is saved in your browser's `localStorage`.

## Run it locally

You need Node.js 20 or newer.

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # builds the site into docs/
npm run preview    # serves docs/ at http://localhost:4173
```

## How to demo (the simulated day)

The app runs on a simulated clock: **Sunday 29 November 2026, 09:41** (Bahrain time), set in `src/config.ts`. The sample data tells this story:

- **Build-a-Bot Night is today at 6:00 PM.** It is the first card on Home; tap it for the ticket and QR code.
- **The Beach Clean-up moved from 8:00 to 7:30 AM** (Sat 5 Dec). There is a notification from 08:10 this morning, a "Changed" tag in My Events and an orange banner on the ticket.
- **It clashes with the Campus Sustainability Challenge** (Sat 5 Dec, 10:00–10:30 overlap). My Events tags it "Clash", the calendar's week view outlines it in red, and the AI assistant explains it.
- **The Blood Donation Drive is full** and you are **#3 on the waitlist**.
- **China in the Eyes of Youth** (25 Nov) was attended and is waiting for a rating: My Events → Past → Rate, or the "How was it?" notification.

A good 3-minute walk-through:

1. Home → scroll down: the Explore header slides in and the selected tab moves to Explore. Keep scrolling to "You're all caught up".
2. Explore → turn on **Open seats**, open **Filters**, choose a few, and watch the live "Show N events" count. Pick filters that match nothing to see the smart suggestions.
3. Open **Board Games & Karak Night** → Register → fill in the form (try a 6-digit phone number to see inline validation) → ticket with a real QR code → Add to calendar downloads an `.ics` file.
4. My Events → swipe a row left (works with a mouse drag) → Cancel → **Undo** within 5 seconds. Try the view switcher (List, Cards, Gallery, Compact, Calendar) and **Ask AI**.
5. Past → Rate China in the Eyes of Youth → write "the speaker was an idiot" → the review check blocks it until you edit the text.
6. Clubs → Discover → join an open club, or request an approval club (it is approved automatically after 5 seconds).
7. Toolbar → **Start as → New student** for the full first-run flow: splash, sign-in (any password works), onboarding, the "Whipping up your suggestions" loader and the guided tour.

The signed-in student is always the record in `data/student.json` (Mohammed Badi, Computer Science, Year 2), the way a real app would get it from the university after single sign-on.

## The showcase toolbar

- **Device**: iPhone · iPhone Duo (two phones, independent navigation, shared data; the "Theme" pill sets the right phone to the opposite theme) · iPad · MacBook · Full screen (`Esc` returns).
- **Rotate** iPhone, Duo and iPad between portrait and landscape. The current scale shows next to it.
- **Appearance**: System · Light · Dark. It is the same setting as the app's own Settings → Appearance.
- **Start as**: Returning student (Home, signed in) or New student (splash → sign-up → onboarding → tour).
- **Jump** (`Cmd/Ctrl + K`): open any of the 49 screens by ID, plus demo variants (other events, calendar views, application statuses, tour steps).
- **Design boards**: all four boards (low fi, mid fi, hi-fi light, hi-fi dark) with pan and zoom. Click a screen ID on a board to open that screen live.
- **Reset demo data** (bin icon): signs out and restores everything from the JSON files.

## Pitch mode (`#/pitch`) and the QR page (`#/open`)

A guided 5-minute presentation for the live pitch, built from the real app (spec: `design/pitch/PITCH_BRIEF.md`). Open it with the **Pitch** button in the toolbar, or go to `#/pitch`.

- **Forward:** scroll down, `↓`, `Space`, `PageDown` or a presentation clicker. A step that needs an action (the hint says "Tap **Register**") will not move on until you tap the highlighted spot inside the phone. Every other tap in the phone does nothing.
- **Back:** scroll up, `↑` or `PageUp`. This goes back one step and puts the app back exactly as that step started.
- **Presenter keys:** `T` shows the timer and the script line for the current step (it turns amber when a chapter runs over budget). `Shift+N` forces a stuck step forward. `R` restarts with fresh demo data. `Esc` goes back to the showcase.
- Chapter 1 always starts signed out with fresh data, on the simulated clock (Sunday 29 November 2026, 09:41). The demo runs on its own copy of the data, so the showcase's data is not touched.
- The page is dark. Tapping **Light** in Settings → Appearance switches the app and the whole page live.
- `#/pitch?step=<id>` opens one step directly, for rehearsing (step ids are in `src/pitch/steps.ts`).
- `#/open` is where the QR code on the last slide leads. On a phone it offers Send to my laptop, Copy link and Continue on this phone. On a laptop it opens the showcase.

Check the whole run with `npm run dev`, then `npm run pitch-test`. It plays the full pitch at 1920 × 1080 the way a presenter would, checks the gates, going back and overflow at 1280 × 720, 1440 × 900 and 1920 × 1080, and prints a time estimate. Screenshots go to `captures/pitch/`.

## Shareable URLs and screenshot mode

The toolbar keeps its state in the URL hash, so any view can be linked:

```
#/?device=iphone&theme=dark&screen=E1&event=beach-clean-up&orientation=portrait&chrome=0
```

| Parameter | Values |
| --- | --- |
| `device` | `iphone`, `duo`, `ipad`, `macbook`, `full` |
| `theme` | `light`, `dark`, `system` |
| `screen` | any of the 49 IDs (A1…S6) |
| `event`, `club` | ids from `data/events.json` and `data/clubs.json` for detail screens |
| `orientation` | `portrait`, `landscape` |
| `chrome=0` | hide the toolbar: only the device on the background, for clean screenshots |
| `bg=0` | also remove the background (transparent page) |
| `tour=<step>` | open the guided tour at that step (1–10) |
| `state=reset` | load fresh demo data first |
| `start=new` | start as a new student |

### Capture every screen

```bash
npm run build
npm run preview          # keep this running
npx playwright install chromium   # first time only
npm run capture          # in a second terminal
```

PNG files go to `captures/light/<ID>.png` and `captures/dark/<ID>.png` (iPhone, 2×), plus iPad and MacBook views in `captures/devices/`. `captures/` is not committed.

## Deploy with GitHub Desktop (GitHub Pages)

The site is served from the `docs/` folder on the `main` branch, so the built files are committed.

1. Run `npm run build`. It updates `docs/` (including `404.html` and `.nojekyll`).
2. In GitHub Desktop, write a summary (for example "Update prototype"), click **Commit to main**, then **Push origin**.
3. First time only: on github.com open the repository → **Settings → Pages** → **Source: Deploy from a branch** → Branch **main**, folder **/docs** → **Save**.
4. After a minute or two the site is live at `https://<your-username>.github.io/<repo>/`.

Every later update is the same: build, commit, push.

## Project structure

```
src/
  config.ts            simulated clock, university domain, app version
  shell/               showcase: toolbar, device frames, URL hash, Jump to screen, design boards viewer
  app/                 app instance (own navigation per device), layouts (phone, tablet rail, web sidebar), screen registry
  screens/             one folder per area: start, onboarding, home (+ tour), explore, event, myevents, feedback, clubs, shared, settings
  ui/                  design system: Liquid Glass buttons, chips with edge fade, sheets, toasts, cards, icons
  store/               shared data store (React context + reducer, saved to localStorage)
  lib/                 clock, dates, filters, notifications, review check, .ics, certificate PDF, i18n (English + Arabic)
data/                  events, clubs, student (final) + club-extras.json (members, channels, posts, reviews)
assets/                icons, logos, fonts, event covers and thumbnails
design/                wireframes, hi-fi boards, outline
docs/                  the built site (GitHub Pages)
```
