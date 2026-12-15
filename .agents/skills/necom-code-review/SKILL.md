---
name: necom-code-review
description: Two-pass code review for this repo. Runs /code-review first, then an adversarial pass that uses its findings to hunt for bugs it missed (duplication, sibling paths, invalid input, old data, names and messages, UI states, tests, one rule encoded in many places, mocked boundaries, and the rules in AGENTS.md). Use when asked to review the current diff, a branch, a pull request or a path. Returns two summaries, prose with clickable links and a copyable markdown block for GitHub or Linear.
argument-hint: '[low|medium|high|xhigh|max] [PR number | branch | path]'
---

# Necom code review

Review a change in two passes: `/code-review` first, then an adversarial pass that reads its output and looks for the bugs it missed. Report only real findings. This skill only reports: never edit code, commit, push or post comments.

## 1. Run /code-review

Call the Skill tool with `skill: "code-review"` and pass this skill's arguments as `args`, unchanged, except drop `--fix` and `--comment`. With no arguments, pass none; `/code-review` then reviews the current diff at the level used last.

Follow its instructions until it has reported its findings. Then don't stop: continue with section 2 in the same turn. Keep its findings (file, line, summary, failure scenario, verdict) for sections 3 to 5.

If `/code-review` fails or finds nothing to review, say so, and still run the second pass on the target below.

## 2. Pick the target

Use the same target `/code-review` reviewed. Ignore a leading level and any flags.

| Target | What to review |
|---|---|
| none | The current branch against `main`: `git diff main...HEAD`, plus uncommitted changes (`git diff HEAD`) and untracked files (`git status --short`) |
| PR number | `gh pr diff <n>`, and `gh pr view <n>` for the description. If `gh` fails, check `gh auth status`; the account must be `namt93` (see `necom-commit`) |
| branch | `git diff main...<branch>` |
| path | Changes to that path: `git diff main -- <path>`. If it has none, review the files as they stand |

If there is nothing to review, say so and stop.

Before judging a hunk, read the whole changed file, its callers and its tests. A diff alone hides the sibling paths and the old data.

## 3. Review

Start from the `/code-review` findings. Treat each as a lead, not as done:

- Search for the same mistake elsewhere: the sibling paths (item 2) and the other places that encode the same rule (item 8) often have the same bug.
- Check what its suggested fix would break: other callers, old data (item 4), and the UI states that depend on it (item 6).
- Don't report a `/code-review` finding again as your own. Add to it only when you found a second location or a wider failure.

Then work through every item, looking for bugs `/code-review` didn't report. Skip an item only when the change can't touch it (for example item 6 when nothing in `web/` changed), and name the skipped items at the end of summary 1.

1. **Duplication.** For every new parser, walker, converter or helper, search for an existing one. Either it is reused, or there is a test that runs the same input through both.
2. **Sibling paths.** List the other paths that do the same job. Do they all have the same validation, authorization, timezone handling and error types?
   - In this repo, check the same layer in the other services (`services/user`, `product`, `order`), and the other routes of the same resource.
   - The token verification files in `src/middleware/` must be identical in every service that has them.
