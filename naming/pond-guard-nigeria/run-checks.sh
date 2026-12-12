#!/bin/bash
set -u
cd "$(dirname "$0")/../.." || exit 1
mkdir -p naming/pond-guard-nigeria/results
for f in naming/pond-guard-nigeria/candidates/*.txt; do
  b=$(basename "$f" .txt)
  out="naming/pond-guard-nigeria/results/$b.tsv"
  echo "=== $b ==="
  bash .opencode/skills/product-naming/scripts/check_domains.sh -t com < "$f" > "$out"
  total=$(grep -vc '^#' "$out" || true)
  free=$(awk -F'\t' '$2=="free"{c++} END{print c+0}' "$out")
  unk=$(awk -F'\t' '$2=="unknown"{c++} END{print c+0}' "$out")
  echo "checked=$total free=$free unknown=$unk"
  awk -F'\t' '$2=="free"{print $1}' "$out"
done
