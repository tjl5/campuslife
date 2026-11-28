# CampusLife App Outline: Pages, Flows and Interactions

Nov 26, 2026 · @mahdi

CampusLife has 49 screens in 9 areas. Eight are required for the 28 Nov submission; the rest complete the app for the interactive prototype. Every screen has the same ID here and on the companion wireframe board (CampusLife\_Wireframes.svg).

## At a glance

Build the eight **Required** screens first: together they cover Home plus five pages and all four scenarios in the brief (A Discover, B Register, C Manage, D Reflect). Owners follow the team roles (M1 to M5).

| ID | Screen | Area | Priority | Owner | Scenario |
| --- | --- | --- | --- | --- | --- |
| H1 | Home | Home | **Required** | M1 | A |
| X1 | Explore | Explore | **Required** | M3 | A |
| E1 | Event details | Events | **Required** | M3 | A, B |
| R1 | Registration form | Events | **Required** | M4 | B |
| R2 | Registration confirmed + ticket | Events | **Required** | M4 | B |
| M1 | My Events (list view) | My Events | **Required** | M2 | C |
| M4 | Cancel registration | My Events | **Required** | M2 | C |
| F1 | Rate and review event | Feedback | **Required** | M5 | D |
| A1 | Splash | Start | Extra |  |  |
| A2 | Sign in | Start | Extra |  |  |
| A3 | Forgot password | Start | Extra |  |  |
| A4 | Create account | Start | Extra |  |  |
| A5 | Verify email | Start | Extra |  |  |
| O1 | Add a profile photo | Onboarding | Extra |  |  |
| O2 | About you (bio) | Onboarding | Extra |  |  |
| O3 | Set your status | Onboarding | Extra |  |  |
| O4 | Your interests | Onboarding | Extra |  |  |
| O5 | What are you looking for? | Onboarding | Extra |  |  |
| O6 | Whipping up your suggestions | Onboarding | Extra |  |  |
| H2 | Home, no events yet | Home | Extra | M1 | A |
| H3 | End of feed | Home | Extra | M1 |  |
| T1 | Guided tour (10 steps) | Home | Extra |  |  |
| T2 | Tour complete | Home | Extra |  |  |
| X2 | Search | Explore | Extra | M3 | A |
| X3 | Advanced filters | Explore | Extra (recommended) | M3 | A |
| X4 | No results | Explore | Extra | M3 | A |
| R3 | Joined the waitlist | Events | Extra | M4 | B |
| M2 | My Events views (cards, gallery, compact, calendar) | My Events | Extra | M2 | C |
| M3 | My ticket | My Events | Extra (recommended) | M2 | C |
| M5 | AI event assistant | My Events | Extra | M2 | C |
| F2 | Thanks for your feedback | Feedback | Extra | M5 | D |
| C1 | Clubs (My clubs, Discover, Rankings) | Clubs | Extra |  |  |
| C2 | Club page | Clubs | Extra |  |  |
| C3 | Discussion channel | Clubs | Extra |  |  |
| C4 | Member profile | Clubs | Extra |  |  |
| C5 | Write a club review | Clubs | Extra |  |  |
| C6 | Create a club (application) | Clubs | Extra |  |  |
| C7 | Application status | Clubs | Extra |  |  |
| C8 | Leave club | Clubs | Extra |  |  |
| N1 | Notifications | Shared | Extra (recommended) |  | C, D |
| N2 | What's new (after an update) | Shared | Extra |  |  |
| P1 | My profile | Shared | Extra |  |  |
| P2 | Edit profile | Shared | Extra |  |  |
| S1 | Settings | Settings | Extra |  |  |
| S2 | Appearance | Settings | Extra |  |  |
| S3 | Language | Settings | Extra |  |  |
| S4 | Privacy | Settings | Extra |  |  |
| S5 | Notification preferences | Settings | Extra |  |  |
| S6 | Log out | Settings | Extra |  |  |

"Recommended" extras (X3, M3, N1) make the required scenarios much stronger in the demo, so build them if time allows.

## Global patterns

These rules apply to every screen, so each member only designs what is unique to their page.

**Frame and grid**

- iPhone frame 390 × 844, 16 px side margins, 8 px spacing steps, shared design-system components only.
- Light and dark mode both use the same layouts; only colors change.

**Top bar (all main tabs)**

- Left: large page title (28 pt). It shrinks to a small centered title (17 pt) once the user scrolls.
- Right: notifications bell (with a red count badge) and the user's profile photo (32 px circle).
- Bell opens N1 Notifications. Profile photo opens P1 My profile.
- On Home the title is the greeting ("Hello, Alhasan 👋") with today's date underneath.

**Bottom bar (all main tabs)**

