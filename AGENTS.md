<!-- LOVABLE:BEGIN -->
> [!IMPORTANT]
> This project is connected to [Lovable](https://lovable.dev). Avoid rewriting
> published git history — force pushing, or rebasing/amending/squashing commits
> that are already pushed — as it rewrites history on Lovable's side and the
> user will likely lose their project history.
>
> Commits you push to the connected branch sync back to Lovable and show up in
> the editor, so keep the branch in a working state.

## What Lovable manages

Rules outside this block are the project's own. Change the pieces below in
Lovable, not by hand. With the [Lovable MCP](https://mcp.lovable.dev)
connected, `send_message` asks Lovable to do it; otherwise ask the user to
use the editor.

- **Database.** Do not add or edit `supabase/migrations/` or `drizzle/`.
  Ask Lovable to change the schema.
- **Generated files.** Do not edit a file whose header says it is automatically
  generated.
- **AI gateway.** Keep model calls on Lovable's gateway, and keep
  `LOVABLE_API_KEY` out of browser code.
- **Connectors.** Lovable provides native connectors. `list_connectors` shows
  which are enabled; `get_connector_setup_url` only returns the dashboard link. When a
  connector is enabled, calls go through the connector gateway and need
  `LOVABLE_API_KEY`. When Lovable does not provide one, users can bring their
  own key and store it in Secrets.
- **Secrets.** Lovable manages them. Do not put secret values in the repo.
<!-- LOVABLE:END -->

## Project rules

- Board rules (brief sections, overdue checks, AI extraction validation) are pure functions in `src/lib/board.ts` that take `today` as a `YYYY-MM-DD` argument; tests live in `src/test/board.test.ts`. Why: date logic stays testable and identical on server and client.
- Board UI pieces live in `src/components/board/` and receive data and callbacks as props. Why: the data source can change without touching the screens.
- The browser never talks to the database: all reads and writes go through server functions in `src/lib/board.functions.ts` (clients, tasks, payments) and `src/lib/workspace.functions.ts` (settings, demo mode), with queries in the matching `*.server.ts`. Why: one place enforces validation and the shared-workspace rules.
- Every model call goes through `generateText` in `src/lib/ai.server.ts`; prompts live in `src/lib/board-ai.server.ts`, and AI output is validated by `parseExtraction` before use. Why: one error path and one model choice.
- There is no sign-in by the user's choice (single shared workspace). The tables have row-level security on with no policies and no grants to the public roles; only server code reaches them, through the privileged client in `src/lib/db.server.ts`. Never add a public-role policy or call the database from the browser. Why: server functions with validated input are the only door to the data.
- Look-and-feel rules (greeting, priority chip names, avatar initials and colour slot) are pure functions in `src/lib/desk.ts`, tested in `src/test/desk.test.ts`; colours, the sunrise gradient and the card shadow are tokens in `src/styles.css`. Why: the look changes in one place and never touches board rules.
- A client is always rendered with `ClientAvatar`, a priority with `PriorityChip`, and marking a task done goes through `useTaskDone` (`src/hooks/use-task-done.ts`). Why: every screen shows the same avatar, chip and confetti.
- Dark mode is the `dark` class on `<html>`, set before paint by the inline script in `__root.tsx` and changed only by `ThemeToggle`. Why: no flash of the wrong theme on load.
- Finish dates are work-day dates, not timestamps: `tasks.completed_on` and `payments.received_on` are set from `todayIn(WORK_TIME_ZONE)` in the server function that marks the row. Why: "recently completed" and "received this month" follow the same day boundary as every other board rule.
- A screenshot for extraction is shrunk in the browser by `fileToScreenshot` (`src/lib/screenshot.ts`) and sent as a data URL validated by `dumpInputSchema`; it is never stored. Why: bounded request size and no file storage to secure.
- The AI refers to tasks by their position in a numbered list, and `parseTopThree` maps positions back to ids. Why: a made-up id can never reach the screen.
- What a form accepts is a zod schema in `src/lib/forms.ts` with a friendly message on every check; the form calls its `parse*Form` and the server function parses the same schema again. Tests: `src/test/forms.test.ts`. Why: browser and server can never disagree on what is valid.
- Example data is flagged `is_demo` and defined in `src/lib/demo.ts` with dates counted from `today`. Switching demo mode on clears then reloads it; switching it off deletes only `is_demo` rows, and an example client holding the user's own rows is kept. Why: demo mode must never touch the user's data.
- Edit and delete on every screen go through `useManage` (`src/hooks/use-manage.tsx`), which always confirms before deleting. Why: one edit dialog and one "Are you sure?" everywhere.
- A task is open work unless its status is `done` (`isOpenTask`); never compare with `"open"`. Why: "Doing" tasks still belong on the board.
- Never name a route file `*.client.tsx`: the build treats it as browser-only and the whole app returns 500. Pages under `/add` live in the `src/routes/add/` folder. Why: `add.client.tsx` broke routing.
- The workspace is set up when `workspace_settings` has its one row; `__root.tsx` shows `Welcome` until then. Why: first visit is a database fact, shared by everyone on the link.

