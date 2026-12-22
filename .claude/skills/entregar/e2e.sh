#!/usr/bin/env bash
# Roda testes de tela em partes, ao mesmo tempo. Cada argumento é uma parte: nomes de e2e/ sem ".spec.ts".
# Uso: .claude/skills/entregar/e2e.sh "inicio voltar" "mundo mural" "extras:406"
cd "$(git rev-parse --show-toplevel)" || exit 1
export PW_CHROMIUM_PATH="${PW_CHROMIUM_PATH:-/opt/pw-browsers/chromium}"
[ $# -ge 1 ] && [ $# -le 4 ] || { echo "Passe de 1 a 4 partes (uma por núcleo)."; exit 1; }
# Os nomes se conferem antes de ligar qualquer coisa.
for parte in "$@"; do
  for t in $parte; do [ -f "e2e/${t%%:*}.spec.ts" ] || { echo "Não existe e2e/${t%%:*}.spec.ts"; exit 1; }; done
done
saida=$(mktemp -d)
pids=(); servidor=
trap 'kill $servidor "${pids[@]}" 2>/dev/null' EXIT
trap 'exit 130' INT TERM
# O servidor é um só para todas as partes: sem ele, cada uma tentaria ligar o seu.
if ! curl -sf -o /dev/null http://localhost:5179/app/; then
  node_modules/.bin/vite --port 5179 --strictPort >"$saida/vite.txt" 2>&1 &
  servidor=$!
  for _ in $(seq 40); do curl -sf -o /dev/null http://localhost:5179/app/ && break; sleep 0.5; done
fi
n=0
for parte in "$@"; do
  n=$((n + 1)); arquivos=()
  for t in $parte; do
    nome=${t%%:*}; linha=${t#"$nome"}
    arquivos+=("e2e/$nome.spec.ts$linha")
  done
  node_modules/.bin/playwright test "${arquivos[@]}" --workers=1 --trace off --reporter=line --output="$saida/r$n" >"$saida/$n.txt" 2>&1 &
  pids+=($!)
done
erro=0; n=0
for p in "${pids[@]}"; do
  n=$((n + 1)); wait "$p" || erro=1
  echo "== parte $n: $(grep -E '^\s+[0-9]+ (passed|failed|flaky|skipped|did not run)' "$saida/$n.txt" | tr -s ' \n' ' ')"
  grep -E '^\s+[0-9]+\) |Error:|^\s+> |Expected|Received' "$saida/$n.txt" | awk '!v[$0]++' | cut -c1-200 | head -30
done
echo "Registros: $saida"
exit $erro
