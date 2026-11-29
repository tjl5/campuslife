# CampusLife interactive prototype — project brief

CampusLife is a mobile app that helps university students discover, register for, manage and review campus events, and take part in clubs (ITCS316 Human-Computer Interaction group project). This repo is a **browser-based interactive prototype** of that app, shown inside device frames (iPhone, two iPhones, iPad, MacBook) or as a full-screen web app.

Read this whole file before writing code. Re-read it at the start of every milestone.

---

## 1. Sources of truth (read these first)

| File | What it is | How to use it |
| --- | --- | --- |
| `design/CampusLife_Design_Boards.svg` | All four boards in one file, side by side: low fidelity, mid fidelity (events), high fidelity light, high fidelity dark | Overview, and shown in the showcase's **Design boards** viewer (§3). Also the file we import into Figma. |
| `design/CampusLife_Wireframes_LowFi.svg` | The original low-fidelity wireframes | History only. |
| `design/CampusLife_Wireframes.svg` | Wireframes v2 of all 49 screens, each labelled with an ID (A1, H1, X1, E1…), filled with the **real sample events and their covers** | **Layout, hierarchy, copy and component placement.** Match it closely. It is the phone layout. The event names, dates, tags and states shown match `data/events.json` and the simulated clock. |
| `design/hifi/CampusLife_HiFi_Light.svg`, `design/hifi/CampusLife_HiFi_Dark.svg` | **High-fidelity versions of all 49 screens** in iOS 26-style Liquid Glass, light and dark, with real content | **The visual target.** Match colours, glass materials, radii, spacing, type and copy. Per-screen PNGs: `design/hifi/screens/light/<ID>.png` and `design/hifi/screens/dark/<ID>.png`. |
| `design/screens/<ID>.png` | Each wireframe screen exported on its own (780 × 1688) | Quick reference when building one screen; compare your Playwright screenshots against these. |
| `design/outline.md` | Screen-by-screen spec with the same IDs: purpose, layout, interactions, states, flows | **Behavior.** Every interaction described there must work. |
| `design/backgrounds/` | `background-light.webp/.jpg` and `background-dark.webp/.jpg` (3840 × 2160, recoloured to the brand palette) | Page background behind the device frames (see §4). Use the `.webp`, with the `.jpg` as fallback. Copy both into `public/backgrounds/` so they ship with the build. |
| `assets/icons/` | Nav icons, each in `*-inactive.svg` (grey) and `*-active.svg` (woven lattice) | Bottom bar, sidebar, top bar. Use the files as-is, do not redraw. |
| `assets/logo/` | `logo-full-light.svg` (dark text, for light theme), `logo-full-dark.svg` (white text, for dark theme), `logo-symbol.svg` (the woven diamond) | Splash, sign-in, sidebar header, loaders. The splash animates the symbol's strands. |
| `data/events-brief.md` | Readable summary of the 15 sample events | Already converted. Read it to understand the demo story; do not regenerate `events.json` from it. |
| `assets/fonts/` | IBM Plex Sans Arabic (all weights) | Arabic UI font. |
| `assets/events/` | One typographic cover per event, `<event id>.webp` + `.jpg`, 1600 × 900 (16:9) | Event cards, E1 hero, R1/R2/F1 thumbnails, club posts. Sources (editable SVG) in `design/event-covers/`. |
| `data/events.json` | 15 final sample events (real UoB events plus 3 club events) | All event content. Never hard-code events in components. Final: do not rewrite. |
| `data/student.json` | The signed-in student's university record | Name, ID, major, year, email (shown as "From your university profile"). |
| `data/clubs.json` | 6 sample clubs, linked to events by `organizerClubId` | Clubs tab, club pages, rankings. Add channels, members and reviews as extra local mock data if screens need them. |

Rules:
- The outline's example events (e.g. "Build Your First CV") are older placeholders. The real content is `data/events.json`, as shown in the v2 wireframes.
- If the wireframe and the outline disagree: follow the **wireframe for layout** and the **outline for behavior**, and list every conflict you found in your milestone summary.
- The hi-fi boards in `design/hifi/` are the visual target; the wireframes show structure and flows. Where the hi-fi and the wireframe differ (for example the Event details hero is a rounded card under the glass buttons, R1 shows the phone error state), **follow the hi-fi**.
- Do not add features that are not in the outline without asking. If something is ambiguous, ask instead of guessing.

