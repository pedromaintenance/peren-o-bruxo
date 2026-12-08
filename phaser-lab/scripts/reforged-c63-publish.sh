#!/usr/bin/env bash
# C63: only the tested /reforged/ distribution and executive roadmap may change.
set -euo pipefail
: "${PEREN_CANDIDATE_SHA:?candidate SHA required}"
BASE=c900a933e24cd79593b5f8d614467601f872cbc7
STAGE=release/staged-reforged-c63-20261208
ROOT="$(git rev-parse --show-toplevel)"
cd "$ROOT"
test "$(git rev-parse HEAD)" = "$PEREN_CANDIDATE_SHA"
git fetch origin main "$STAGE"
test "$(git rev-parse origin/main)" = "$BASE"
test "$(git rev-parse "origin/$STAGE")" = "$BASE"
node phaser-lab/scripts/cycle43-package.mjs verify phaser-lab/dist
tmp="$(mktemp -d)"
trap 'git worktree remove --force "$tmp" >/dev/null 2>&1 || true' EXIT
git worktree add --detach "$tmp" "$BASE"
rm -rf "$tmp/reforged"
mkdir "$tmp/reforged"
cp -a phaser-lab/dist/. "$tmp/reforged/"
cp ROADMAP.md "$tmp/ROADMAP.md"
node phaser-lab/scripts/cycle43-package.mjs verify "$tmp/reforged"
cd "$tmp"
git add -f -A -- reforged ROADMAP.md
git diff --cached --name-only | python3 -c 'import sys; p=sys.stdin.read().splitlines(); assert p and all(x.startswith("reforged/") or x=="ROADMAP.md" for x in p); assert "ROADMAP.md" in p; print(len(p),"paths")'
git -c user.name='Peren release' -c user.email='41898282+github-actions[bot]@users.noreply.github.com' commit -m "deploy(reforged): Alpha 1 C63 — interface Portomonte"
git push origin "HEAD:$STAGE"
# Fast-forward only, after re-checking live production. Never force.
git fetch origin main
test "$(git rev-parse origin/main)" = "$BASE"
git push origin HEAD:main
printf 'Distribution commit: %s\nRollback base: %s\n' "$(git rev-parse HEAD)" "$BASE"
