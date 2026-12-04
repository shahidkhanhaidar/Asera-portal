# Asera-portal

Admin portal for tenant management and Intelligent Coding (IC) usage analytics. React app in `src/`, ASP.NET Core API in `backend/`. See README.md for how to run it and the production settings.

## Stack

- Frontend: Vite, React 19, MUI v9 components, Tailwind v3 (`preflight: false`). Plain JavaScript, no TypeScript.
- Backend: .NET 9, EF Core with SQLite and migrations, JWT login. Solution is `backend/Asera/Asera.slnx`, project `backend/Asera/AseraBackend`.

## Commands

- Web app: `npm run dev` (port 5173 may be taken by another project on this machine, Vite then picks the next one), `npm run build`.
- API: `dotnet` is not on PATH here, use `~/.dotnet/dotnet`. Run from `backend/Asera/AseraBackend` (`dotnet run`, listens on 5086) or let the user run it from Rider. Add `--no-launch-profile` when testing another environment, otherwise launchSettings forces Development.
- New migration, from `backend/Asera`: `~/.dotnet/dotnet dotnet-ef migrations add Name --project AseraBackend`. Rebuild before running with `--no-build`.
- There are no automated tests. Verify by building and, for UI changes, using the app in the browser pane.

## Frontend conventions

- Input and dropdown values, search fields and table filters are always 14px. Field labels and helper text are 12px. The MUI theme in `src/theme.js` drives this, so don't override font sizes per field.
- MUI v9: use `slotProps` (`input`, `htmlInput`, `select`, `inputLabel`, `paper`), not the removed props.
- Tables: title and column headers stay fixed and only the rows scroll, with no pagination. MUI header cells render as `th`, so sticky selectors target `th`.
- All server calls go through `src/lib/api.js`. Backend field names are mapped to the shapes the screens use there. Sessions live in `src/lib/auth.js` (sessionStorage).
- `canEdit()` hides write controls from Viewers. The server enforces roles, the UI only tidies.
- Every screen shows loading and error states.

## Backend conventions

- Every endpoint requires a signed-in user (fallback policy). Writes need the Admin role: `[Authorize(Roles = Roles.Admin)]`. Only login is anonymous.
- Record who made a change with `User.DisplayName()`, never a fixed name.
- Validate in the controller and return `ValidationProblem` with field keys the screen can show.
- The fax password is encrypted at rest and write-only. Never return it.
- Dev seed data lives in `Data/*Seeder.cs`. The dev admin credentials are in `appsettings.Development.json`, don't repeat them in chat or commit messages.
- Figures for IC Metrics, Operational Usage and Impact are generated sample data. Procedures, indications and the average-time cards, and the impact numbers, are placeholders until the formulas are defined.

## Working here

- Commit only when asked, and push only when asked. The user pushes from their own terminal, since no git credentials are available here.
- Keep commits focused, with a short message that says why. Never stage `*.db`, `bin/`, `obj/`, `App_Data/` or `.idea/`.
- After changing the UI or API, test the real flow. Clean up anything you start (dev servers, test users, scratch databases) and leave the user's `asera.db` as you found it.
- zsh stops a whole command line on an unmatched glob. Quote patterns or list files explicitly.
- Be brief. The user is learning backend work, so explain steps plainly and give copy-paste commands.
