# Development record

## Understand
Workshop organizers need a timetable that respects room capacity, speaker availability and prerequisite sessions. The sample data is fictional.

## Plan
Represent rooms, speakers, slots and sessions as plain JavaScript data. Keep the scheduling engine independent of the interface.

## Design
Use a room-by-time grid, an editable session library and a resource dialog. Provide CSV export and portable JSON backups.

## Build
Implement bounded backtracking with a minimum-options heuristic and a preference-distance score. Validate every generated schedule independently before displaying it.

## Test
Run `node test.cjs`. The initial run passed 20 checks, including 100 seeded feasible randomized cases. Tests cover missing sessions, duplicate assignments, room and speaker conflicts, capacity, prerequisites and search limits.

## Review
Open `index.html`. Browser checks verified initial rendering, adding and saving a session, regeneration and opening resource settings. The included screenshot shows the sample workspace.

## Release
The application runs by opening `index.html` from the extracted folder. A ZIP can be made from the project files. No server or third-party packages are required.

## Automate
The GitHub Actions workflow runs the test suite on pushes and pull requests. A version tag can trigger packaging of a runnable release.

## Limitations
The search has a node budget and may return a best-found schedule without proving optimality. Data is local to the browser unless exported. There is no shared account or synchronization service.

## Codex use
Codex assisted with implementation, testing, browser verification and documentation. The accompanying evidence pack records observed results and available environment details. Exact model settings and token counts were unavailable.
