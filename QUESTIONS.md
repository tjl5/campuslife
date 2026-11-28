# Open questions and decisions

Non-blocking questions collected while building. Each one has the choice I made; tell me if you want it changed.

## Conflicts between the design files

1. **H1 greeting.** The outline says "Hello, Alhasan 👋"; the hi-fi has no emoji. *Followed the hi-fi.*
2. **M1 Upcoming tab.** The hi-fi lists the waitlisted Blood Donation Drive under Upcoming and shows "Upcoming 3". *Upcoming now lists registered and waitlisted events, so the count says 4 (the waitlisted event also appears in the Waitlist tab).*
3. **"Clash" tag.** The hi-fi M1 shows a red "Clash" tag that the outline doesn't mention. *Added it (registered events that overlap another registered event).*
4. **M4.** The hi-fi shows the Undo toast and the open sheet at once. *Jump to M4 shows the sheet; the toast appears after you confirm.*
5. **E1 extras.** The hi-fi adds Add / Map / View buttons on the info rows and "N students from your college are going". *Built both; the student count is mock data.*
6. **Bell badge.** The outline says "count badge", the hi-fi shows a dot. *Dot on phone and iPad, count on web.*
7. **X1 grouping.** The outline groups results by day ("Today", "Tomorrow", "Mon 30 Nov"); the hi-fi uses "Today / This week". *Followed the hi-fi: Today, Tomorrow, This week, Next week, then by month.*
8. **E1 hero.** The wireframe has a full-bleed hero; the hi-fi has a rounded card under the glass buttons. *Followed the hi-fi.*
9. **"Few seats" rule.** CLAUDE.md says ≤ 10% of seats, the outline says under 10 seats. *"Few seats" uses ≤ 10%. Events with fewer than 10 seats left but more than 10% show "N seats left" in orange (matches the hi-fi Alba card).*
10. **iPad landscape** is 1180 px wide, which is in the "web" range by width. *The iPad always uses the tablet layout (rail and two panes), as the device table says.*

## Decisions I made

- **Calendar view** shows dots for all upcoming events (as in the hi-fi M2), with your own events listed first in the day list. Week view outlines clashes in red.
- **"Download certificate"** builds a real one-page PDF in the browser. **"Download my data"** downloads a JSON file.
- **Delete account** asks for the password, explains what would be deleted, then shows "disabled in this prototype" so a demo can't wipe itself.
- **More languages** (Hindi, Urdu, Filipino, French, Malayalam) are listed as "Machine translated · Coming soon"; the app stays in English or Arabic.
- **President guard (C8).** In the sample data the student isn't President of any club, so the guard can't trigger by itself. Jump to screen → C8 shows a normal leave; the variant "Leave club: as President" shows the guard, and it also appears for any club where the student's role is President.
- **Join requests** for approval clubs are approved automatically 5 seconds after you send them. The Futsal Club request that comes with the sample data stays pending until you withdraw it and request again.
- **N2 What's new** shows once for a returning student (when the stored version isn't 1.2). Settings → Help → What's new and Jump to screen can show it any time.
- **"Reset demo data"** signs out (as CLAUDE.md §7.14 says) and goes to A2. The `state=reset` URL parameter loads fresh data but stays signed in, so screenshot links open straight on the screen.
- **Not built:** pull-to-refresh on Home, and a way to trigger the offline banner or the "Couldn't load events" error state in the demo (the components exist but nothing in the simulated data fails).
