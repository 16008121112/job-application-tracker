# Job Application Tracker

A static, single-page job application tracker built with vanilla HTML, CSS and JavaScript. No frameworks, no build step, no backend — all data is stored in your browser.

## Features

- Add, edit and delete job applications
- Fields: company, role, location, listing link, status, date, notes
- Statuses: Wishlist, Applied, Interview, Offer, Rejected
- Stats header with a total count and a count per status
- Live search across company, role, location, status and notes
- Filter by status
- Sort by newest, oldest, or company A–Z
- Export all applications as JSON or CSV
- Import applications from a JSON file (replace or merge)
- Dark / light theme toggle, remembered between visits
- Responsive, modern layout for mobile and desktop

## Quick Start

1. Keep `index.html`, `styles.css` and `app.js` in the same folder.
2. Open `index.html` in any modern browser — no server or install needed.
   Optionally serve the folder, e.g. `npx serve .`, if you prefer a local URL.
3. Add your first application with the form. Everything saves automatically.

## Tech Notes

- Vanilla HTML/CSS/JS only; no dependencies and no build step.
- Data persists in `localStorage` under the key `job-application-tracker:jobs:v1`.
- Theme preference persists in `localStorage` under `job-application-tracker:theme`, applied via a `data-theme` attribute on the root element; the system colour-scheme preference is used on first visit.
- Clearing the browser's site data will delete your applications — use Export JSON regularly as a backup.
- User-entered text is rendered with `textContent`, not `innerHTML`, to avoid HTML/script injection from imported files.
- CSV export escapes quotes, commas and line breaks following standard CSV quoting rules.


## Screenshot

![Job Application Tracker with sample data](docs/screenshot.svg)

## Privacy

Everything is stored in your own browser via `localStorage`. There is no account, no server and no tracking. Use Export JSON to back up or move your data.

## Contributing

Issues and pull requests are welcome. See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE)