3. **Invalid input.** Is each fallback valid for its destination? What happens when an external value is invalid (request input, another service's response, Stripe, `import.meta.env`, URL search params)?
4. **Old data.** What did the replaced code write, and does the new code read it? Include states the new rule exempts or still allows (legacy, grandfathered, "already saved that way"), and run them through items 6 and 8, not only the read path.
   - Old data here includes rows written before a migration, rows the seed (`db/fake-data/`) creates, and URLs users have bookmarked or shared (web state lives in the URL).
5. **Names and messages.** Does a generic name hide narrowed behaviour? Does an error describe the wrong problem?
6. **UI.** Loading, error and stale states, and what becomes out of date after an action succeeds (which TanStack Query keys need invalidating). For every control the change can lock, disable, force or hide, build a table: each saved state the server allows × each draft edit. For every row, walk change → change back → Save → Cancel → save fails, and confirm:
   - every edit the user makes can be undone in the draft, without Cancel (which discards other edits);
   - a lock never traps a value the user just changed;
   - the control's displayed value, enabled state and saved value agree.
7. **Tests.** Do any depend on today's date or time of day? Would each new test fail with the fix removed?
   - Only `web/` has a test runner. Don't ask for service tests as if a runner existed.
8. **One rule, many expressions.** List every place the same rule is encoded: server guard, zod schema, client effective or derived value, lock or disabled condition, prompt condition, skip or dirty check, copy in `constants/copy.ts`. Check they agree on every row of the item 6 table. When a fix changes one of them (including a fix from an earlier review round), re-check all the others.
9. **Mocked boundaries.** For each behaviour a test claims ("without showing an error", "retries"), check whether the layer that produces it is mocked. If it is, say the test can't prove the claim, and name the side effects that layer has in production (hook `onError` toasts, retries, cache invalidation).
   - Web tests mock our own hooks (`vi.mock('@/services/api/<resource>')`), so TanStack Query retries, caching and the axios instance in `services/request.ts` never run in them.

Then check the change against `AGENTS.md` (core principles, security, architecture rules, folder layout, migrations, code conventions). When the change touches one of these areas, read that skill's `SKILL.md` and apply its checklist:

| Change touches | Skill |
|---|---|
| auth, validation, logging, errors, secrets, Stripe, rendering API data | `necom-security-review` |
| baseline SQL or a migration | `postgres-schema-migrations` |
| Sequelize queries, models, transactions | `postgres-sequelize-optimization` |
| anything in `web/` | `react-vite-patterns` |

## 4. Verify

`/code-review` has verified its own findings only when it returns a verdict for them (the verdict rule below covers those without one). Try to disprove every new finding before reporting it:

- Re-read the code at the exact line and trace a concrete input to the wrong result. If you can't write the failure as "input or state → wrong output or crash", drop it.
- Look for a guard elsewhere (a zod schema, middleware, a database constraint, a caller that never passes that value) that already prevents it.
- Run cheap checks when they settle the question: `npm run type-check`, `npm run lint`, `npm run test -w web`, or a query against the local database.
- Drop pure style preferences. Keep a rule violation only when it breaks a rule written in `AGENTS.md` or one of the skills above.

Mark each surviving finding **Confirmed** (you traced it) or **Plausible** (likely, but depends on something you couldn't check; say what). A `/code-review` finding keeps its own verdict. When it has none, give it Confirmed or Plausible after checking it in section 3, or mark it **Unverified** if you didn't check it.

Rank by severity, most severe first:

- **Block**: breaks behaviour, security, data integrity or a security rule in `AGENTS.md`.
- **Important**: wrong in a reachable case, or a test that can't prove what it claims.
- **Suggestion**: misleading name or message, duplication, a convention break.
- **Pre-existing**: a bug in code the change doesn't touch and doesn't make worse.

`/code-review` labels its findings `important`, `nit` or `pre_existing`. Place them like this:

- `important`: **Important**, or **Block** when it meets the Block definition.
- `nit`: **Suggestion**, or **Block** when it breaks a security rule in `AGENTS.md`.
- `pre_existing`: **Pre-existing**, or **Block** when it breaks a security rule in `AGENTS.md`. Say in that finding that the change didn't introduce it.

A `/code-review` finding with no severity label gets one from you, using the definitions above.

You may rank a `/code-review` finding differently after checking it in section 3. When you do, say why in one short clause in that finding.

## 5. Report

Don't call the `ReportFindings` tool again for this pass. Return two summaries covering both passes, numbered the same way so a finding has the same number in both.

Group the findings by severity under a bold heading for each: **Block**, then **Important**, then **Suggestion**, then **Pre-existing**. Leave out a heading that has no findings. Within each group, list the `/code-review` findings first, tagged **(code-review)**, then the new ones, tagged **(new)**. Number the findings in one sequence that continues across the groups, so the first Suggestion follows the last Important. The heading gives the severity, so a finding line starts with its tag and verdict only.

**Summary 1, for the user to read.** Plain prose, shown normally (not in a code block). Each finding gets one short paragraph: tag, verdict, what is wrong, the failure scenario, and the fix direction. Link files as clickable markdown links with repo-relative paths, for example [products.service.ts:42](services/product/src/resources/products/services/products.service.ts#L42). End with one line naming the items that didn't apply.

**Summary 2, for the user to copy.** One markdown code block holding every finding, with the same headings and numbers, ready to paste into GitHub or Linear. Write paths as backticked `path:line`, never as markdown links.

````markdown
**Block**

1. **(new) Confirmed.** Category filter ignores unknown slugs (`services/product/src/resources/products/services/products.service.ts:31`)
   `GET /api/products?category=nope` returns every product instead of an empty page, because the lookup's `undefined` result drops the `where` clause.
   Fix: return an empty page when the slug matches no category.

**Important**

2. ...

**Suggestion**

3. ...
4. ...

**Pre-existing**

5. ...
````

If neither pass has findings, say "No findings" in both summaries instead of the headings, and list what was checked in summary 1. If only the second pass has none, add the line "No new findings" after the last finding under the last heading, in both summaries. In summary 1 it comes before the line naming the items that didn't apply.
