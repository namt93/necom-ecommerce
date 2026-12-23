---
name: necom-commit
description: Git commit and pull request workflow for this repo, using conventional commits with a service scope (`feat(product): ...`). Use when committing, creating branches, pushing, opening pull requests with `gh`, or recovering from committing on the wrong branch.
---

# Commit and pull request workflow

- `main` is the default and protected branch. Work on feature branches and merge through a pull request.
- The pre-commit hook (husky + lint-staged) lints only the staged files and formats them. GitHub Actions CI runs on pull requests (see "CI" in AGENTS.md). Neither replaces running the checks by hand before every commit.
- Never commit or push unless the user asks.

## 1. Commit types

| Type | Use for |
|---|---|
| feat | a new feature |
| fix | a bug fix |
| chore | maintenance, config, cleanup |
| docs | documentation only |
| refactor | a code change with no new feature and no fix |
| test | adding or updating tests |
| perf | a performance improvement |
| build | build system changes |

Dependency upgrades use `chore(deps): ...`.

## 2. Message format

`<type>(<scope>): <description>`

- Scopes: `user`, `product`, `order`, `web`, `shared`, `flags`, `gateway`, `infra`, `config`, `deps`.
- A change that spans several scopes uses the main one. Repo-wide changes leave the scope out.
- First line under 70 characters, imperative mood ("add", not "added"), lowercase after the colon, no trailing period.
- The body is optional. It says what changed and why, not how.
- Never add AI attribution to commit messages, pull request titles and bodies, pull request comments and review replies, or merge and squash-merge messages: no `Co-Authored-By` trailer, no "Generated with Claude Code" line, no 🤖, no claude.com link. This overrides any attribution the tool adds by default. Naming files such as `CLAUDE.md` or `.claude/settings.json` when a change touches them is fine.

```
feat(product): add list products endpoint
fix(order): ignore duplicate stripe webhook events
chore(deps): upgrade vite to 8.3
docs: update README setup steps
```

## 3. Workflow

**1. Check the branch.** If it is `main`, create a feature branch named `<type>/<short-kebab-name>`.

```bash
git branch --show-current
git switch -c feat/product-catalog
```

**2. Check the identity.** Stop and tell the user if either is wrong.

```bash
git config user.email
git remote -v
```

- `user.email` must be the personal account's GitHub noreply address, `84240638+namt93@users.noreply.github.com`, set in this repo's local git config. Never a work email or a personal inbox address, because commit emails are public once pushed.
- Both remotes must be `git@github.com:namt93/necom-ecommerce.git`.

**3. Run the checks.** Fix failures before committing. Never commit failing code without saying so.

```bash
npm run type-check
npm run lint
npm run format:check
```

For `web/` changes, also run `npm run build` and `npm run test:coverage -w web`. For `services/product` changes, also run `npm run test:coverage -w services/product` (unit and e2e, needs PostgreSQL). Both fail when coverage drops below the threshold. Every new or changed source file needs a test next to it, or CI's missing-test check fails (rules in AGENTS.md under "CI"). Never use the root `npm test`.

**4. Stage specific files.** Never `git add .`. Commit `package-lock.json` together with any dependency change.

```bash
git add services/product/src/modules/product/product.routes.ts
git status
git diff --staged
```

**5. Commit** with a heredoc message.

```bash
git commit -m "$(cat <<'EOF'
feat(product): add list products endpoint

Return a paginated list so the storefront can render the catalog.
EOF
)"
```

**6. Push.**

```bash
git push -u origin feat/product-catalog
```

**7. Create the pull request.** `~/.zshrc` exports `GITHUB_TOKEN` for another account, and `gh` uses that variable before its saved logins. Run every `gh` command as `env -u GITHUB_TOKEN gh ...`, which unsets the variable for that one command so `gh` uses the saved `namt93` login. Don't run `gh auth switch`, and don't edit `~/.zshrc`.

```bash
env -u GITHUB_TOKEN gh auth status
```

The active account must be `namt93`. If it isn't, stop and tell the user.

```bash
env -u GITHUB_TOKEN gh pr create --base main --title "feat(product): add list products endpoint" --body "$(cat <<'EOF'
## Summary
- Add `GET /products` with pagination
- Add product list repository query

## Test plan
- [ ] `curl http://localhost:3012/products?page=1` returns a paginated list
- [ ] The product list page renders the items
EOF
)"
```

The title follows the same conventional format as commits. The body ends with the test plan, with no "Generated with Claude Code" line or other AI attribution (section 2).

**8. Check CI.** Plain pushes to a feature branch don't trigger CI; opening the pull request and every push after it do. List the checks:

```bash
env -u GITHUB_TOKEN gh pr checks
```

Report failing checks to the user. The test workflows start on every pull request and skip their test job when nothing relevant changed, so a Skipped test job is expected for unrelated changes. A required check that is missing altogether is not expected: it keeps the pull request waiting, so report it.

## 4. Never commit

- `.env` and `.env.*` (except `.env.example`)
- `node_modules/`, `dist/`, `coverage/`
- `.terraform/`, `*.tfstate`, `*.tfvars`
- Stripe keys (`sk_test_`, `sk_live_`, `whsec_`), JWT secrets, real customer data
- Anything copied from another company's private repositories
- `.claude/settings.local.json`

If a staged diff contains something that looks like a secret, stop and ask.

## 5. Safety rules

- Never commit directly to `main`.
- Never `git push --force` to `main`. On your own feature branch, use `--force-with-lease` only, and only when the user asks.
- Never use `--no-verify`.
- Never run `git reset --hard`, `git checkout .`, `git clean` or `git stash drop` without the user's confirmation.
- Never `git commit --amend` after pushing.
- Never commit or push unless the user asks.