---

## 2. Tech stack

- Vite + React + TypeScript. No backend.
- Styling: CSS variables for design tokens + CSS Modules. No UI kit.
- State: React context + reducer, persisted to `localStorage` (wrap every read/write in try/catch; the app must still work if storage is unavailable).
- Animations: the `motion` library (Framer Motion) is allowed. Respect "Reduce motion" (app setting) and `prefers-reduced-motion`.
- QR codes: the `qrcode` package.
- Fonts: `@fontsource/inter` (weights 400/500/600/700/800). IBM Plex Sans Arabic from `assets/fonts` via `@font-face`.
- No real sign-in, no real AI API, no network calls. Everything is simulated from local data.
- Scripts: `npm run dev`, `npm run build`, `npm run preview`.

### Hosting: GitHub Pages, pushed with GitHub Desktop (no GitHub Actions)

The site is published from the **`docs/` folder on the `main` branch**. I commit and push with GitHub Desktop, so the built site must be in the repo.

- `vite.config.ts`: `base: './'` (relative paths, so it works under `https://<user>.github.io/<repo>/`), `build.outDir: 'docs'`, `build.emptyOutDir: true`.
- Add `public/.nojekyll` (so GitHub serves files that start with `_`) and copy `index.html` to `404.html` in the build (add a tiny script `postbuild` in `package.json`).
- No server routes: the app uses an in-memory router per device, and the shell keeps its state in the URL **hash** (see §3 screenshot mode), so refreshing any URL works on Pages.
- Every asset path must be relative or imported through Vite; never start a path with `/`.
- **After every milestone:** run `npm run build`, check `npm run preview` works, and leave `docs/` updated so I can commit and push it. `node_modules/` stays in `.gitignore`; `docs/` must **not** be ignored.
- `README.md` must include the deploy steps (§8 M10).

---

## 3. Architecture: shell vs app

There are two separate layers:

1. **Showcase shell**: the page with the background, the toolbar and the device frames.
2. **CampusLife app**: the actual app UI, rendered *inside* a viewport given by the shell.

The app must lay itself out from the **viewport size it is given, not the browser window** (use a `ViewportContext` with width, height and layout mode, and/or CSS container queries). Each device instance is a separate app instance with **its own navigation stack** (in-memory router), but all instances **share one persisted data store**, so registering on one iPhone updates the other immediately.

### Device modes

| Mode | Logical viewport | Frame | App layout |
| --- | --- | --- | --- |
| iPhone | 390 × 844 (landscape 844 × 390) | iPhone 15-style: rounded corners, Dynamic Island, status bar (9:41, signal, battery), home indicator | Phone |
| iPhone Duo | two iPhones side by side, 390 × 844 each | same as iPhone | Phone. Independent navigation, shared data. Left starts on H1, right on M1. A small "Theme" pill above the right phone can set it to the opposite theme, to compare light and dark side by side. |
| iPad | 820 × 1180 (landscape 1180 × 820) | iPad Air-style: thin even bezels, rounded corners | Tablet |
| MacBook | 1440 × 900 | MacBook-style: screen with notch, bezel, hinge and base | Web |
| Full screen | the browser window | no frame | Web (truly responsive to the window) |

- Frames scale down to fit the available space (keep aspect ratio, never upscale beyond 100%). Show the current scale (for example "78%") in the toolbar.
- Rotate button rotates iPhone, iPhone Duo and iPad between portrait and landscape with a smooth animation. Disabled for MacBook and Full screen.
- In Full screen mode the toolbar collapses into a small floating button (top-right) and `Esc` returns to the previous mode.

### Layout modes inside the app

