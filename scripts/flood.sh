#!/bin/sh
set -eu
rota=${1:-com-limite}
case "$rota" in sem-limite|com-limite) ;; *) echo 'Uso: sh scripts/flood.sh [sem-limite|com-limite]' >&2; exit 2 ;; esac
url="http://127.0.0.1:3001/api/ia/$rota"
i=1
ok=0
bloqueadas=0
outras=0
while [ "$i" -le 200 ]; do
  status=$(curl --noproxy '*' --silent --show-error --max-time 5 -o /dev/null -w '%{http_code}' -X POST "$url")
  printf '%03d HTTP %s\n' "$i" "$status"
  case "$status" in 200) ok=$((ok + 1)) ;; 429) bloqueadas=$((bloqueadas + 1)) ;; *) outras=$((outras + 1)) ;; esac
  i=$((i + 1))
done
printf 'Resumo: 200=%s | 429=%s | outros=%s\n' "$ok" "$bloqueadas" "$outras"
if [ "$rota" = sem-limite ]; then
  [ "$ok" -eq 200 ]
else
  [ "$ok" -eq 20 ] && [ "$bloqueadas" -eq 180 ]
fi
