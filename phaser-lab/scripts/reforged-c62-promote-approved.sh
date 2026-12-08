#!/usr/bin/env bash
# C62: promote the already-tested C60 artifact, without rebuilding or running a duplicate test matrix.
set -euo pipefail
SOURCE=37e6d8319edc95de5ace5711df2f8c9cf6b8a967
BASE=197084523c5ee9641d4ad28a40da32d6a9cba282
RUN=47964064941
ARTIFACT=16124073474
STAGE=release/staged-reforged-c62-20261207
export PEREN_CANDIDATE_SHA="$SOURCE"
ROOT="$(git rev-parse --show-toplevel)"
cd "$ROOT"
gh api "repos/$GITHUB_REPOSITORY/actions/runs/$RUN" | python3 -c 'import json,sys; r=json.load(sys.stdin); assert r["conclusion"]=="success" and r["head_sha"]==sys.argv[1]' "$SOURCE"
gh api "repos/$GITHUB_REPOSITORY/actions/artifacts/$ARTIFACT" | python3 -c 'import json,sys; a=json.load(sys.stdin); assert not a["expired"] and a["name"]=="reforged-alpha1-c60-candidata" and str(a["workflow_run"]["id"])==sys.argv[1] and a["workflow_run"]["head_sha"]==sys.argv[2]' "$RUN" "$SOURCE"
tmp="$(mktemp -d)"
trap 'git worktree remove --force "$tmp/site" >/dev/null 2>&1 || true; rm -rf "$tmp"' EXIT
mkdir "$tmp/dist"
gh run download "$RUN" --name reforged-alpha1-c60-candidata --dir "$tmp/dist"
node phaser-lab/scripts/cycle43-package.mjs verify "$tmp/dist"
git fetch origin main "$STAGE"
main="$(git rev-parse origin/main)"
if test "$main" != "$BASE"; then
  echo "Production changed since C50. Refusing to overwrite newer work: $main"
  exit 1
fi
test "$(git rev-parse "origin/$STAGE")" = "$BASE"
git worktree add --detach "$tmp/site" "$BASE"
rm -rf "$tmp/site/reforged"
mkdir "$tmp/site/reforged"
cp -a "$tmp/dist/." "$tmp/site/reforged/"
cp ROADMAP.md "$tmp/site/ROADMAP.md"
node phaser-lab/scripts/cycle43-package.mjs verify "$tmp/site/reforged"
cd "$tmp/site"
git add -f -A -- reforged ROADMAP.md
git diff --cached --name-only | python3 -c 'import sys; p=sys.stdin.read().splitlines(); assert p and all(x.startswith("reforged/") or x=="ROADMAP.md" for x in p); assert "ROADMAP.md" in p'
git -c user.name='Peren release' -c user.email='41898282+github-actions[bot]@users.noreply.github.com' commit -m "deploy(reforged): Alpha 1 C60 aprovada — promoção C62"
git push origin "HEAD:$STAGE"
git fetch origin main
test "$(git rev-parse origin/main)" = "$BASE"
git push origin HEAD:main
echo "Distribution commit $(git rev-parse HEAD); rollback $BASE; source $SOURCE"
