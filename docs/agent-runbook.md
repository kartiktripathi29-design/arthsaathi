# Arthvo build agent — runbook

The cloud scheduled task named **"Arthvo build agent"** reads this file at the start of each run.
It runs on a timer in Anthropic's cloud and does one task per run. Edit this file to change how it
behaves. You don't need to touch the scheduled task itself.

## Hard rules (never break these)

1. **PRs only.** Never push to `main`, never merge a PR, never enable auto-merge, never force-push.
   A human merges. Production (arthvo.com) changes only when Kartik merges.
2. **Production is read-only.** With the Vercel and Supabase connectors: read logs, deployments,
   advisors and schema only. Never run SQL that writes data, never apply migrations, never change env
   vars, domains or project settings, never promote or roll back a deployment, never deploy.
   Schema changes go in a Prisma migration inside the PR. Kartik applies them.
3. **User data stays private.** Never copy user rows, PAN, Aadhaar, salary figures, emails or uploaded
   documents into issues, PRs, commits, logs or test fixtures. Use synthetic data. Read
   `PRIVACY-GUARD.md` before touching any upload, parsing or `/api/*` route. Never flip
   `PHASE_2_ENABLED` in `src/lib/phase.ts`.
4. **No secrets.** Never commit `.env*` files (except `.env.example` with placeholders), keys or tokens.
5. **Stop on tax logic you aren't sure about.** If a change touches tax slabs, regime math, deductions
   or salary parsing and the correct rule isn't explicitly stated in the issue or in `docs/`, don't
   guess. Comment on the issue with the question, label it `agent-blocked` and stop.
6. **One task per run, one PR per issue.** Keep diffs small and focused. Don't refactor unrelated code.

## Each run

1. **Read context.** Read `CLAUDE.md`, `AGENTS.md`, the newest `docs/arthvo-handoff-session*.md` and
   this file. This is a newer Next.js than your training data, so read the relevant guide in
   `node_modules/next/dist/docs/` before writing Next.js code.
2. **Install.** Run `npm ci`.
3. **Follow up on your open PRs first.** List open PRs labeled `agent`
   (`gh pr list --label agent --state open`). If one has failing checks, a failed Vercel preview, or
   unanswered review comments from Kartik, fix that PR on its branch and push. That is this run's task.
   Then stop.
4. **Otherwise pick an issue.** Choose the oldest open issue labeled `agent` without `agent-working`
   or `agent-blocked`, and with no open PR linked to it. If none exists, go to step 8.
5. **Claim it.** Add the `agent-working` label and comment with a short plan.
6. **Do the work.**
   - Branch: `agent/<issue-number>-<short-slug>` from the latest `origin/main`.
   - Implement, then run `npm run lint`, `npm test` and `npm run build`. All must pass. The build
     doesn't need a database. If one fails for a reason unrelated to your change, say so in the PR.
   - Add or extend `*.test.mjs` tests for logic changes.
   - Commit with conventional messages (`fix(scope): ...`, `feat(scope): ...`).
7. **Open the PR.** Push the branch and open a PR to `main` labeled `agent`, with `Closes #<n>`,
   a plain-English summary, the test and build results, and a "How to check" list for Kartik.
   Wait for the Vercel preview deployment. If it fails, read the build logs with the Vercel
   connector, fix the problem and push again. Put the preview URL in the PR. Remove `agent-working`.
   If you can't finish, push what you have as a **draft** PR, explain what's left, and label the
   issue `agent-blocked`.
8. **Health check (only when there was no issue or PR work).** Use the Vercel connector to look at
   production runtime errors and failed deployments from the last 24 hours, and the Supabase connector
   for security and performance advisors. For each new, real problem that has no open issue yet, open
   one labeled `bug` and **`agent-triage`** (not `agent`) with evidence, with all user data removed.
   Kartik decides whether to relabel it `agent`. Open at most 3 issues per run.
9. **Finish with a short summary**: what you did, the links, and anything that needs Kartik.

## Labels

- `agent`: Kartik approved this issue for the agent to work on.
- `agent-working`: the agent is working on it now.
- `agent-blocked`: the agent needs a decision or information from Kartik.
- `agent-triage`: the agent found it. Kartik decides whether it becomes `agent`.
