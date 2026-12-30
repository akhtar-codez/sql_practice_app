# QueryBlocks

Build SQL queries by clicking or dragging blocks, or switch to a text editor. Use the worksheet at `/sheet` to draft queries and open each one in the puzzle builder. The 21 exercises cover filters, aggregation, JOINs and subqueries.

## Development

Use Node.js 24 and npm. Run these commands from the project root.

```sh
npm ci
npm test
npm start
```

Open http://127.0.0.1:3000. The test step builds the site, checks all solutions against three datasets and exercises alternate answers and error handling.

## Deployment and questions

Vercel builds with `npm run build` and publishes only `dist/`. No account, external database, or environment variables are required to practise. The source data in `data.cjs` is separate from the personal version. Change questions there and redeploy to update the public bank. The worksheet checks for changes every 30 seconds when active.

Each entry supplies a title, prompt, space-separated tables, literal values, ordering flag and reference query. An optional final object accepts a stable id, revision, section and difficulty. Append new questions, keep existing IDs stable and increment the revision when changing a question. For new tables, provide three datasets and reload after deploying schema changes.

Reference queries run during the build. Only the expected results and example data go into the site. SQL submissions run in a time-limited, read-only SQLite worker. Drafts and progress stay in each browser. All grading data is client-side, so this is for practice, not secure assessment.

Uses sql.js, Inter and JetBrains Mono. License notices are embedded in the built page.
