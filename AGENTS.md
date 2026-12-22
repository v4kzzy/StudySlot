# StudySlot development guide

## Project

StudySlot is a local, dependency-free workshop scheduler. Keep the browser interface usable from `index.html` without a server.

## Working conventions

- Keep scheduling rules and validation in `engine.js`.
- Keep DOM interaction and browser storage in `app.js`.
- Escape user-provided text before inserting it into HTML.
- Run `node test.cjs` after changes to scheduling logic.
- Preserve the ability to export and restore project JSON.
- Document changes to the user workflow in `README.md`.

## Delivery workflow

1. Understand the planning problem and constraints.
2. Plan the data model and user workflow.
3. Design the timetable and editing interface.
4. Build the scheduler and browser interface.
5. Test valid, invalid and randomized cases.
6. Review the interface and validate generated schedules.
7. Release the runnable static application.
8. Automate checks with GitHub Actions.

These are the project's chosen workflow stages. See `DEVELOPMENT.md` for evidence and limitations.
