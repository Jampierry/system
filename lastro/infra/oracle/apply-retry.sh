#!/usr/bin/env bash
# Tenta criar a máquina ARM até a Oracle ter capacidade. Para em qualquer outro tipo de erro.
# Uso: ./apply-retry.sh   (opcional: MAX_TRIES=300 ./apply-retry.sh)
set -u
tries="${MAX_TRIES:-200}"
for i in $(seq 1 "$tries"); do
  echo "Tentativa $i de $tries..."
  out="$(terraform apply -auto-approve -input=false 2>&1)"
  code=$?
  echo "$out" | tail -n 6
  if [ "$code" -eq 0 ]; then
    echo "Pronto. Veja o IP acima (public_ip)."
    exit 0
  fi
  if echo "$out" | grep -qiE "out of host capacity|OutOfHostCapacity|Out of capacity"; then
    wait=$((60 + RANDOM % 60))
    echo "Sem capacidade agora. Nova tentativa em ${wait}s."
    sleep "$wait"
    continue
  fi
  echo "Erro que não é falta de capacidade. Leia a mensagem acima. Parando."
  exit "$code"
done
echo "Esgotei as tentativas. Tente outro availability_domain_index (0, 1 ou 2) ou outro horário."
exit 1