- **Phone** (< 600 px wide): exactly the wireframes. Bottom tab bar, large titles, sheets from the bottom. In phone landscape keep the phone layout (it scrolls).
- **Tablet** (600–1023 px): left icon rail with the 5 tabs (icons + small labels); Explore and My Events become two-pane (list on the left, event details on the right); sheets become centered modals.
- **Web** (≥ 1024 px, used by MacBook and Full screen): left sidebar with the logo and the 5 sections as icon + label; top bar with the page title, a wide search field, the notifications bell and the profile photo; content max width 1200 px with multi-column event card grids; event details as a page with the Register panel sticky on the right instead of at the bottom; sheets become centered modals or side panels.

Same data, same features in every layout. Only arrangement changes.

### Showcase toolbar (floating, frosted glass, top center)

- Device switcher (segmented): iPhone · iPhone Duo · iPad · MacBook · Full screen.
- Rotate.
- Appearance: System · Light · Dark. This is **the same setting as the app's own Appearance screen (S2)**; changing either changes both.
- "Start as": **New student** (A1 → sign-up → onboarding → O6 → H1 with the guided tour) or **Returning student** (H1 directly).
- **Jump to screen** (also `Cmd/Ctrl + K`): searchable list of all 49 screen IDs and names. Selecting one navigates the active device to that exact screen and state, including sheets and dialogs (for example M4 opens M3 with the cancel sheet up). This is used to take screenshots for the report, so every ID must work.
- Reset demo data.
- **Design boards:** opens `CampusLife_Design_Boards.svg` (copied into `public/design/`) in a full-window viewer with pan (drag), zoom (wheel, pinch, + / −, Fit), and four buttons that jump to each board: Low fi · Mid fi · Hi-fi Light · Hi-fi Dark. Each phone frame on the boards is labelled with its screen ID; clicking a screen ID opens that screen live in the current device (same as Jump to screen). `Esc` closes the viewer.

### Shareable URLs and screenshot mode (needed for our slideshow and report)

The shell state lives in the URL hash, so any view can be linked and captured automatically:

`#/?device=iphone&theme=dark&screen=E1&event=beach-clean-up&orientation=portrait&chrome=0`

- `device`: `iphone`, `duo`, `ipad`, `macbook`, `full`. `theme`: `light`, `dark`, `system`. `screen`: any of the 49 IDs. `event`, `club`: optional ids for detail screens. `orientation`: `portrait` or `landscape`.
- `chrome=0` hides the toolbar and shows only the device frame on the background, centred, for clean screenshots. `bg=0` also removes the background (transparent page, frame only).
- `tour=<step>` opens the guided tour at that step; `state=reset` loads fresh demo data first.
- Add `scripts/capture.mjs` (Playwright, a dev dependency): it captures every screen ID in iPhone light and dark at 2× into `captures/<theme>/<ID>.png`, plus a few iPad and MacBook views. Run it with `npm run capture` against `npm run preview`. Keep `captures/` in `.gitignore`.

---

## 4. Background

- Use `background-light` in light theme and `background-dark` in dark theme (`.webp` with `.jpg` fallback via `image-set()`), `background-size: cover`, centred, fixed, behind the frames. Both are a purple light-pillar glow (dark: deep violet to brand purple with cyan at the sides; light: white-lavender glass panes). Keep the glow visible: don't cover it with large opaque panels. The toolbar is frosted glass (`backdrop-filter: blur(20px) saturate(180%)`).
- On mobile browsers (narrow windows), use `background-attachment: scroll` (fixed is unreliable on iOS Safari).
- The theme is resolved from the app's Appearance setting. Default is **System**, which follows `prefers-color-scheme` and updates live when the OS theme changes.
- Cross-fade between the two backgrounds over 300 ms when the theme changes.

---

## 5. Design system

**Brand colors (from the logo):** red `#FF3A00`, purple `#AD54FF`, cyan `#00BFFF`, green `#00D37C`, pink `#FF52D9`.

**Neutrals**

| Token | Light | Dark |
| --- | --- | --- |
| background | `#FFFFFF` | `#000000` |
| surface (grouped rows, search field, chips) | `#F2F2F7` | `#1C1C1E` |
| elevated (cards, sheets) | `#FFFFFF` | `#2C2C2E` |
| separator | `#E5E5EA` | `#38383A` |
| text | `#1D1D1F` | `#F5F5F7` |
| text secondary | `#6E6E73` | `#98989D` |
| text tertiary / inactive icons | `#8E8E93` | `#8E8E93` |

