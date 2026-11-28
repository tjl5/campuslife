Paste everything below the line into Claude Code as your first message.

---

You're building the CampusLife interactive prototype website for our HCI course project. It's due today, and it will be published on GitHub Pages.

Read CLAUDE.md completely first. It's the full brief: architecture, design system, data, all 49 screens, hosting and the milestone plan. Then look at the designs:
- design/hifi/: the high-fidelity Liquid Glass screens, light and dark. This is the visual target. There's one PNG per screen in design/hifi/screens/light and design/hifi/screens/dark.
- design/CampusLife_Wireframes.svg and design/outline.md: structure, flows and behavior.
- design/CampusLife_Design_Boards.svg: all boards in one file, shown in the site's Design boards viewer.

Also look through data/ (events.json, clubs.json, student.json are final; don't regenerate them), assets/ (icons, logos, fonts, the 15 event covers and their square thumbnails) and design/backgrounds/ (light and dark page backgrounds).

Key points:
- Vite + React + TypeScript, static only. Build into docs/ with base './' so I can push with GitHub Desktop and serve from main /docs.
- Sign-in is simulated. The signed-in student is always data/student.json (Alhasan Ali), any password works, and "Returning student" opens Home already signed in (CLAUDE.md §7.14).
- The app runs on a simulated clock: Sunday 29 Nov 2026, 09:41 (§6). The demo story depends on it.
- The device showcase (iPhone, iPhone Duo, iPad, MacBook, Full screen) with the purple backgrounds, the Design boards viewer, and the shareable URL / screenshot mode (§3). We'll use them to capture screens for our slideshow and report.

Start with M0 only: give me your plan (folder structure, components, data model, routes) and any blocking questions, then wait for my OK. After I approve, work through the milestones in order without stopping for approval unless something blocks you. Put non-blocking questions in QUESTIONS.md, and after each milestone run a build so docs/ is ready for me to commit and push.
