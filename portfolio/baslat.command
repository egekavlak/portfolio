#!/bin/zsh
# ─────────────────────────────────────────────
#  Portfolyo — yerel sunucuyu başlatır (MAMP gerekmez)
#  Finder'da çift tıkla ya da terminalde: ./baslat.command
#  Durdurmak için bu pencerede Ctrl + C
# ─────────────────────────────────────────────
cd "$(dirname "$0")" || exit 1

if ! command -v php >/dev/null 2>&1; then
  echo "PHP bulunamadı. Kurmak için: brew install php"
  read -k1 "?Kapatmak için bir tuşa bas…"
  exit 1
fi

PORT=8000
while lsof -iTCP:$PORT -sTCP:LISTEN >/dev/null 2>&1; do PORT=$((PORT + 1)); done

echo ""
echo "  Site:         http://localhost:$PORT"
echo "  Admin paneli: http://localhost:$PORT/admin/login.php"
echo "  (Durdurmak için Ctrl + C)"
echo ""

( sleep 1 && open "http://localhost:$PORT" ) &
# Dosya dönüştürücü için yükleme sınırı (varsayılan 2 MB çok düşük)
php -d upload_max_filesize=30M -d post_max_size=32M -S localhost:$PORT router.php