**Status:** success `#34C759`, warning `#FF9500`, danger `#FF3B30`.

- Primary buttons are capsules filled with the text color (black in light, white in dark) with an inverted label, as in the hi-fi.
- **Liquid Glass** (iOS 26 style) for everything that floats: the tab bar (a floating capsule 14 px from the sides, 12 px above the home indicator, with a soft tinted pill behind the selected icon), navigation buttons (44 px glass circles with a back chevron, glass capsules for text actions), the search field and filter button, secondary buttons, unselected chips, the Event details action buttons and the sticky Register bar. Implement glass with `backdrop-filter: blur(24px) saturate(180%)`, a translucent fill (light `rgba(255,255,255,.72)`, dark `rgba(44,44,46,.6)`), a top-to-bottom white highlight gradient, a 1 px gradient rim (bright top-left, faint middle) and a soft shadow. Content scrolls underneath. A fade under the tab bar keeps it readable.
- Cards are solid (white / `#1C1C1E`) with 20–24 px radius and a very soft shadow in light mode. Sheets are solid with a 36 px radius and the glass rim on top. Destructive buttons use danger red.
- Brand colors are used for the woven icons, the logo, celebrations, topic color dots, and small accents only; not for large surfaces.
- **Type (Inter):** large title 30/700, title 22/700, headline 17/600, body 15/400, subhead 13/400, tag 11/700. Arabic uses IBM Plex Sans Arabic.
- **Shape:** cards 16–18 px radius, buttons 14, chips fully rounded, sheets 26. 8 px spacing grid, 16 px side margins on phone. Tap targets at least 44 × 44.
- **Icons:** tab order Home (`home`), Explore (`explore`), My Events (`calendar`), Clubs (`clubs`), Settings (`settings`). Selected tab uses `*-active.svg`, others `*-inactive.svg`. Top-bar bell uses `notifications-inactive.svg` with a red count badge. Tabs are icon-only on phone, with long-press showing the name; every icon has an `aria-label`.
- **Horizontally scrolling rows (chips, carousels):** fade the edge where more content is hidden, using `mask-image` with a linear gradient about 24 px wide. Fade only the side(s) that actually have hidden content: right side at the start, both sides in the middle, left side at the end. Update on scroll and resize.
- **Motion:** pushes and sheets 250 ms ease-out; sheets drag down to dismiss; toasts slide up.
- **Event images:** every event has a 16:9 cover (`assets/events/<id>.webp`) and a square thumbnail (`assets/events/thumbs/<id>.webp`, one big glyph that stays readable at 48–72 px). Use the **thumbnail for any square or near-square slot** (list rows, slim cards, R1/F1 headers, the ticket) and the **cover only in 16:9 slots** (home carousel cards, the E1 hero card, club posts), never cropped to another ratio, so the headline is always readable. Keep a fallback (topic-color gradient + topic emoji) for any event without a file. Never add text over the covers; they already carry their own typography.
- **Topic colors** (dots, calendar, chips): tech `#00BFFF`, volunteering `#00D37C`, arts `#FF52D9`, business `#AD54FF`, career `#FF3A00`, sports `#FF3A00`, wellbeing `#AD54FF` at 70%, clubs & social `#FFD60A`, academic and student services `#8E8E93`.

---

## 6. Data

### Where the sample events come from

The data files are **final**: `data/events.json` (15 events), `data/clubs.json` (6 clubs) and `data/student.json`. Do not regenerate them. If a screen needs more mock data (club channels, members, reviews, notifications), put it in new files under `data/` and keep ids consistent.

### The simulated clock

Events use **real calendar dates**, chosen to be realistic for UoB (Sunday to Thursday, Saturday mornings for outdoor volunteering, nothing on Fridays or the 16–17 Dec National Day holidays, everything before finals). The app runs on a simulated clock:

