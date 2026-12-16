#!/usr/bin/env bash
# Levanta la web en local y la abre en el navegador.
# Uso: scripts/serve.sh [puerto=8080]   ·   Ctrl+C para apagar.
set -euo pipefail
if [[ "${1:-}" == "-h" || "${1:-}" == "--help" ]]; then sed -n '2,3p' "$0" | sed 's/^# \{0,1\}//'; exit 0; fi
cd "$(dirname "$0")/.."
port="${1:-8080}"
url="http://localhost:$port/web/"
echo "Web:       $url"
echo "Recorrido: ${url}recorrido/"
( sleep 1
  if command -v open >/dev/null; then open "$url"
  elif command -v xdg-open >/dev/null; then xdg-open "$url" >/dev/null 2>&1
  elif command -v cmd.exe >/dev/null; then cmd.exe /c start "$url"
  fi ) &
# sin caché: al cambiar un módulo el navegador no mezcla archivos nuevos con viejos
exec python3 -c '
import http.server, sys
class H(http.server.SimpleHTTPRequestHandler):
    def end_headers(self):
        self.send_header("Cache-Control", "no-store")
        super().end_headers()
http.server.ThreadingHTTPServer(("127.0.0.1", int(sys.argv[1])), H).serve_forever()
' "$port"
