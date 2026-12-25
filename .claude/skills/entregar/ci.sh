#!/usr/bin/env bash
# Espera os testes do CI de um commit (até 50 min) e diz o resultado de cada um. Sai com erro se algum não passou.
# Uso: .claude/skills/entregar/ci.sh <sha>
[ -n "$1" ] || { echo "Falta o commit."; exit 1; }
repo=$(git remote get-url origin | sed -E 's#\.git$##; s#.*[:/]([^/]+/[^/]+)$#\1#')
checks() { gh api "repos/$repo/commits/$1/check-runs?per_page=100" -q "$2"; }
total=5 # tipos e unidade + e2e em 4 partes (testes.yml); a publicação do Cloudflare aparece junto e não entra na conta
for _ in $(seq 100); do
  [ "$(checks "$1" '[.check_runs[] | select(.status == "completed" and .app.slug == "github-actions")] | length')" -ge $total ] 2>/dev/null && break
  sleep 30
done
checks "$1" '.check_runs[] | "\(.name): \(.conclusion // .status)"'
[ "$(checks "$1" '[.check_runs[] | select(.conclusion == "success" and .app.slug == "github-actions")] | length')" -ge $total ] && [ "$(checks "$1" '[.check_runs[] | select(.conclusion | IN("success", "skipped", "neutral") | not)] | length')" -eq 0 ]