- `src/config.ts`: `DEMO_NOW = '2026-11-29T09:41:00+03:00'` (Sunday). Every "today", "in 3 days", "Closing soon", countdown, calendar highlight and the status bar date use `now()` from one `clock.ts` module, never `new Date()` directly.
- `CLOCK_MODE`: `'fixed'` (default, always shows 29 Nov) or `'live'` (real time, for testing).
- The demo story at 09:41 on Sun 29 Nov: Build-a-Bot Night is **today at 18:00** (ticket and QR on Home); the Beach Clean-up's start moved from 08:00 to 07:30 (notification at 08:10 this morning); it clashes with the Sustainability Challenge on Sat 5 Dec (10:00–10:30 overlap); the blood drive is full and the student is #3 on the waitlist; China in the Eyes of Youth (25 Nov) is attended and waiting for a rating.

### `data/events.json` fields

| Field | Type | Notes |
| --- | --- | --- |
| `id` | string | Unique, also the image file name in `assets/events/` |
| `title` | string | Short title for cards (≤ 32 characters) |
| `titleFull` | string | Official name, shown on E1 under the title when different |
| `titleAr` | string | Arabic title (used when the language is Arabic) |
| `topic` | enum | `academic`, `career`, `tech`, `business`, `arts`, `sports`, `wellbeing`, `volunteering`, `clubs-social`, `student-services` |
| `type` | enum | `workshop`, `seminar`, `guest-lecture`, `conference`, `exhibition`, `competition`, `career-fair`, `info-session`, `performance`, `tournament`, `trip`, `volunteering`, `training` |
| `date`, `endDate` | "YYYY-MM-DD", endDate or null | Multi-day events have an `endDate`; `start` is on `date`, `end` on `endDate` |
| `start`, `end` | "HH:MM" | 24-hour, Bahrain time |
| `venue`, `building` | string | `building` is used by the Location filter (`Off campus` for trips) |
| `format` | enum | `in-person`, `online`, `hybrid` |
| `organizer` | string | Display name |
| `organizerClubId` | string or null | Links to a club in `clubs.json` |
| `seatsTotal`, `seatsTaken` | integer | Full when equal; "Few seats" when ≤ 10% left |
| `registrationCloses` | "YYYY-MM-DDTHH:MM" | "Closing soon" within 48 h; "Registration closed" after |
| `cost`, `costNote` | number, string or null | 0 = Free; `costNote` shown on E1 when present |
| `language` | enum | `en`, `ar` |
| `audience` | string[] | `all`, `staff`, `postgraduate`, `public`, or a college name (used by "Suggested for you") |
| `perks` | string[] | `certificate`, `volunteer-hours`, `food` |
| `volunteerHours` | number | 0 if none |
| `shortDescription` | string | Card line |
| `description` | string | 1–2 short paragraphs (`\n\n` between paragraphs) |
| `agenda` | `{time, item}[]` | |
| `speaker` | `{name, role}` or null | |
| `organizerQuestion` | string or null | Optional extra question in R1 |
| `extraFields` | array | Extra R1 fields: `{label, kind, options?, required, showIf?}`, where `kind` is `chips`, `chips-multi`, `checklist`, `checkbox`, `toggle`, `text` or `phone`. Render each with the matching control; `showIf` names a toggle that reveals it. |
| `rating` | `{average, count, note?}` or null | `note` such as "Last year's drive" is shown under the stars |
| `demoState` | enum or null | `registered`, `waitlist`, `saved`, `attended` (checked in, not rated), `rated` |
| `waitlistPosition` | integer or null | For `waitlist` |
| `myRating` | integer or null | The student's own stars for `rated` |
| `change` | `{field, from, to, reason, notifiedAt}` or null | Drives the "Changed" tag, the M3 banner and a notification |
| `sourceUrl` | string or null | Real event source; show "Based on a real UoB event" with the link in E1's About section |
| `sample` | boolean | `true` for the fictional club events |

### `data/clubs.json` fields

`id`, `name`, `nameAr`, `category` (a topic), `emoji`, `joinPolicy` (`open`/`approval`), `members`, `rating`, `rank`, `trend` (`up`/`down`/`same`), `demoMembership` (`member`, `requested` or null), `demoRole`, `description`, `coordinator`, `meets`.

