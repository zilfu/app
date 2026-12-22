# Runs the guide's own commands on an empty machine: install, back up, wipe, restore.
set -euo pipefail
root=$PWD guide=$PWD/landing/content/docs/self-hosting.md url=https://localhost jar=$(mktemp)
trap 's=$?; ((s==0)) || { docker compose ps -a; docker compose logs --tail 50; }; exit $s' EXIT
block() { awk -v h="$1" -v n="$2" '/^```/{if(c){c=0;next} if(on&&$0=="```bash"){k++;c=1;next}} c{if(on&&k==n)print;next} /^#/{on=($0==h)}' "$guide" | sed "s#https://social.example.com#$url#"; }
run() { echo "--- $1 ($2)"; block "$1" "$2" | tee /dev/stderr > /tmp/block.sh; test -s /tmp/block.sh; source /tmp/block.sh; }
request() { curl -sS --insecure --cookie "$jar" --cookie-jar "$jar" "$@"; }
up() { request --fail --retry 60 --retry-delay 1 --retry-all-errors -o /dev/null "$url/up"; request --fail "$url/api/health"; echo; }
# The file isn't on main yet, so the download is served from this checkout.
curl() { if [[ "$*" == *raw.githubusercontent* ]]; then cp "$root/docker-compose.yml" .; else command curl "$@"; fi; }

cd /tmp
run "### 1. Download Zilfu" 1; pwd; ls -A
run "### 2. Create your settings" 1; sed 's/=.\{12\}.*/=.../' .env
run "### 3. Start it" 1; up
request --fail -o /dev/null "$url/signup"
token=$(awk '$6=="XSRF-TOKEN"{print $7}' "$jar" | python3 -c 'import sys,urllib.parse;print(urllib.parse.unquote(sys.stdin.read().strip()))')
request -o /dev/null -w 'signup: %{http_code} %{redirect_url}\n' "$url/signup" -H "X-XSRF-TOKEN: $token" --data-urlencode name=Ada --data-urlencode email=ada@example.com --data-urlencode password=correct-horse
docker compose exec -T app sh -c 'mkdir -p storage/app/public/media && echo picture > storage/app/public/media/a.txt'
state() { docker compose exec -T postgres psql -U zilfu -d zilfu -Atc "select id,email,is_admin,password from users" | sha256sum; docker compose exec -T app sh -c 'sha256sum storage/app/passport/* storage/app/public/media/*'; request "$url/storage/media/a.txt"; docker compose exec -T postgres psql -U zilfu -d zilfu -Atc "select count(*) from users where is_admin"; }
state > /tmp/before; cat /tmp/before; [[ $(tail -1 /tmp/before) == 1 ]]
grep -q picture /tmp/before

run "## Back up" 1; ls -la
docker compose down --volumes
run "## Back up" 2; up
state > /tmp/after; diff /tmp/before /tmp/after && echo "restored: identical"
request -o /dev/null -w 'session: %{http_code} %{redirect_url}\n' "$url/email/verify"
docker compose exec -T app sh -c 'id; touch storage/app/public/media/b.txt && echo writable'
# Email links in the worker's log, and closed sign-up.
fresh=$(mktemp); command curl -sS --insecure -c "$fresh" -b "$fresh" "$url/signup" | grep -o 'Sign-up is closed[^"&<]*' | head -1 || true
command curl -sS --insecure -c "$fresh" -b "$fresh" -o /dev/null "$url/forgot-password"
token=$(awk '$6=="XSRF-TOKEN"{print $7}' "$fresh" | python3 -c 'import sys,urllib.parse;print(urllib.parse.unquote(sys.stdin.read().strip()))')
command curl -sS --insecure -c "$fresh" -b "$fresh" -o /dev/null -w 'forgot: %{http_code}\n' "$url/forgot-password" -H "X-XSRF-TOKEN: $token" --data-urlencode email=ada@example.com
sleep 8; docker compose logs worker | grep -o "https://localhost/reset-password[^ \"<]*" | head -1 | cut -c1-50
docker compose ps -a; docker stats --no-stream --format '{{.Name}} {{.MemUsage}}'; free -m; docker system df
