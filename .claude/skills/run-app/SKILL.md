---
name: run-app
description: Launch the character generator locally (Angular dev server in Docker on localhost:4200) and drive it in headless Chromium to check a change works in the real app. Use when asked to run, start, screenshot or click through the app.
---

# Run the app

There is no Node on the host. Everything runs in Docker through colima (`/opt/homebrew/bin`).
colima only shares `$HOME`, so mounted folders must be under it; the scripts copy the
repo into the container with `tar` rather than building in the mount.

## Serve

```sh
.claude/skills/run-app/serve.sh > "$TMPDIR/atow-serve.log" 2>&1   # run in the background
```

- Wait for `Local:   http://localhost:4200/` in the log (about 30 s cold, `npm ci` included;
  the `atow-npm-cache` volume keeps later starts quick). `ERROR` or `error TS` means a build failure.
- The container holds a snapshot of the working tree: restart `serve.sh` to see new edits.
- Stop: `docker rm -f atow-serve`.
- The user can open http://localhost:4200 in their own browser.

## Drive

```sh
.claude/skills/run-app/drive.sh          # or: drive.sh check, to type-check drive.ts first
```

Runs `drive.ts` (Node strips its types; no build step) in `mcr.microsoft.com/playwright:v1.49.0-noble`, sharing the server
container's network. It clicks **+** (New), fills the character sheet, then turns the pages
through the chapters for stages 0 to 2, taking the first option of each empty select, typing
into empty text boxes and accepting each life-event outcome; then it adds and fills a stage 3
and returns to the sheet. It prints what it picked, the stage headings and any console
errors or warnings, and saves screenshots in `~/.cache/atow-drive`. **Look at the
screenshots**; a page with only the New/Load bar means the character form never opened.

Driving notes:
- The page shows one chapter at a time; the others stay in the DOM, hidden. Use `select:visible`,
  or Playwright waits 30 s and fails. Turn pages with `.turn-page .next`, or click an entry in
  the contents (`.contents .entry`); a chapter opens once the one before it is complete.
- Open sub-skill text boxes save on **blur**, not on change: blur after typing, or the box shows
  the text while its row stays incomplete. Do one action per round and let the page settle.
- Tick the life-event "Accept this outcome?" box (`input[name=accept]`) with a JS click; a mouse
  click can land while the page is still shifting and miss.
- A stage counts as complete only after its life-event outcome is accepted; the add-chapter
  buttons (`button[title=AddStage3]`, `AddStage4`) appear once stage 2 is complete.
- Keep setting names (factions, modules) out of the scripts: pick options by position, not label.
