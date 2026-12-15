#!/usr/bin/env bash
# Arma dist/ con solo lo que se publica: web/ y la media versionada (C-08).
# Uso: scripts/build_site.sh   ·   en Vercel lo corre vercel.json; en Cloudflare Pages: comando «bash scripts/build_site.sh», salida «dist».
# No copia source/ (PDF y renders de Baena), docs/ ni scripts/, ni archivos locales sin versionar
# como media/manifest.local.json: toma los archivos de git ls-files (sin git, los busca con find).
set -euo pipefail
if [[ "${1:-}" == "-h" || "${1:-}" == "--help" ]]; then sed -n '2,5p' "$0" | sed 's/^# \{0,1\}//'; exit 0; fi
cd "$(dirname "$0")/.."
rm -rf dist && mkdir dist

# web completa y la media que usa; los clips en bruto (clip-*.mp4) no los pide la web
files() {
  if git rev-parse --is-inside-work-tree >/dev/null 2>&1; then git ls-files -z web media
  else find web media -type f ! -name '.DS_Store' ! -name 'manifest.local.json' -print0; fi
}
files | grep -zv -E '(^|/)\.gitkeep$|/clip-[^/]*\.mp4$' | while IFS= read -r -d '' f; do
  mkdir -p "dist/$(dirname "$f")"; cp "$f" "dist/$f"
done

# la raíz lleva a la web; staging no se indexa; la media cambia poco (Cloudflare lee _redirects y _headers; Vercel, vercel.json)
cat > dist/_redirects <<'EOF'
/ /web/ 302
EOF
# robots.txt: cerrado a los buscadores, abierto a los que arman la vista previa al compartir el enlace
cat > dist/robots.txt <<'EOF'
User-agent: facebookexternalhit
User-agent: Facebot
User-agent: Twitterbot
User-agent: LinkedInBot
User-agent: WhatsApp
User-agent: TelegramBot
User-agent: Slackbot
User-agent: Slackbot-LinkExpanding
User-agent: Discordbot
User-agent: Pinterestbot
Allow: /

User-agent: *
Disallow: /
EOF
cat > dist/_headers <<'EOF'
/*
  X-Robots-Tag: noindex, nofollow
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
/media/*
  Cache-Control: public, max-age=604800
EOF

n=$(find dist -type f | wc -l | tr -d ' ')
mb=$(du -sm dist | cut -f1)
big=$(find dist -type f -size +25M | wc -l | tr -d ' ')
echo "dist: $n archivos, $mb MB; archivos de más de 25 MB (límite de Cloudflare Pages): $big"
[[ "$big" == 0 ]]
