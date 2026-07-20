# Zebra Logic

A local-first, installable React app for original zebra logic puzzles. It includes 12 curated puzzles, an in-browser unique-solution generator, synchronized dropdown and logic-grid play, persistent exclusions, and manual clue checks.

## Run locally

Install a current Node.js LTS release, then run:

```powershell
npm.cmd install
npm.cmd run dev
```

Use `npm.cmd run test` for the puzzle-rule tests and `npm.cmd run build` for the production bundle. (`npm.cmd` avoids PowerShell execution-policy issues on this machine.) The app is a static PWA: deploy the generated `dist/` directory to any HTTPS static host.
