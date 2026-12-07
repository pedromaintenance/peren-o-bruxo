#!/usr/bin/env bash
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
MAIN=220a042577d5a5f0130f9a2857dc44e3db8d5477
CANDIDATE="${PEREN_CANDIDATE_SHA:?missing candidate SHA}"
[[ "$CANDIDATE" =~ ^[0-9a-f]{40}$ ]]
git fetch --no-tags origin main
test "$(git rev-parse FETCH_HEAD)" = "$MAIN" || { echo "main mudou; reauditar antes de integrar"; exit 1; }
git cat-file -e "$CANDIDATE^{commit}"
COMMON=$(git merge-base "$MAIN" "$CANDIDATE")
git checkout --detach "$MAIN"
git config user.name 'Peren QA rehearsal'
git config user.email 'qa@example.invalid'
if ! git merge --no-commit --no-ff "$CANDIDATE"; then
  git diff --name-only --diff-filter=U
  while IFS= read -r path; do
    case "$path" in README.md|ROADMAP.md) ;; *) echo "Conflito nao autorizado: $path"; exit 1;; esac
  done < <(git diff --name-only --diff-filter=U)
fi
# Keep the public-facing documentation intact, even in a clean automatic merge.
git checkout "$MAIN" -- README.md ROADMAP.md
test -z "$(git ls-files -u)"
git rev-parse --verify MERGE_HEAD
# Nothing outside explicitly scoped engine and supplemental documentation may change.
while IFS= read -r path; do
  case "$path" in phaser-lab/*|phaser/assets/*|docs/*|.github/workflows/phaser-migration-contract.yml) ;; *) echo "Alteracao fora do escopo: $path"; exit 1;; esac
done < <(git diff --cached --name-only "$MAIN")
# All files changed by main since the common ancestor must be preserved.
while IFS= read -r path; do
  git diff --cached --exit-code "$MAIN" -- "$path" || { echo "Alteracao concorrente nao preservada: $path"; exit 1; }
done < <(git diff --no-renames --name-only "$COMMON" "$MAIN")
git diff --cached --exit-code "$MAIN" -- data prealfa README.md ROADMAP.md .github/workflows/publicar-prealfa-phaser.yml
git diff --cached --exit-code "$CANDIDATE" -- phaser-lab phaser/assets .github/workflows/phaser-migration-contract.yml
for f in itens receitas magias monstros cidades curadoria_ingredientes; do
  test "$(git rev-parse "$MAIN:data/$f.json")" = "$(git rev-parse "$CANDIDATE:data/$f.json")"
done
TREE=$(git write-tree)
mkdir -p phaser-lab/qa
printf '{"main":"%s","candidate":"%s","commonAncestor":"%s","integratedTree":"%s","protectedMainPaths":"unchanged","candidateEngine":"unchanged","canonicalCatalogs":6,"mode":"uncommitted CI merge rehearsal"}\n' "$MAIN" "$CANDIDATE" "$COMMON" "$TREE" | tee phaser-lab/qa/cycle40-integration.json
echo "Ensaio preparado. CI restante executara no workspace integrado, sem commit, push ou deploy."
