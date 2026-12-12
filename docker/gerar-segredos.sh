#!/bin/sh
# Preenche as senhas e o JWT_SECRET vazios do .env com valores aleatórios (só nesta máquina).
# Uso, na raiz do projeto:  sh docker/gerar-segredos.sh
# Rodar de novo não troca o que já está preenchido. Nenhum valor é mostrado na tela.
set -eu
umask 077

[ -f .env ] || cp .env.example .env

random_hex() {
    head -c 32 /dev/urandom | od -An -tx1 | tr -d ' \n'
}

temporary=".env.tmp"
trap 'rm -f "$temporary"' EXIT

tr -d '\r' < .env | while IFS= read -r line || [ -n "$line" ]; do
    case "$line" in
        *_PASSWORD=|JWT_SECRET=) printf '%s%s\n' "$line" "$(random_hex)" ;;
        *) printf '%s\n' "$line" ;;
    esac
done > "$temporary"

cat "$temporary" > .env
chmod 600 .env
echo "Segredos prontos no .env"