- Five icon-only tabs: Home (house), Explore (compass), My Events (calendar), Clubs (people), Settings (gear).
- Selected tab uses the woven lattice icon; the others are grey (#8E8E93).
- Tapping the selected tab again scrolls that page to the top.
- Because the tabs have no text labels, long-pressing a tab shows its name, and the guided tour (T1) teaches them. Each icon also has an accessibility label for screen readers.

**States every list must have**

- Loading: grey skeleton cards that shimmer, never a blank screen.
- Empty: a friendly line plus one action, for example "No events yet → Explore events".
- Error: "Couldn't load events" with a Retry button.
- Offline: a slim banner "You're offline. Showing saved info."

**Feedback and safety**

- Destructive actions (cancel registration, leave club, log out) always ask for confirmation in a bottom sheet or dialog.
- After a destructive action, a toast offers **Undo** for 5 seconds.
- Successful actions show a short toast ("Added to your calendar").

**Motion**

- Page pushes and sheets: 250 ms, ease-out. Celebrations (T2, R2) can be longer.
- "Reduce motion" in Settings swaps animations for simple fades.

**Writing style**

- Buttons are verbs: "Register", "Join club", "Save".
- Short, friendly sentences. Fun copy is limited to loaders, celebrations and empty states.

**Accessibility**

- Tap targets at least 44 × 44 pt; text contrast at least 4.5:1; supports larger text sizes.

## Main user flows

Each flow lists the screens in order. The wireframe board draws the same flows with arrows.

**1. First launch and sign-up**

1. A1 Splash → A2 Sign in → "Create an account".
2. A4 Create account: "Continue with Microsoft 365" (skips to step 4) or university email + password.
3. A5 Verify email with a 6-digit code.
4. O1 Photo → O2 Bio → O3 Status (each can be skipped) → O4 Interests → O5 Goals.
5. O6 "Whipping up your suggestions" loader → H1 Home with T1 Guided tour on top → T2 Tour complete.

**2. Returning user**

1. A1 Splash. If still signed in, go straight to H1 Home (no tour). If not, A2 Sign in → H1.

**3. Forgot password**

1. A2 → "Forgot password?" → A3: enter university email → enter code → set new password → back to A2 with a success toast.

**4. Discover and register (Scenarios A and B)**

1. H1 suggested event, or X1 Explore with chips and filters (X3).
2. E1 Event details → sticky "Register" → R1 Registration form → R2 Confirmed + ticket.
3. If the event is full: E1 shows "Join waitlist" → R3 Joined the waitlist.

**5. Manage and cancel (Scenario C)**

1. N1 reminder or H1 My events card → M3 My ticket (or M1 My Events list).
2. "Cancel registration" → M4 confirmation sheet → toast with Undo → event leaves the Upcoming tab.
3. If an event changes time or venue, N1 shows "Event updated" and M1 tags the event "Changed".

**6. Attend, get a certificate, rate (Scenario D)**

1. At the door, the organizer scans the QR code on M3 (check-in).
2. After the event, N1 shows "Your certificate is ready" (Download) and "How was it?".
3. F1 Rate and review → F2 Thanks. F1 is also reachable from the Past tab in M1.

**7. Join and use a club**

1. C1 Discover → C2 Club page → "Join" (open club) or "Request to join" (approval club).
2. Inside C2: News, Events, Chat (C3), Members (C4 profiles), Reviews (C5).
3. Leaving: C2 → "Joined ▾" → "Leave club" → C8 confirmation.

**8. Create a club**

1. C1 → "New club" → C6 application (5 steps) → submit.
2. C7 Application status: Submitted → Under review → Coordinator assigned → Approved (or Changes requested). Each change sends a notification.

**9. Personalize the app**

1. S1 Settings → S2 Appearance (light/dark), S3 Language, S4 Privacy, S5 Notifications.
2. Profile photo → P1 My profile → P2 Edit profile (also reachable from S1).

## Start and account (A1 to A5)

No top or bottom bar on these screens. Name, student ID, major and year come from the university database, so sign-up only asks for what the database cannot know.

### A1 Splash

- **Purpose:** brand moment while the app loads.
- **Layout:** centered lattice symbol; the four strands draw themselves in one after another (red, purple, cyan, green), then the "CampusLife" wordmark fades in under it.
- **Behavior:** about 1.5 s. Signed-in users go to H1; everyone else goes to A2.

### A2 Sign in

- **Layout, top to bottom:** logo and "Welcome to CampusLife"; primary button **Continue with Microsoft 365**; divider "or"; University email field; Password field with a show/hide eye; **Forgot password?** link (right-aligned); **Sign in** button; at the bottom "New here? **Create an account**".
- **Validation:** email must end in the university domain; wrong password shows "Email or password is incorrect" under the fields (never says which one, for security).
- **States:** Sign in button is disabled until both fields have text; spinner inside the button while signing in.

### A3 Forgot password

One screen with three steps that slide in turn:

1. "Reset your password": university email → **Send code**.
2. "Check your email": 6 code boxes, **Resend code** (enabled after 30 s).
3. "Set a new password": new password + confirm, with live rules (8+ characters, a number, a letter) that tick green as they are met → **Save password**.

Finishing returns to A2 with the toast "Password updated. Sign in with your new password."

### A4 Create account

- **Layout:** "Create your account"; **Continue with Microsoft 365** (recommended badge); divider; University email; Password with the same live rules as A3; checkbox "I agree to the Terms and Privacy Policy"; **Create account**; "Already have an account? Sign in".
- **Behavior:** Microsoft 365 skips A5 (the email is already verified) and goes to O1.

### A5 Verify email

- "Enter the code we sent to name@university.edu"; six boxes that auto-advance; pasting a code fills all six; **Resend code** after 30 s; "Wrong email? Change it".
- A correct code moves straight to O1 with no extra button press.

## Onboarding (O1 to O6)

Five quick steps and a loader, under a minute in total. Every step shares one layout: a progress bar of 5 segments at the top, a back arrow, **Skip** at the top right (O1 to O3 only), the content, and a full-width **Continue** button at the bottom.

### O1 Add a profile photo

- Big empty circle with a camera icon and "Add a photo so club members recognize you".
- Buttons: **Take photo**, **Choose from library**. After choosing, a circular crop with pinch-to-zoom.
- Skip leaves a colored circle with the student's initials (from the university database).

### O2 About you

- Shows name, major and year as read-only text from the university ("From your university profile").
- One field: "Write a short bio" (max 150 characters, live counter, placeholder "Computer science student who loves robotics and coffee").

### O3 Set your status

- Preview row at the top showing exactly how the status will look: presence dot + emoji + text.
- Emoji button (left) opens an emoji picker; text field "What's up?" (max 60 characters); quick suggestions as chips: "📚 Studying", "🎯 Looking for events", "☕ Free to chat".
- Presence as a 4-option segmented control: **Online** (green), **Away** (yellow), **Do not disturb** (red, mutes notifications), **Invisible** (grey, appears offline).
- Optional "Clear status after": Never, 1 hour, Today, This week.

### O4 Your interests

- "What are you into? Pick at least 3."
- The topic categories from Explore as large chips with an emoji each (Academic 📖, Career 💼, Tech 💻, Business 📈, Arts 🎨, Sports ⚽, Wellbeing 🧘, Volunteering 🤝, Clubs & Social 🎉, Student Services 🎓).
- Selected chips fill with the accent color. Continue stays disabled until 3 are picked, and the button text counts down: "Pick 2 more".

### O5 What are you looking for?

- "What do you want from events?" Pick any: Learn new skills, Meet people, Boost my career, Earn volunteer hours, Have fun, Get certificates.
- "When are you usually free?" Morning, Afternoon, Evening (multi-select).
- Continue becomes **Finish**.

### O6 Whipping up your suggestions

- Animated lattice symbol weaving in the center, an indeterminate progress line, and one line of text that changes every 1.5 s with a soft fade:
  1. "Whipping up your suggestions…"
  2. "Sorting events by vibe…"
  3. "Checking which clubs need you…"
  4. "Asking the library nicely…"
  5. "Matching events to your free time…"
  6. "Warming up the confetti…"
- Lasts at least 3 s even if loading is faster (so it doesn't flash), then H1 Home opens with T1 Guided tour.

## Home and guided tour (H1 to H3, T1, T2)

### H1 Home (Required)

**Layout, top to bottom**

1. **Top bar:** "Hello, Alhasan 👋" (large title) with "Sunday, 29 November" under it; bell and profile photo on the right.
2. **My events** section header with "See all" (opens M1).
3. **My events carousel:** horizontal cards that snap one at a time. Each card is 85% of the screen width so the next card peeks in, which hints that it scrolls. Card: event image, countdown chip ("Tomorrow", "In 3 days", "Starts in 45 min" in orange when under an hour), title, time, venue. Small dots under the carousel show the position. Tap → M3 My ticket.
4. **Suggested for you** section header with a small "Based on your interests" note.
5. **Suggested feed:** full-width slim cards (about 96 px tall) so 5 or 6 fit on screen. Card: square image on the left; title; date · time; venue; topic tag; seats status ("7 seats left", "Full"); save icon on the right. Tap → E1.

**Feed to Explore hand-off (your Instagram-style idea)**

- While the greeting or the My events section is still visible, the user is on Home.
- Once both have scrolled completely out of view, the page becomes Explore with the "For you" chip on: a compact Explore header (search bar, filter button and topic chips) slides down from the top in 250 ms, and the bottom bar's selected icon moves from Home to Explore.
- The feed keeps loading 10 more events at a time with skeleton cards at the bottom, until the list ends at H3.
- Scrolling back up past the boundary reverses it: the Explore header slides away and Home is selected again.
- Tapping the Home tab while in this state scrolls to the top and restores Home.

**Refresh:** pull down to refresh suggestions and My events.

### H2 Home, no events yet

- The carousel is replaced by one large dashed-outline card with a big **+** in the lattice colors: "No events yet. Find your first one!" Tap → X1 Explore.
- The suggested feed below works as normal.

### H3 End of feed

The last card in the feed: a small woven illustration and "You're all caught up 🎉", with two buttons, **Browse all events** (X1 with the All chip on) and **Update your interests** (P2). This is also where the Explore feed ends.

### T1 Guided tour

Runs once, on the first Home visit after O6. The screen dims, and a rounded highlight box glides smoothly (300 ms) from one element to the next. A tooltip card next to the box shows the step text, a step counter ("3 of 10"), **Next**, and **Skip tour**. Steps marked "tap" wait for the user to tap the highlighted element instead of pressing Next.

1. Greeting and My events: "Your upcoming events live here. Swipe to see them all."
2. Bottom bar: "Home, Explore, My Events, Clubs and Settings. Long-press any tab to see its name."
3. Bell and profile photo: "Notifications and certificates here, your profile next to it."
4. Suggested feed: "Picked for you from your interests. Keep scrolling for more."
5. **Tap** the Explore tab: "Let's find something. Tap Explore."
6. Filter button: "Filter by type, place, time and more."
7. Quick chips: "One-tap filters: date, open seats, and events that fit your schedule."
8. **Tap** the first suggested event: "This one looks good for you. Tap it."
9. The page auto-scrolls slowly while the box follows: date and venue ("When and where"), seats bar ("How many spots are left"), About and Agenda ("What happens there"), Organizer ("Who runs it; tap for their club page").
10. Sticky Register bar: "When you're ready, register here. It's always at the bottom."

After step 10 → T2. "Replay tutorial" lives in Settings.

### T2 Tour complete

- Full-screen celebration: confetti in the four lattice colors and the logo symbol bouncing in.
- Big title "Tutorial complete!" plus one random fun line, Discord-style:
  - "You're officially event-ually awesome."
  - "Achievement unlocked: Professional Event-goer."
  - "You've got the RSVP-ower."
  - "Club-tastic! Go find your people."
  - "Volunteering to be amazed was the right call."
  - "Seats are limited. Your potential isn't."
- Button: **Start exploring** → returns to E1 so the user can register for real.

## Explore (X1 to X4)

### X1 Explore (Required)

**Layout, top to bottom**

1. Top bar: "Explore", bell, profile photo.
2. Search bar ("Search events, clubs, places") with the filter button on its right. The filter button shows a count badge when advanced filters are on.
3. Topic chips, one at a time, scrolling sideways: For you (default) · All · Academic & Research · Career & Internships · Tech & Innovation · Business & Entrepreneurship · Arts & Culture · Sports & Fitness · Health & Wellbeing · Volunteering & Community · Clubs & Social · Student Services.
4. Quick chips: **Any date ▾** (Today, Tomorrow, This week, This weekend, Next 30 days, Custom range) · **Open seats** (toggle) · **Fits my schedule** (toggle; hides events that clash with ones you're registered for).
5. Active-filter chips with ✕, only when advanced filters are on, plus **Clear all**.
6. Results header: "24 events" on the left, **Sort: Soonest ▾** on the right (Soonest, Popular, Newest, Closing soon).
7. Results: the same slim event cards as Home, grouped by day ("Today", "Tomorrow", "Mon 30 Nov").

**Card tags:** "Closing soon" (orange) when registration ends within 48 hours; "Few seats" (orange) under 10 seats; "Full" (grey); "Registered ✓" (green) if already registered.

### X2 Search

- Tapping the search bar expands it to full screen with a Cancel button.
- Before typing: Recent searches (with ✕ to remove) and Trending ("Career fair", "Hackathon", "Football").
- While typing: live suggestions grouped as Events, Clubs and Places, with the typed letters in bold.
- Results use the X1 layout, so chips and filters still work on top of a search.

### X3 Advanced filters (bottom sheet)

- Header: "Filters", **Reset** on the left, ✕ on the right.
- Sections, each collapsible:
  - Event type (multi-select chips): Workshop, Seminar/Talk, Guest lecture, Conference, Exhibition, Competition/Hackathon, Career fair, Info session, Performance/Show, Tournament/Match, Trip/Field visit, Volunteering, Training/Certification.
  - Time of day: Morning, Afternoon, Evening.
  - Location: campus buildings list with checkboxes, plus Off campus.
  - Format: Any, In person, Online, Hybrid.
  - Cost: Any, Free, Paid.
  - Organizer: searchable list of clubs and departments, plus a toggle "Only clubs I'm in".
  - Audience: All students, My college/major, First-year, Postgraduate, Open to public.
  - Registration: Any, Registration required, Walk-in.
  - Perks: Certificate, Volunteer hours, Food provided.
  - Language: Any, English, Arabic.
  - Duration: Under 1 hr, 1 to 3 hrs, Half day, Full or multi-day.
- Sticky footer button with a live count: **Show 12 events**. If a choice would give 0 results, the count shows "No events" before the user applies it.

### X4 No results

- Friendly illustration and "No events match these filters."
- Smart suggestions as buttons that remove one filter each, with the count they'd give: "Turn off Open seats (5 events)", "Any date (9 events)".
- **Clear all filters** link.

## Event details, registration and waitlist (E1, R1 to R3)

### E1 Event details (Required)

Pushed on top of Explore or Home; the bottom bar hides here so the Register bar can take its place.

**Layout, top to bottom**

1. Hero image (about 240 px) with floating round buttons: back (left), share and save (right).
2. Title; topic and type tags ("Career & Internships" · "Workshop").
3. Key info rows, each with an icon and a tap action:
   - 📅 Tue 8 Dec 2026, 1:00 to 2:30 PM → Add to calendar.
   - 📍 Building A, Room 204 → Get directions.
   - 👥 Career Center → organizer's club page (C2).
4. Seats bar: progress bar and "7 of 40 seats left", status tag (Open / Few seats / Full), and "Registration closes Mon 7 Dec, 11:59 PM".
5. **About** (3 lines, then "Read more").
6. **Agenda** as a small timeline (1:00 Intro · 1:20 CV sections · 2:10 Q&A).
7. **Speaker**: photo, name, role.
8. **Good to know** chips: Free · English · Certificate · Food provided · All students.
9. Small map preview of the venue.
10. Ratings from past runs of this event, if any ("4.6 ★ from 32 reviews").
11. **You might also like**: horizontal row of similar events.

**Sticky Register bar (always visible at the bottom, like booking apps)**

- Left: price ("Free") and "7 seats left". Right: the main button.
- Button states:
  - Open: **Register** (accent).
  - Full: **Join waitlist** (outline).
  - Registered: **Registered ✓ · View ticket** (green, opens M3).
  - Closed or past: **Registration closed** (disabled grey); a past event the user attended shows **Rate this event** (opens F1).

### R1 Registration form (Required)

A bottom sheet that covers about 90% of the screen, so the event stays in context behind it.

- Summary card at the top: thumbnail, title, date, venue.
- **From your university profile** (read-only, with a lock icon): name, student ID, major, university email. This saves typing and prevents errors.
- Editable fields:
  - Phone number (optional), for urgent changes.
  - Dietary needs (only if the event provides food): None, Vegetarian, Vegan, Allergies (with a text field).
  - Accessibility needs (optional text).
  - The organizer's question, if set ("What do you want to get out of this workshop?").
- Checkbox: "Share my details with the organizer" (required).
- **Confirm registration** button, disabled until the required items are done.
- Inline validation under each field ("Enter an 8-digit Bahrain number"), never only a message at the top.

### R2 Registration confirmed + ticket (Required)

- Animated check mark in the lattice colors and "You're in! 🎉".
- Ticket card: event image, title, date, time, venue, and a QR code with "Show this at the door".
- Actions:
  - **Add to calendar** (Apple, Google or Outlook).
  - **Remind me**: toggles for 1 day before and 1 hour before (both on by default).
  - **View in My Events**.
- **Done** returns to E1, whose bar now reads "Registered ✓".

### R3 Joined the waitlist

- "You're #3 on the waitlist."
- Explains what happens next: "If a spot opens, we'll notify you and hold it for 2 hours."
- **Leave waitlist** (text button) and **Done**.
- The event appears in My Events under the Waitlist tab.

## My Events and AI assistant (M1 to M5)

### M1 My Events, list view (Required)

**Layout, top to bottom**

1. Top bar: "My Events", bell, profile photo.
2. Row under the title: **Ask AI ✨** pill button on the left (opens M5) and the view switcher icon on the right.
3. Tabs: **Upcoming** · **Past** · **Saved** · **Waitlist**, each with a count.
4. List grouped by date ("This week", "Next week", "December").
5. Row: thumbnail, title, date · time, venue, and a status tag: "Registered", "Changed" (orange, time or venue updated), "Waitlist #3", "Starts in 45 min".

**Interactions**

- Tap a row → M3 My ticket.
- Swipe left on an Upcoming row → red **Cancel** action → M4.
- Past tab rows show **Rate** (if attended and not yet rated) and **Certificate** (if issued).
- Saved tab rows show **Register** directly.
- Empty Upcoming tab: "Nothing coming up. Explore events" button.

### M2 My Events views

The view switcher opens a small menu; the chosen view is remembered.

- **List** (default, M1): compact rows, best for scanning.
- **Cards**: large cards with the image on top and all key info inside; one per row.
- **Gallery**: 2-column grid of images with the title over a dark gradient; best for browsing visually.
- **Compact**: small square icons with the title and date under them, 3 per row.
- **Calendar**: a month grid with colored dots on days that have events (dot color = topic). Tapping a day lists that day's events under the grid. A Month / Week toggle; Week shows time blocks, which makes clashes easy to spot.

For the prototype, fully design List, Cards and Calendar; Gallery and Compact can appear only as options in the switcher.

### M3 My ticket

- QR code at the top (screen brightness goes up automatically) with "Show this at the door".
- Event title, date, time, venue, and the countdown ("In 2 days").
- If the event changed: an orange banner "Time changed: now 2:00 PM (was 1:00 PM)".
- Actions: Add to calendar · Get directions · Share · Reminder settings.
- At the very bottom, red text button **Cancel registration** → M4.

### M4 Cancel registration (Required)

- Bottom sheet: "Cancel your spot at Build Your First CV?"
- Explains the consequence: "Your seat will go to the next person on the waitlist."
- Optional reason chips: Schedule clash · Not interested anymore · Registered by mistake · Other.
- Buttons: **Cancel registration** (red, filled) and **Keep my spot** (default, outline).
- If the event starts within 2 hours, an extra warning: "This event starts soon. Organizers count on attendees."
- After confirming: toast "Registration cancelled · **Undo**" for 5 seconds; the event leaves Upcoming.

### M5 AI event assistant

- Chat screen titled "Event assistant" with a small "AI" label.
- Suggested prompt chips above the keyboard:
  - "Do any of my events clash?"
  - "Summarize my week"
  - "What should I bring tomorrow?"
  - "Suggest an event for Thursday evening"
- Answers can contain event cards with buttons (Register, Add to calendar, Directions).
- Scope: only the student's own events and public event information.
- Footer line: "AI can make mistakes. Check event details before you go."

## Feedback and rating (F1, F2)

**Entry points:** the "How was it?" notification (sent 1 hour after an event the student checked in to), the **Rate** button on the Past tab in M1, or **Rate this event** on a past E1.

### F1 Rate and review event (Required)

1. Event summary: thumbnail, title, "You attended on Tue 8 Dec".
2. **Overall rating**: five large stars (required). The label under them changes with the choice: Poor, Fair, Good, Great, Amazing.
3. **Rate the details** (optional): Content · Organization · Venue, each with five small stars.
4. **What stood out?** quick chips that change with the overall rating. High ratings: Great speaker, Learned a lot, Well organized, Met new people. Low ratings: Too long, Hard to follow, Started late, Too crowded.
5. **Tell us more** (optional, 500 characters).
6. Toggle: **Post anonymously** (the organizer sees the rating but not the name).
7. **Submit review**, enabled once there is an overall rating.

**AI review check (error prevention):** before submitting, the comment is checked. If it breaks the rules, a warning card appears above the button and Submit stays disabled until the text is edited:

> ⚠️ This review can't be posted because it includes personal insults. Try focusing on the event itself.

The same check is used for club reviews (C5).

### F2 Thanks for your feedback

- "Thanks, Alhasan! Your feedback helps organizers improve."
- If a certificate is ready: **Download certificate** (PDF).
- If the event counted toward volunteer hours: "+2 volunteer hours added to your profile".
- **You might also like**: 2 or 3 similar upcoming events.
- **Done** returns to where the student came from.

## Clubs (C1 to C8)

**Roles used everywhere in Clubs:** President, Officer, Member, and Faculty Coordinator (a staff member assigned by the university, shown with a badge). Officers post news, manage events and moderate chat; the coordinator can see everything and approves club events.

### C1 Clubs

- Top bar: "Clubs", bell, profile photo; a **+ New club** button under the title (opens C6).
- If the student has a club application in progress, a banner: "Your club application: Under review ›" (opens C7).
- Tabs:
  - **My clubs**: list of joined clubs. Row: logo, name, role badge ("Officer"), unread message count, and the next event ("Hackathon, Sat").
  - **Discover**: search bar, category chips (the same topics as Explore), and club cards with logo, name, member count, rating, and a **Join** or **Request to join** button.
  - **Rankings**: see below.
- **Rankings tab:** clubs ranked by score, with a category filter. Row: rank number, logo, name, score, and a trend arrow (up/down since last month). An **ⓘ How rankings work** link opens a sheet explaining the score: average review rating over the last 6 months (40%), events hosted (20%), attendance rate (20%), member growth (20%).

### C2 Club page

- Header: banner image, logo, name, category, "★ 4.7 (58 reviews)", member count, and the coordinator ("Coordinator: Dr. Name", with a faculty badge).
- Main button by membership state: **Join** (open clubs) · **Request to join** (approval clubs) · **Requested** (grey, can withdraw) · **Joined ▾** (menu: Notification settings, Leave club → C8).
- Tabs:
  - **News**: posts from officers (text, images, event announcements), newest first, with emoji reactions. Officers see a "+ Post" button.
  - **Events**: Upcoming and Past events hosted by the club, using the slim event cards (tap → E1).
  - **Chat**: channels such as #general, #event-ideas, #volunteering, #announcements (officers only can post there). Members can suggest a new channel. Tap → C3.
  - **Members**: grouped as Coordinator, Officers, Members, with search. Row: photo, name, status emoji and presence dot. Tap → C4.
  - **Reviews**: rating summary (bars for 5 to 1 stars), reviews list, and **Write a review** for members (→ C5).
- Non-members see News, Events and Reviews only; Chat and Members show "Join to see this".

### C3 Discussion channel

- Header: "#event-ideas" and the club name; pinned messages bar at the top.
- Messages with photo, name, role badge, time; reply in a thread; emoji reactions.
- Composer: text field, attach (image or file), send.
- Long-press a message: Reply, React, Copy, Report. Officers also get Pin and Delete.

### C4 Member profile (public)

The only way to see another student's profile is through a club both students belong to; there is no global people search.

- Photo, name, presence dot, status (emoji + text), major and year (from the university), bio.
- Shared clubs and their public clubs list; badges ("10 events attended", "20 volunteer hours").
- **Message** button opens a direct chat (same layout as C3).
- ⋯ menu: Report, Block.
- What appears is controlled by that student's Privacy settings (S4).

### C5 Write a club review

- Overall stars (required) plus Organization, Communication and Events (optional stars).
- Text (optional, 500 characters) with the same AI check and warning card as F1.
- Toggle **Post anonymously**.
- One review per member per semester; members can edit their review later.

### C6 Create a club (application)

Five steps with a progress bar; progress is saved as a draft.

1. **Basics:** club name (checked live for duplicates), category, logo, one-line description.
2. **Purpose:** mission (300 characters), planned activities this semester, expected events per month.
3. **Founding team:** at least 5 founding students, invited by student ID; pick the President and two Officers. Invitees must accept within 7 days.
4. **Faculty coordinator:** optional preferred coordinator. Note: "The university assigns the final coordinator."
5. **Review and submit:** summary of all steps, a checkbox to agree to the Student Clubs Policy, and **Submit application**.

### C7 Application status

- Vertical progress tracker:
  1. Submitted (date)
  2. Founding team confirmed (shows 4 of 5 accepted, with a reminder button)
  3. Under review by Student Affairs
  4. Coordinator assigned (shows the name)
  5. Approved 🎉 (the club page goes live)
- If changes are requested, the step turns orange with the reviewer's note and an **Edit application** button.
- Every status change also sends a notification (N1, Clubs filter).

### C8 Leave club

- Bottom sheet: "Leave Robotics Club?"
- "You'll lose access to member chats. Your past reviews stay posted."
- If the student is the President: "Hand over the President role before leaving" with a **Choose new president** button; leaving is disabled until then.
- Buttons: **Leave club** (red) and **Stay** (default).
- Toast "You left Robotics Club · Undo".

## Notifications, What's new and profile (N1, N2, P1, P2)

### N1 Notifications

A separate page pushed from the bell (not a popup).

- Header: "Notifications", back arrow, **Mark all read**, and a settings icon (→ S5).
- Filter chips: All · Events · Clubs · Certificates · Updates.
- Grouped by Today, This week, Earlier. Unread items have a dot and a tinted background.
- Swipe left to delete, swipe right to mark read or unread.

| Type | Example text | Action button |
| --- | --- | --- |
| Reminder | "Build Your First CV starts tomorrow at 1:00 PM" | View ticket |
| Event changed | "Time changed: now 2:00 PM (was 1:00 PM)" | See changes |
| Event cancelled | "Robotics Demo Day was cancelled by the organizer" | Find similar |
| Registration confirmed | "You're registered for Startup Pitch Night" | View ticket |
| Waitlist spot | "A spot opened! Claim it within 2 hours" | Claim spot |
| Certificate ready | "Your certificate for First Aid Basics is ready" | Download PDF |
| Rate prompt | "How was Startup Pitch Night?" | Rate |
| Club news | "Robotics Club posted: Hackathon teams are open" | Open post |
| Club application | "Your club application moved to Under review" | View status |
| App update | "New in CampusLife 1.2" | See what's new |

### N2 What's new (after an update)

Shown full screen only once, the first time the app opens after an update (Discord-style patch notes). Never used for anything else.

- Illustration at the top, "What's new in CampusLife 1.2" and the date.
- 3 or 4 items, each with an icon, a bold title and one line ("✨ Ask AI about your events: plan your week in seconds").
- **Got it** button; "See all release notes" link.

### P1 My profile

Reached from the profile photo in the top bar, or from Settings.

- Photo with presence dot, name, major and year, status (emoji + text), bio.
- Stats row: Events attended · Volunteer hours · Clubs.
- Interests chips.
- My clubs (the ones set as public) with role badges.
- Badges earned ("First event", "Early bird", "10 events").
- Certificates list with download buttons.
- **Edit profile** button (→ P2) and a **Preview as others see it** link (shows the C4 view).

### P2 Edit profile

- Change photo, bio (150 characters), status (the O3 controls).
- Interests (the O4 chips): changing these updates suggestions.
- Public clubs: a switch next to each club to show or hide it on the profile.
- **Save** in the top right (disabled until something changes); leaving with unsaved changes asks "Discard changes?".

## Settings (S1 to S6)

### S1 Settings

Grouped list, iOS style (rounded groups, chevrons, current value shown on the right).

1. **Profile card** at the top: photo, name, "Edit profile ›" (→ P2).
2. **Account:** University email (read-only), Change password, Connected accounts (Microsoft 365).
3. **Preferences:** Appearance (→ S2, shows "System"), Language (→ S3, shows "English"), Notifications (→ S5).
4. **Privacy and safety:** Privacy (→ S4), Blocked members.
5. **Help:** Replay tutorial (→ T1), Help center, Send feedback, Report a problem.
6. **About:** Version 1.0, Terms, Privacy policy.
7. **Log out** (red text, → S6).

### S2 Appearance

- **Theme:** large preview tiles for Light, Dark and System (follows the phone).
- **Text size:** slider with a live preview sentence.
- **Advanced:**
  - Reduce motion (fades instead of animations).
  - Default My Events view: List, Cards, Gallery, Compact or Calendar.
  - Start week on: Sunday (default in Bahrain) or Monday.
  - Show seat counts on cards (on/off).
  - Compact cards (fits more events on screen).

### S3 Language

- **App language:** English (default) and العربية (Arabic). Choosing Arabic switches the whole layout to right-to-left.
- **More languages:** translate the menus and buttons into another language (for example Hindi, Urdu, Filipino, French), marked "Machine translated".
- **Translate event descriptions:** off by default; when on, event text gets a "Show original" link.

### S4 Privacy

- **Who can see my profile:** Members of my clubs (default) or Only club officers.
- Switches: Show my status · Show my clubs · Show events I'm attending · Show my badges.
- **Allow direct messages from:** Members of my clubs (default), Nobody.
- **Download my data** and **Delete account** (the second asks for the password and explains what is deleted).

### S5 Notification preferences

Switches, each with a one-line explanation:

- Event reminders, with the timing choices (1 day before, 1 hour before).
- Event changes and cancellations (recommended to keep on).
- Waitlist spots.
- Certificates.
- New events matching my interests (Daily digest or Off).
- Club news, Club chat mentions only or all messages.
- Quiet hours (for example 11 PM to 7 AM). Do not disturb status also mutes notifications.

### S6 Log out

- Dialog: "Log out of CampusLife?" with **Log out** (red) and **Cancel**.
- Logging out returns to A2 Sign in.

## Submission map

Use these tables when assembling Part 2 and Part 4, so every mark points to a specific screen.

**Brief scenarios → screens to link in the prototype**

| Scenario | What the brief asks | Screens |
| --- | --- | --- |
| A Discover | Search, filter by category/date/location, view event details | H1, X1 (+ X3), E1 |
| B Register | Register and get confirmation | E1, R1, R2 |
| C Manage | Upcoming events, reminders, changes, cancel | M1, M4 (+ M3, N1) |
| D Reflect | Rate and give feedback | F1 (+ F2) |

**Part 4 criteria → best screenshot**

| # | Criterion | Screenshot | What to point out |
| --- | --- | --- | --- |
| 1 | Nielsen heuristic | M4 Cancel + Undo toast | User control and freedom: confirm first, undo after |
| 2 | Usability goal | X1 quick chips | Efficiency: one tap to filter by date or open seats |
| 3 | User-experience goal (not "Helpful") | T2 Tour complete | Fun and rewarding: confetti and playful copy |
| 4 | Communication with a customer | R2 Confirmation | Clear confirmation, what happens next, reminders |
| 5 | Expressive interface | O6 Loader | Personality: woven logo animation and rotating lines |
| 6 | Persuasive interface | E1 seats bar and "Closing soon" | Scarcity and urgency nudge students to register |
| 7 | Form fill-ins | R1 Registration form | Prefilled data, inline validation, only necessary fields |
| 8 | Visual components | H1 Home | Consistent cards, icons, colors and hierarchy |

Alternative for criterion 1 if needed: F1 or C5 AI review warning (error prevention).