### `data/student.json`

The university record: `name`, `studentId`, `email`, `major`, `college`, `year`, `photo` (file name or null).

### Derived behavior

- Seats left = `seatsTotal - seatsTaken` (+/- the demo student's own registration).
- Notifications (N1) are **generated from state**: reminders for registered events within 1 day, change notices from `change`, a certificate for `attended` events with the `certificate` perk, a rating prompt for `attended`, club news from clubs, application status updates.
- Persist in `localStorage`: registrations, waitlists, saved events, ratings and reviews, onboarding answers, profile edits, status, settings, tour completed, recent searches, club memberships, chat messages, club application draft and status, last seen app version.
- "Reset demo data" restores everything from the JSON files.

---

## 7. Screens and behaviors

Implement all 49 screens from the outline, with the same IDs used as route names (so Jump to screen can open any of them).

**Required first (these are graded):** H1 Home, X1 Explore, E1 Event details, R1 Registration form, R2 Confirmation + ticket, M1 My Events, M4 Cancel registration, F1 Rate event.

Behaviors that must work exactly as the outline describes:

1. **Home → Explore hand-off (H1):** use IntersectionObserver. When both the greeting and the My events section have scrolled completely out of view, a compact Explore header (search, filter button, topic chips with "For you" on) slides down and the selected tab moves to Explore. The feed keeps loading 10 more events at a time (skeletons) until H3 "You're all caught up". Scrolling back up past the boundary reverses it. Tapping the Home tab scrolls to top.
2. **My events carousel:** CSS scroll-snap, 85% card width so the next card peeks, position dots. Empty state H2 with the big + card.
3. **Guided tour (T1):** 10 steps, the spotlight box measures real element positions and glides between them (300 ms). "Tap" steps wait for the real tap. Step 9 auto-scrolls E1 while the box follows the info sections. Ends on the sticky Register button, then T2: confetti in the brand colors, logo, "Tutorial complete!", one random pun from the outline. Skip tour on every step. "Replay tutorial" in Settings.
4. **Filters (X1, X3, X4) work on real data:** topic chips, date presets, Open seats, Fits my schedule (hides events overlapping the student's registered events), sort, every advanced filter, a live result count on "Show N events", active-filter chips with ✕ and Clear all, and X4 suggestions that each remove one filter with the real resulting count.
5. **Search (X2):** recent searches (persisted, removable), trending, live suggestions grouped as Events, Clubs, Places with the match in bold.
6. **Registration:** E1 sticky bar states (Register, Join waitlist, Registered ✓ View ticket, Registration closed, Rate this event). R1 is a 90% sheet with locked university data, conditional dietary field (only if `food`), the organizer question if any, inline validation (Bahrain phone: 8 digits), consent checkbox. R2 shows a real QR code, reminder toggles and Add to calendar (downloads an .ics file). Full events go to R3 with the waitlist position.
7. **Cancel (M4):** from M3 or by swiping a row left in M1 (pointer events, works with mouse drag too). Confirmation sheet with reason chips; "Keep my spot" is the default; extra warning within 2 hours of the start; toast with **Undo** for 5 seconds.
8. **My Events views (M2):** List, Cards, Gallery, Compact, Calendar (Month and Week, week starts on the Settings choice; Sunday by default). The chosen view is remembered.
9. **AI assistant (M5):** scripted, but computed from real data: clash check, week summary, what to bring (from perks, venue, description), suggest an event for a free slot. Typing indicator, event cards with action buttons inside answers, the "AI" label and disclaimer.
10. **Review moderation (F1, C5):** check the comment against a small list of insults and personal attacks before submitting; show the warning card from the outline and keep Submit disabled until the text is edited.
11. **Clubs (C1–C8):** join (open) vs request to join (approval, auto-approved after 5 s for the demo), leave with the President guard, channels with locally stored messages, member profiles (only reachable through shared clubs), reviews, rankings with the "How rankings work" sheet, 5-step club application saved as a draft, status tracker (Jump to screen can advance the status for demos).
12. **Notifications (N1)** with filters and generated items; **What's new (N2)** shown once per app version (Jump to screen can show it any time).
13. **Settings (S1–S6):** Appearance drives the whole app and the shell background; text size scales the type; reduce motion; default My Events view; week start. Language: English and Arabic (switches to right-to-left with IBM Plex Sans Arabic and translates the main UI strings through an i18n dictionary); the other languages are listed as "Machine translated" and show a "Coming soon" note. Log out returns to A2.
14. **Start and onboarding (A1–A5, O1–O6). Sign-in is simulated; there is no real account system.** The signed-in student is always the record in `data/student.json` (Mohammed Badi, Computer Science, Year 2), the way a real app would get it from the university after single sign-on.
    - A2 Sign in: "Continue with Microsoft 365" shows a short simulated sign-in (spinner about 1 s) and signs in as that student. The email field is prefilled with the student's university email; **any password works**; Sign in is enabled once both fields are filled. "Forgot password?" runs the A3 flow (any 6-digit code).
    - A4 Create account: any address on `UNIVERSITY_DOMAIN` in `src/config.ts` (default `stu.uob.edu.bh`) is accepted, then A5 (any 6 digits), then onboarding O1–O6, then H1 with the guided tour. Whatever email is typed, the profile shown is still the `student.json` record ("From your university profile").
    - The session persists in `localStorage` until **Log out** (S6), which returns to A2. "Reset demo data" signs out and restores everything.
    - "Start as" in the toolbar: **Returning student** opens H1 already signed in (default, best for demos and screenshots); **New student** starts at A1 and walks through sign-in, onboarding and the tour.
    - O6 rotates the loader lines every 1.5 s for at least 3 s.

Every list screen needs loading (skeleton), empty and error states as described in the outline's Global patterns.

---

## 8. How to work

We are on a **same-day deadline**. Work in milestones. At the end of each one: run `npm run build`, take Playwright screenshots of the affected screens in iPhone, iPad and MacBook modes (light and dark), compare them against `design/screens/<ID>.png`, fix what is off, then give me a short summary (what works, what's left, conflicts found). **Only M0 waits for my OK.** After that, keep going to the next milestone unless you have a question that blocks you; collect non-blocking questions in `QUESTIONS.md` and keep working with the most reasonable choice. Use subagents for independent screens when it speeds things up.

1. **M0 Plan:** read everything, propose the folder structure, component list, data model and route list, and list your questions. No code yet.
2. **M1 Shell:** scaffold, device frames, scaling, rotation, toolbar, background with theme, Jump to screen skeleton.
3. **M2 Design system:** tokens, light/dark, fonts, tab bar, sidebar, top bar, buttons, chips with edge fade, cards, sheets, toasts.
4. **M3 Required screens:** H1, X1, E1, R1, R2, M1, M4, F1 on real data, fully interactive.
5. **M4 Discovery:** Home → Explore hand-off, H2, H3, X2, X3, X4, R3, M3.
6. **M5 Onboarding and tour:** A1–A5, O1–O6, T1, T2.
7. **M6 My Events extras:** M2 views, M5 assistant, F2.
8. **M7 Clubs:** C1–C8.
9. **M8 Shared and settings:** N1, N2, P1, P2, S1–S6, Arabic RTL.
10. **M9 Tablet and web layouts:** polish both, check every screen in every mode.
11. **M10 QA and deploy:** check that all 49 Jump to screen entries open correctly in every device mode, check keyboard focus and contrast, add `scripts/capture.mjs` (§3) and run it once, run a final `npm run build` into `docs/`, and write the README: how to run, how to demo (the story of the simulated day in §6), the shareable URL format, and how to deploy with GitHub Desktop (commit, push, then Settings → Pages → Deploy from a branch → `main` / `/docs`).

**Priority if time runs short:** M1 → M2 → M3 → M4 → M10 first (a working shell, the 8 required screens and a deployed site), then M5, M6, M8, M7, M9. Never leave a Jump-to-screen entry that crashes: unfinished screens show a tidy "Coming soon" card with the screen ID.

Quality bar: it should feel like a real, polished iOS app — Apple-level spacing, smooth 60 fps animations, no layout shifts, no placeholder text left anywhere.
