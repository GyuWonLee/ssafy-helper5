# Project Guidelines

## Code Style
Vanilla JavaScript with Korean variable/function names (e.g., `명단`, `짝꿍`, `히스토리`). Reference [common.js](common.js) and [seating.js](seating.js) for patterns. Use `DOMContentLoaded` event listeners and `getElementById()` for DOM access.

## Architecture
Static web app with no build system—pure HTML/JS/CSS served directly. Three main features: student list management, pair-based seating arrangements, and weighted presenter selection. Uses `localStorage` for persistent data and `sessionStorage` for transient state. Pairing algorithm uses backtracking with 3-tier fallback (history → rules → unconstrained).

## Build and Test
No build system required—copy files to static host. No automated tests; manual browser testing only. External dependencies loaded via CDN (Bootstrap 5.3.0, Animate.css, A2z font, confetti library).

## Conventions
- Single JS file per page + shared [common.js](common.js) for student list CRUD
- Config files loaded via fetch with auto-fallback (e.g., [seating.local.json](seating.local.json))
- Error handling with try-catch, console logging, and graceful defaults
- Avoid XSS: validate inputs for `contenteditable` elements
- History tracking limited to last 5 sessions for diversity</content>
<parameter name="filePath">d:\helper\ssafy-helper\AGENTS.md