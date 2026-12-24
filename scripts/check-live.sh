#!/usr/bin/env bash
# Checks the live site's addresses: every variant must reach
# https://dukeautorepair.com/<page>/ in one 301, and search engine crawlers
# must get the page (not a CAPTCHA). Run by the deploy after uploading.
#   bash scripts/check-live.sh          # fail on problems
#   bash scripts/check-live.sh --report # only print
set -u
MAIN="https://dukeautorepair.com"
fail=0
bad() { echo "FAIL $*"; fail=1; }

# expect <url> <status> [location]
expect() {
  local out code loc
  out=$(curl -s -o /dev/null -m 20 -w '%{http_code} %{redirect_url}' "$1")
  code=${out%% *}; loc=${out#* }
  if [[ "$code" == "$2" && ( -z "${3:-}" || "$loc" == "$3" ) ]]; then
    echo "ok   $1 -> $code ${loc}"
  else
    bad "$1 -> $code ${loc} (expected $2 ${3:-})"
  fi
}

# SiteGround's bot protection sometimes answers GitHub's servers with a
# CAPTCHA page (HTTP 202) for every request. Then nothing here can be
# tested, which says nothing about the site, so skip with a warning.
first=$(curl -s -o /dev/null -m 20 -w '%{http_code}' "$MAIN/")
if [[ "$first" == 202 ]]; then
  echo "::warning::SiteGround's bot protection showed this GitHub server a CAPTCHA (HTTP 202), so the live addresses couldn't be checked from here. Real search engines are recognised by SiteGround and aren't affected. Check by hand: https://www.dukeautorepair.com/ should open https://dukeautorepair.com/."
  exit 0
fi

echo "== Main address"
expect "$MAIN/" 200
expect "$MAIN/about-us/" 200
expect "$MAIN/sitemap.xml" 200
expect "$MAIN/robots.txt" 200
expect "$MAIN/llms.txt" 200

echo "== Other forms forward to the main address in one step"
expect "https://www.dukeautorepair.com/" 301 "$MAIN/"
expect "https://www.dukeautorepair.com/brake-repair/" 301 "$MAIN/brake-repair/"
expect "http://dukeautorepair.com/" 301 "$MAIN/"
expect "http://www.dukeautorepair.com/contact/" 301 "$MAIN/contact/"
expect "$MAIN/about-us" 301 "$MAIN/about-us/"
expect "https://www.dukeautorepair.com/about-us" 301 "$MAIN/about-us/"
expect "$MAIN/index.html" 301 "$MAIN/"
expect "$MAIN/brake-repair/index.html" 301 "$MAIN/brake-repair/"
expect "$MAIN/services/brakes" 301 "$MAIN/brake-repair/"
expect "https://www.dukeautorepair.com/about/" 301 "$MAIN/about-us/"
expect "https://www.dukeautorepair.com/sitemap.xml" 301 "$MAIN/sitemap.xml"
expect "http://dukeautorepair.com/sitemap.xml" 301 "$MAIN/sitemap.xml"
expect "$MAIN/promotions/aligment_coupon" 301 "$MAIN/promotions/alignment_coupon/"
expect "$MAIN/brake-repair/?utm_source=flyer" 200

echo "== robots.txt"
delays=$(curl -s -m 20 "$MAIN/robots.txt" | grep -i '^crawl-delay' | tr -d '\r' | paste -sd' ')
[[ "$delays" == "Crawl-delay: 1" ]] && echo "ok   $delays" || bad "robots.txt crawl delay: ${delays:-none} (expected Crawl-delay: 1)"

echo "== Text files read correctly (UTF-8)"
# SiteGround sends .txt without a charset, so they must be plain ASCII
# (which is valid UTF-8); the sitemap declares UTF-8 in its first line.
for f in robots.txt llms.txt; do
  if curl -s -m 20 "$MAIN/$f" | LC_ALL=C grep -q '[^ -~[:space:]]'; then bad "/$f has non-ASCII characters"; else echo "ok   /$f is plain ASCII"; fi
done
curl -s -m 20 "$MAIN/sitemap.xml" | head -1 | grep -q 'encoding="UTF-8"' && echo "ok   /sitemap.xml declares UTF-8" || bad "/sitemap.xml has no UTF-8 declaration"

echo "== Crawler user agents get the real page (SiteGround verifies real crawlers by IP, so this is a rough check)"
for agent in \
  "Mozilla/5.0 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)" \
  "Mozilla/5.0 (compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm)" \
  "Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; GPTBot/1.1; +https://openai.com/gptbot)"; do
  name=$(grep -oE '(Googlebot|bingbot|GPTBot)' <<<"$agent" | head -1)
  body=$(curl -s -m 20 -A "$agent" -w '\n%{http_code}' "$MAIN/brake-repair/")
  code=${body##*$'\n'}
  if [[ "$code" == 200 && "$body" == *"<h1"* && "${body,,}" != *captcha* ]]; then
    echo "ok   $name gets the page"
  else
    bad "$name: HTTP $code$( [[ "${body,,}" == *captcha* ]] && echo ', CAPTCHA page')"
  fi
done

echo "== Subdomains that copy the site forward to it"
expect "https://test.dukeautorepair.com/" 301 "$MAIN/"
expect "https://dasboard.dukeautorepair.com/about-us/" 301 "$MAIN/about-us/"

echo "== Subdomains (report only)"
for host in test dashboard dasboard admin; do
  out=$(curl -s -o /tmp/sub.html -m 20 -w '%{http_code} %{redirect_url}' "https://$host.dukeautorepair.com/" 2>&1) || out="no answer"
  robots=$(curl -s -m 20 "https://$host.dukeautorepair.com/robots.txt" | tr '\n' ' ' | cut -c1-80)
  xrt=$(curl -s -I -m 20 "https://$host.dukeautorepair.com/" | grep -i '^x-robots-tag' | tr -d '\r')
  title=$(grep -oiE '<title>[^<]*' /tmp/sub.html 2>/dev/null | head -1 | cut -c8-80)
  echo "info $host.dukeautorepair.com: $out | title: ${title:-none} | robots.txt: ${robots:-none} | ${xrt:-no X-Robots-Tag}"
done
echo "info DNS: $(for h in test dashboard dasboard; do printf '%s=%s ' "$h" "$(dig +short $h.dukeautorepair.com | head -1)"; done)"

[[ "${1:-}" == "--report" ]] && exit 0
exit $fail
