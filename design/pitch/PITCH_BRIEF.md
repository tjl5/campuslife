# CampusLife pitch page: brief

A new page on the CampusLife website for a **5-minute live presentation and debate** against another team. Students vote at the end. The page replaces a slideshow: it tells the problem story, then walks through a **guided live demo** of the real app, then closes with the value statement and a call to vote.

Read this together with `CLAUDE.md`. Everything in `CLAUDE.md` still applies (design system, Liquid Glass, data, simulated clock, screen IDs). This brief only adds the pitch page, the share page, the favicon and the Leaders logo.

---

## 1. Where it lives

| Route | What |
| --- | --- |
| `#/pitch` | The presentation page (projected from a laptop) |
| `#/open` | Landing page for the QR code (opened on students' phones) |

- Add a **"Pitch"** button to the showcase toolbar that opens `#/pitch`.
- The pitch page has no showcase toolbar; `Esc` returns to the showcase.
- Built for a 16:9 projector at 1920 × 1080 and 1440 × 900. It must also work at 1280 × 720.

## 2. New files in this pack

| Path | Use |
| --- | --- |
| `assets/storyboard/panel_1.jpg` … `panel_9.jpg` | The team's hand-drawn storyboard, cut into its nine panels (rows: Setting 1–3, Sequence 4–6, Satisfaction 7–9) |
| `assets/storyboard/storyboard_full.jpg`, `storyboard_clean.jpg` | The whole sheet (photo with credit; tighter crop). Never redraw, recolour or filter the drawings |
| `assets/brand/leaders-logo.svg` | Team Leaders logo (four-shape mark) |
| `assets/brand/leaders-logo-card.jpg` | Leaders logo on a dark grid, for the CTA |
| `assets/brand/made-by-alhasan-white.png`, `-black.png` | Alhasan's personal "A³" mark, for the credit line |
| `public/favicon.svg`, `favicon.ico`, `icon-32.png`, `icon-192.png`, `icon-512.png`, `apple-touch-icon.png` | Favicon set from the CampusLife diamond |

## 3. Site-wide additions

- **Favicon:** link all favicon files in `index.html` (`favicon.svg` first, `favicon.ico` fallback, `apple-touch-icon.png`), plus a `manifest.webmanifest` with `icon-192`/`icon-512`, name "CampusLife", theme colour `#0B0B0F`.
- **Leaders logo** on the website: in the showcase toolbar (small mark + "Team Leaders" on hover), on the pitch page header, and in the CTA. Keep it small everywhere except the CTA.
- **Credit:** "Made by Alhasan" with the A³ mark, bottom corner of the pitch intro and the CTA.

## 4. Page structure and timing (5:00 total)

The page is one vertical, **scroll-driven** journey made of chapters. Each chapter is made of steps. A thin progress rail on the left shows the 8 chapters and the current one; it is not clickable during the demo (guided order).

| # | Chapter | Budget | Phone shown |
| --- | --- | --- | --- |
| 0 | The problem: Noor's story | 0:50 | No |
| 1 | Joining: sign in, onboarding, tour | 0:35 | Yes |
| 2 | Home | 0:30 | Yes |
| 3 | Explore, event details, register, ticket | 1:00 | Yes |
| 4 | My Events: tabs, views, AI assistant | 0:40 | Yes |
| 5 | Feedback: rate, review, certificate | 0:25 | Yes |
| 6 | Clubs, then settings and personalisation | 0:35 | Yes |
| 7 | Value statement and call to action | 0:25 | No |

A hidden presenter timer (press `T`) shows elapsed time and turns amber when a chapter runs over its budget.

## 5. Interaction model (most important)

**Guided, not free.** The presenter moves forward only by doing the real action in the app.

- **Forward:** a step that needs an action is **gated**. The page will not scroll past it until the presenter taps the highlighted target inside the phone (or completes the action, such as picking 3 interests). Trying to scroll past shows a gentle bounce and the hint "Tap *Register* to continue". Steps without an action (explanations) advance by scrolling, `↓`, `Space`, `PageDown` or a presentation clicker.
- **Back:** scrolling up, `↑` or `PageUp` returns to the previous step **and restores the app to that step's state** (screen, sheet, selections, registration). There is no back button on the page. Each step stores a state snapshot so going back is instant and reliable.
- **Inside the phone,** only the highlighted target is clickable during a gated step; other taps do nothing (no wandering off). The phone is the real app (same components, data and store), shown in the iPhone frame from the showcase at about 80% of the viewport height.
- **Highlight behaviour:** when a step starts, the app area it talks about gets the tour spotlight: the rest of the phone dims for about 0.8 s and a glowing ring pulses twice. The dim then fades out and only a thin glowing outline stays, so the audience looks there first but can still see the whole screen. The explanation text stays on screen for the whole step. Reuse the T1 spotlight component.
- **Pacing:** text in each step animates in (fade and rise, 250 ms, staggered lines). Leave a short pause between explainers; never two highlights at once.
- **Safety keys** (presenter only, not shown): `Shift+N` force-advances a stuck step, `R` restarts the pitch with fresh demo data.
- Respect `prefers-reduced-motion` (fades only).
- At the start of chapter 1, reset demo data and sign out, so the demo always starts the same way. Use the `CLAUDE.md` simulated clock (Sunday 29 Nov 2026, 09:41).

## 6. Layout

- **Chapters 1–6:** the phone on the left, the explanation panel on the right (about 40 / 60). For variety, chapters 3 and 6 can mirror it (phone on the right). The explanation panel holds:
  - chapter label and step number ("3 · Explore · 2 of 5"),
  - a large headline (one line, 40–48 px),
  - 1 or 2 short sentences: what the presenter is showing,
  - **course chips:** the HCI concept behind the design, using the course's exact terms (for example "Nielsen: User Control and Freedom (Action)", "Usability goal: Efficiency", "Form fill-in guidelines"),
  - one "Why" line linking the design choice to the course,
  - the gate hint when the step needs a tap ("Tap **Register**").
- **Chapters 0 and 7:** full width, no phone.
- Backgrounds: the purple light-pillar backgrounds from `design/backgrounds`, dark by default. Chapter 0 can use the light background to feel like paper, then the demo switches to dark.
- Big type for a projector: body at least 22 px at 1080p, headlines 40+ px. Never more than about 30 words on screen per step.

## 7. Chapter by chapter

Each step lists: what the phone shows · what is highlighted · the gate · the text on screen · the course link. **Script** lines are what the presenter says (about 650 words total, which fits 5 minutes).

### Chapter 0 · The problem (no phone)

Scroll-driven scenes using the storyboard panels. Panels slide in one at a time with a slight parallax, their hand-written captions kept as drawn.

1. **Title:** "Meet Noor." Panel 1 large. Subtitle: "First year. Busy campus. No idea where she fits in."
2. **Panel 2:** "She loves robotics. But where do people like her meet?"
3. **Panel 3:** "She only hears about CampusLife because a friend happened to mention it."
4. **The problems** (panels shrink to a strip at the top; four problem cards appear one by one, each with an icon and one line). Do not mention solutions here.
   - **Scattered:** events are spread across WhatsApp groups, Instagram pages, emails and posters.
   - **Alone:** there is no easy way to find people and clubs that share your interests.
   - **Uncertain:** is there still a seat? Did the time change? Does it clash with something else?
   - **Forgotten:** after an event, feedback goes nowhere and certificates and volunteer hours are hard to track.
5. **Transition:** "We designed every screen around these four problems. Let's sign Noor up." → the phone slides in from the left.

Script: "This is Noor. Like most of us, she's on a busy campus, and she's lonely. She loves robotics, but has no idea where people like her meet. She only finds out about anything when a friend happens to tell her. When we looked closer, we found four problems: events are scattered across a dozen channels, there's no easy way to find your people, you never know if there's a seat or whether the time changed, and after the event nothing you say goes anywhere. We designed CampusLife around exactly these four."

### Chapter 1 · Joining (A2 → O2 → O4 → O6 → T1 → T2)

1. **A2 Sign in.** Highlight "Continue with Microsoft 365". Gate: tap it (short simulated sign-in). Text: "One tap with your university account." Chips: *Use familiar metaphors and language*, *Form fill-in: ask for less*. Why: no new password, no typing.
2. **O2 About you** (skip O1 and O3 automatically). Highlight the locked "From your university profile" card (Alhasan Ali · Computer Science · Year 3). Gate: tap Continue. Chips: *Prevent errors*, *Form fill-in: prefilled data*. Why: data the university already has is never typed again.
3. **O4 Interests.** Highlight the chips. Gate: 3 chips selected (Career, Tech, Clubs & Social); the button counts down "Pick 2 more". Chips: *Show status*, *Prevent errors*. Why: the disabled button explains itself.
4. **O6 Loader** (auto, 3 s). Highlight the woven logo and the rotating lines. Chips: *Expressive interface*.
5. **T1 Guided tour** (show step 2 only, the tab bar). Gate: tap Next, then the deck skips to T2. Chips: *Provide help*.
6. **T2 Tour complete.** Confetti. Gate: tap "Start exploring". Chips: *UX goal: Fun*.

Script: "One tap with the university account, and the app already knows who you are, so there's nothing to type. You pick three interests, and the button counts down so you always know what's left. While it prepares your feed, the loader talks to you, and a short tour shows you around and ends with a little celebration, because joining should feel fun, not like paperwork."

### Chapter 2 · Home (H1)

1. Highlight the greeting and date. Text: "Hello, Alhasan." Chips: *Communication with a customer*.
2. Highlight the My events carousel ("Today" Build-a-Bot ticket; the next card peeks). Chips: *Recognition over recall*, *Visual design: affordance*.
3. Highlight "Suggested for you". Text: "Picked from the interests you just chose." Chips: *Persuasive: personalisation*.
4. Highlight the Liquid Glass tab bar and the woven active icon. Gate: tap the **Explore** tab. Chips: *Consistency*, *Visual design: 60-30-10*.

Script: "Home greets you by name. Your next event is right at the top, with the next card peeking so you know you can swipe. Below are suggestions based on the interests you just picked. And the tab bar is the same on every screen: grey icons when inactive, our woven logo when active."

### Chapter 3 · Explore → E1 → R1 → R2 (mirror the layout: phone on the right)

1. **X1.** Highlight topic and quick chips. Gate: tap the "Business" topic chip, then "Open seats". The result count updates live. Chips: *Usability goal: Efficiency*, *Flexibility and efficiency*. Text: "Hundreds of events, narrowed in three taps."
2. **X1.** Highlight the Startup Weekend card. Gate: tap it.
3. **E1.** Highlight the seats bar, "Few seats" and the deadline. Chips: *Persuasive interface (honest scarcity)*, *Show status*.
4. **E1.** Highlight the rating and "9 students from your college are going". Chips: *Social proof*. Gate: tap the sticky **Register** bar. Chip: *Visibility: the main action never scrolls away*.
5. **R1.** Highlight the locked university data, then the phone field: the demo pre-types a wrong number "3912 45" to show the inline error, and the presenter taps the field to auto-fix it to "3912 4567". Then tap "Code". Gate: tap **Confirm registration** (enabled only when valid). Chips: *Form fill-in guidelines*, *Prevent errors*.
6. **R2.** Highlight the check, "You're in, Alhasan!", the QR and the reminders. Chips: *Communication with a customer*, *Show status*. Gate: tap **View in My Events**.
7. **Optional, if time:** a small "Show cancel (optional)" chip in the panel. If tapped: M3 → M4 with "Keep my spot" and Undo highlighted (*User Control and Freedom*), then back to the main path. If not tapped, the flow skips it.

Script: "Explore is the whole campus board. Two taps on chips and we're down to open business events, no typing. Startup Weekend: the seats bar shows honestly that only four are left, and nine students from my college are going. Register stays at the bottom the whole time. The form already knows my name and ID; if I mistype my number it tells me right away, and Confirm only lights up when everything is valid. And I'm in: a QR ticket, reminders already on."

### Chapter 4 · My Events (M1 → M2 → M5)

1. **M1.** Highlight the tabs with counts (Upcoming, Past, Saved, Waitlist) and the new Startup Weekend row. Chips: *Show status*.
2. **M1 → M2.** Gate: tap the view switcher, then **Calendar**. Highlight Saturday 5 December with two dots. Text: "Two events, same morning." Chips: *Flexibility and efficiency*, *Prevent errors*.
3. **M5 AI assistant.** Gate: tap **Ask AI**, then send the pre-filled question "Do any of my events clash?". Typing indicator, then the answer with the event card and "Cancel this one". Chips: *AI only uses your own events*, *Efficiency*.

Script: "Everything I'm part of lives in My Events, with clear tabs. Switch to the calendar and you can see I've double-booked Saturday morning. I don't have to work that out myself: I ask the assistant, and it finds the clash and offers to fix it."

### Chapter 5 · Feedback (F1 → F2)

1. **M1 Past tab → F1.** Gate: tap "Rate" on China in the Eyes of Youth. Highlight the event card (what you rate).
2. **F1.** Gate: tap 4 stars, tap "Great speaker"; the review text is pre-filled. Gate: tap **Submit review**. Chips: *Recognition over recall*, *Efficiency*.
3. **F2.** Highlight the certificate. Gate: tap **Download**: a real certificate downloads (a one-page PDF generated in the browser: CampusLife logo, "Certificate of Attendance", Alhasan Ali, the event, date and organizer). Chips: *Rewarding*, *Closure*.

Script: "After an event, rating takes thirty seconds: stars, a quick chip, submit. And the certificate is right there. That's the proof students usually chase by email."

### Chapter 6 · Clubs, then settings (C1 → C2 → C3 → S1/S2/S3)

1. **C1.** Gate: tap the Clubs tab. Highlight My clubs and Rankings. Text: "Events are a start. Clubs are where Noor finds her people." Tag: EXTRA.
2. **C2 → C3.** Gate: tap UoB Robotics Club, then the Chat tab. Highlight the channel. Chips: *UX goal: Engaging*, *Belonging*.
3. **S1 → S2.** Gate: tap Settings, then Appearance, then **Dark**: the whole phone switches to dark live. Chips: *Accessibility*, *User control*.
4. **S3.** Highlight Arabic (right-to-left preview flashes for 1.5 s and returns) and Privacy. Then the profile status "Studying for finals". Text: "Your language, your look, your privacy." Gate: tap **Finish demo** (a button in the panel).

Script: "We went beyond events. Clubs give students a home: join, chat and find your people, which is exactly what Noor was missing. And it's yours: dark mode, Arabic with a right-to-left layout, privacy controls and a status that shows how you're doing. It's a complete campus app."

### Chapter 7 · Value statement and CTA (no phone)

1. **Value:** the four problem cards from chapter 0 return and flip, one by one, to their answer:
   - **Scattered → One board.** Every event in one place, filtered in three taps.
   - **Alone → Your people.** Interests, suggestions and clubs with chat.
   - **Uncertain → Always in the know.** Live seats, change alerts and clash detection.
   - **Forgotten → Every event counts.** Ratings that matter, certificates in one tap.
2. **CTA** (full-screen, dark): the woven CampusLife diamond **draws itself strand by strand** (SVG stroke animation, about 1.5 s, smooth easing), settles with a soft glow and a slow breathing pulse, and brand-coloured confetti falls once. Then the line appears:
   - Headline pun: **"Your vote? Consider it registered."**
   - Under it: "Vote for **Team Leaders** and try CampusLife yourself."
   - The QR code (to `https://tjl5.github.io/campuslife/#/open`), large and high contrast, with "Scan to try it" under it.
   - The Leaders logo, the URL, and "Made by Alhasan" with the A³ mark.
   Other pun options the team may switch to: "Don't miss this event: vote Leaders." · "You've got the RSVP-ower. Use it on Leaders."

Script: "So: four problems, four answers. One board instead of scattered posts, a way to find your people, always knowing where you stand, and every event counting after it ends. If that's the campus you want, scan the code, try it yourself, and vote Leaders. Your vote? Consider it registered."

## 8. `#/open`: the QR landing page

Opened on a student's phone after scanning.

- Logo, one line ("CampusLife works best on a bigger screen"), and three large options:
  1. **Send to my laptop:** the Web Share API (`navigator.share`) with the site URL; if unavailable, show Copy link and Email it to me (`mailto:` with the link).
  2. **Copy link.**
  3. **Continue on this phone:** opens the app full screen as a returning student.
- On a laptop (wide screen), skip the page and go straight to the showcase.
- Small Leaders logo and "Vote Team Leaders" at the bottom.

## 9. Done means

- The whole pitch runs start to finish with only scrolls, arrow keys and taps inside the phone, in under 5 minutes at a normal pace.
- Every gated step blocks scrolling forward until its action is done; scrolling up always restores the previous state exactly.
- No text overflows at 1280 × 720, 1440 × 900 and 1920 × 1080; body text is at least 22 px at 1080p.
- The certificate downloads, the QR scans to `#/open`, and the favicon shows in the browser tab.
- `npm run build` updates `docs/` for GitHub Pages.
