#!/usr/bin/env bash
set -euo pipefail
cd "$(git rev-parse --show-toplevel)"
MAIN=220a042577d5a5f0130f9a2857dc44e3db8d5477
C40=84dd3a774e36ce02da9656aa6124a1d3097651db
MERGED=242923b0d9e0917698bdfdf1c16741ec7ca56fad
EXPECTED=433686c179fa73582aecb24b2efb6ca2c7e987b1
CANDIDATE="${PEREN_CANDIDATE_SHA:?missing candidate SHA}"
[[ "$CANDIDATE" =~ ^[0-9a-f]{40}$ ]]
git fetch --no-tags origin main
test "$(git rev-parse FETCH_HEAD)" = "$MAIN" || { echo "main mudou; revisar integracao antes de liberar"; exit 1; }
git merge-base --is-ancestor "$MAIN" "$MERGED"
git merge-base --is-ancestor "$C40" "$MERGED"
git merge-base --is-ancestor "$MERGED" "$CANDIDATE"
ACTUAL=$(git rev-parse "$MERGED^{tree}")
test "$ACTUAL" = "$EXPECTED" || { echo "Arvore materializada difere do ensaio: $ACTUAL"; exit 1; }
git diff --exit-code "$CANDIDATE" HEAD --
COMMON=$(git merge-base "$MAIN" "$C40")
while IFS= read -r -d '' path; do
  git diff --exit-code "$MAIN" "$CANDIDATE" -- "$path" || { echo "Alteracao da main nao preservada: $path"; exit 1; }
done < <(git diff --no-renames --name-only -z "$COMMON" "$MAIN")
git diff --exit-code "$MAIN" "$CANDIDATE" -- data prealfa README.md ROADMAP.md .github/workflows/publicar-prealfa-phaser.yml docs/prealfa-release-trigger.md
while IFS= read -r -d '' path; do
 case "$path" in phaser-lab/scripts/cycle41-release-gate.sh|docs/prealfa-candidata-ciclo41.md|.github/workflows/phaser-migration-contract.yml) ;; *) echo "Mudanca inesperada apos integracao: $path"; exit 1;; esac
done < <(git diff --no-renames --name-only -z "$MERGED" "$CANDIDATE")
for f in itens receitas magias monstros cidades curadoria_ingredientes; do
 test "$(git rev-parse "$MAIN:data/$f.json")" = "$(git rev-parse "$CANDIDATE:data/$f.json")"
done
mkdir -p phaser-lab/qa
printf '{"main":"%s","integratedCommit":"%s","integratedTree":"%s","candidate":"%s","candidateTree":"%s","canonicalCatalogs":6,"protectedMainPaths":"unchanged","mode":"materialized integration exact tree verified"}\n' "$MAIN" "$MERGED" "$ACTUAL" "$CANDIDATE" "$(git rev-parse "$CANDIDATE^{tree}")" | tee phaser-lab/qa/cycle41-release-gate.json
