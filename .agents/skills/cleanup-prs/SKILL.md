---
name: cleanup-prs
description: Delete the local leftovers of this repo's closed or merged pull requests, meaning git worktrees, local branches and private `necom-test-<branch>` database containers with their volumes. Skips anything with an open PR, uncommitted changes, commits made after the PR closed, or a process using it. Never pushes and never deletes remote branches. Use when asked to clean up PRs, worktrees, branches or leftover test databases. Add "dry-run" to only list what would be deleted, or "older-than <N>d" (or just "<N>d") to keep recently closed PRs.
argument-hint: '[dry-run] [[older-than] <N>d]'
---

# Cleanup PRs

Deletes the local leftovers of closed pull requests in `namt93/necom-ecommerce`: git worktrees, local branches, and private test database containers with their volumes. Never pushes, never deletes remote branches, never edits a pull request.

## 1. Read the arguments

In any order:

- `dry-run`: do steps 2 to 5, print the plan, delete nothing.
- `older-than <N>d` (for example `older-than 7d`): only clean a branch whose pull requests closed at least N days ago, measured from the latest `closedAt` among them. Default: no grace period.
- `<N>d` on its own (for example `1d`) means the same as `older-than <N>d`.

Any other argument, `older-than` without a whole number followed by `d`, or more than one grace period, is an error: show the usage line `/cleanup-prs [dry-run] [[older-than] <N>d]` and stop without deleting anything.

## 2. Check the GitHub account

`gh` defaults to another account on this machine. Run `gh auth status`. If the active account isn't `namt93`, run `gh auth switch -u namt93`, and switch back to the previous account at the end of the run (also after an error or a dry run).

## 3. Collect worktrees, branches and pull requests

1. Refresh: `git fetch --prune origin` (this only drops stale remote-tracking refs on this machine) and `git worktree prune`.
2. Worktrees: `git worktree list --porcelain` (path, HEAD, branch, `locked`). Branches: `git for-each-ref refs/heads --format='%(refname:short) %(objectname)'`.
3. Pull requests, once for the whole repo: `gh pr list --repo namt93/necom-ecommerce --state all --limit 1000 --json number,state,headRefName,headRefOid,closedAt`. Group them by `headRefName`.
4. Never candidates:
   - `main`;
   - the branch checked out in the main working tree (the first entry of the worktree list);
   - a locked worktree and its branch;
   - the worktree this session runs in (`git rev-parse --show-toplevel`), reported as `current session`.
5. A branch is a **target** when it has at least one pull request and every one of them is `MERGED` or `CLOSED`. With `older-than`, its latest `closedAt` must also be at least N days ago: compare it with `date -u -v-<N>d +%Y-%m-%dT%H:%M:%SZ` as strings. A branch with no pull request is kept and reported as `no PR`.

## 4. Safety checks per target

Skip a target, with the reason, when any of these is true:

| Check | How | Reason shown |
|---|---|---|
| An open pull request uses the branch | any of its PRs has `state` `OPEN` (it then isn't a target, but show the reason) | `open PR #<n>` |
| Commits after the PR closed | the branch tip isn't the `headRefOid` of one of its closed PRs or an ancestor of it: `git merge-base --is-ancestor <tip> <headRefOid>`. If the PR head commit isn't local, fetch it first with `git fetch origin refs/pull/<n>/head` (no local ref is created). If it still can't be read, skip | `commits after PR #<n>` / `can't read PR #<n> head` |
| Uncommitted changes in its worktree | `git -C <path> status --porcelain` isn't empty (ignored files don't count) | `uncommitted changes` |
| Locked or current-session worktree | from step 3 | `locked` / `current session` |
| A process uses the worktree | some process's working directory is inside it: `lsof -a -d cwd -Fn 2>/dev/null \| grep -E '^n<path>(/\|$)'` (Claude sessions, dev servers, test runners) | `in use by <command> (pid <n>)` |

A target that passes every check is **safe**. A skipped target keeps its container too.

Record each safe branch's tip (`git rev-parse <branch>`) for the recovery line in the report.

## 5. Find the private test database containers

- A branch's private test container is named `necom-test-<slug>`, where `<slug>` is the branch name with every `/` replaced by `-` (`feat/product-search` → `necom-test-feat-product-search`).
- List them all: `docker ps -a --filter name=necom-test- --format '{{.Names}} {{.State}}'`, then keep only names that start with `necom-test-`. Never touch `necom-postgres` or any other container.
- Match each container to the branches from step 3 by slug. This includes the pull requests' `headRefName`, so a container whose local branch is already gone still matches.
- A container is deleted when:
  - its branch is safe, or its branch no longer exists locally and all of that branch's PRs are closed (with `older-than`, past the grace period);
  - and it isn't running. A running one is kept, reported as `container running` with the command `docker rm -f -v <name>`.
- A container whose slug matches no pull request, or matches more than one branch, is kept and reported as `no matching PR` or `ambiguous`.
- Before removing a container, record its volumes: `docker inspect <name> --format '{{range .Mounts}}{{.Type}} {{.Name}}{{"\n"}}{{end}}'`.

Report only, never delete:

- Stashes made on a deleted branch (`git stash list --grep '^On <branch>:'`), with the command to drop each.
- The count of other dangling Docker volumes (`docker volume ls -qf dangling=true`). They can't be tied to a branch.

## 6. Delete

Print the plan first, one line per item, grouped by branch with its PR numbers: worktree path, branch and tip, container and its volumes. With `dry-run`, stop here.

Otherwise, for each safe branch, in this order:

1. Worktree: `git worktree remove <path>`. Never `--force`. If it fails, record the git error and keep the branch and the container.
2. Branch: `git branch -D <branch>`. `-D` is needed because squash-merged branches look unmerged; step 4 already checked that every commit is in the PR.
3. Container: `docker rm -v <name>`, which also removes its anonymous volumes. Then remove each named volume recorded in step 5 with `docker volume rm <name>`, but only when no container uses it any more (`docker ps -a -q --filter volume=<name>` is empty). Never remove `ecommerce_necom_pgdata`, a volume the removed container didn't mount, or anything through `docker volume prune` or `docker system prune`.

Then delete the containers of branches that no longer exist locally (step 5) the same way. Run `git worktree prune` at the end, and compare `docker volume ls -q` with the list from before to confirm only the recorded volumes went.

## 7. Report

1. A table of deleted items: branch, PR numbers and states, and what went (worktree path, branch, container and volumes).
2. A recovery line for every deleted branch: `git branch <name> <sha>` with the tip recorded in step 4. It works until Git garbage-collects the commits. The PR's head on GitHub (`refs/pull/<n>/head`) keeps the same commits.
3. A table of skipped items with the reason: open PR, no PR, commits after PR, can't read PR head, uncommitted changes, in use, locked, current session, container running, no matching PR, ambiguous, inside the grace period.
4. The report-only leftovers from step 5, each with the command to deal with it.

Remote branches are never deleted. If the user wants them gone, they ask separately.

## Use with /loop

Safe to repeat: a second pass finds nothing left. Never ask a question mid-run; anything uncertain is skipped and reported.
