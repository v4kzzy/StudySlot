# StudySlot

A local workshop planner that assigns study sessions to rooms and time slots. It checks capacity, speaker availability, room and speaker conflicts, and prerequisite ordering. It also minimizes the total distance from preferred time slots.

## Demo

Open `index.html` and select **Generate schedule**. Edit a session, regenerate the timetable, then export the result as CSV. The included `screenshot.png` shows the sample workspace.

## Run

Open `index.html` in a modern desktop browser. No installation, account, internet connection or server is required. Keep all project files in the same folder.

1. Select **Resources** to edit rooms, speakers and available times.
2. Select **Add session** or click an existing session to edit it.
3. Select **Generate schedule** to calculate and validate the timetable.
4. Select **Export CSV** for a spreadsheet-friendly timetable.
5. Select **Save project** to download a JSON backup. **Open project** restores it.

Changes are also saved in browser storage when available. A portable JSON backup is recommended.

## How it works

The engine uses bounded backtracking with a minimum-remaining-options heuristic and a preference-distance lower bound. It validates the resulting schedule independently. If the search reaches its limit, it reports the best feasible result found or explains that no result was found within the limit. An optimal result is only claimed when the search completes.

## Tests

With Node.js installed, run `node test.cjs` from this folder. The tests cover invalid inputs, conflicts, prerequisites, impossible capacity, search limits, determinism and 100 seeded feasible cases. No third-party packages are required.

## Files

- `index.html`, `style.css`, `app.js` provide the browser interface.
- `engine.js` contains the scheduler and validator.
- `test.cjs` runs the automated checks.

The included workshop data is fictional and can be replaced with your own.
