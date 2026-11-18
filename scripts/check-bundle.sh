#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
if [ ! -d dist ] || [ -z "$(find dist -type f -print -quit)" ]; then
  echo 'dist/ ausente ou vazio. Execute npm run build primeiro.' >&2
  exit 2
fi
# Mostra apenas nomes dos arquivos, nunca o conteúdo de possíveis segredos.
if LC_ALL=C grep -r -i -l -E 'service_role|sk-' dist/; then
  echo 'FALHOU: marcador de segredo encontrado no bundle.' >&2
  exit 1
else
  status=$?
  if [ "$status" -ne 1 ]; then exit "$status"; fi
  echo 'OK: nenhum marcador service_role/sk- encontrado.'
fi
