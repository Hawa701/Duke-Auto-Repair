"""Read-only checks against a running local site. No external URLs are requested."""

from collections import Counter
import json
from pathlib import Path
from html.parser import HTMLParser
import re
import sys
from urllib.error import HTTPError
from urllib.parse import unquote, urljoin, urlsplit
from urllib.request import urlopen

BASE = (sys.argv[1] if len(sys.argv) > 1 else "http://localhost:3000").rstrip("/")
# Service pages, vehicle pages and articles come from content/ (via lib/generated/, built by
# scripts/build-content.mjs), so pages added in the admin are checked too.
GENERATED = Path(__file__).resolve().parent.parent / "lib" / "generated"
SERVICES = json.loads((GENERATED / "services.json").read_text(encoding="utf-8"))
ARTICLES = json.loads((GENERATED / "articles.json").read_text(encoding="utf-8"))
VEHICLES = json.loads((GENERATED / "vehicles.json").read_text(encoding="utf-8"))
PAGES = json.loads((GENERATED / "pages.json").read_text(encoding="utf-8"))
PUBLISHED = [a for a in ARTICLES if a.get("body") and a.get("subheading") and a.get("image") and a.get("date")]
ROUTES = (
    ['/', '/about-us', '/services', '/vehicles', '/reviews', '/contact', '/promotions', '/thank-you-coupons', '/car-tips', '/quote']
    # Root-level service pages (Master SEO Blueprint).
    + [f"/{service['slug']}" for service in SERVICES]
    # Vehicle make pages, also at the site root.
    + [f"/{vehicle['slug']}" for vehicle in VEHICLES]
    # Car Tips articles: at the site root or under /car-tips/.
    + [f"/{a['slug']}" if a.get("root") else f"/car-tips/{a['slug']}" for a in PUBLISHED]
    # Pages added in the admin (Pages), e.g. /promotions/inspection.
    + [page["path"].rstrip("/") for page in PAGES]
)
VOID = {"area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "param", "source", "track", "wbr"}


class Document(HTMLParser):
    def __init__(self, html):
        super().__init__()
        self.nodes = []
        self.stack = []
        self.feed(html)

    def handle_starttag(self, tag, attributes):
        node = {"tag": tag, "attrs": dict(attributes), "text": ""}
        self.nodes.append(node)
        if tag not in VOID:
            self.stack.append(node)

    def handle_startendtag(self, tag, attributes):
        self.handle_starttag(tag, attributes)
        if tag not in VOID:
            self.handle_endtag(tag)

    def handle_endtag(self, tag):
        for index in range(len(self.stack) - 1, -1, -1):
            if self.stack[index]["tag"] == tag:
                del self.stack[index:]
                break

    def handle_data(self, data):
        if not any(node["tag"] in {"script", "style"} for node in self.stack):
            for node in self.stack:
                node["text"] += data

    def tags(self, tag):
        return [node for node in self.nodes if node["tag"] == tag]


cache = {}


def fetch(path):
    url = urljoin(BASE + "/", path)
    assert urlsplit(url).netloc == urlsplit(BASE).netloc, "External request blocked"
    if url not in cache:
        try:
            with urlopen(url, timeout=20) as response:
                cache[url] = (response.status, response.read(), response.headers.get("Content-Type", ""))
        except HTTPError as error:
            cache[url] = (error.code, error.read(), error.headers.get("Content-Type", ""))
    return cache[url]


documents = {}
for route in ROUTES:
    status, body, _ = fetch(route)
    assert status == 200, f"{route}: HTTP {status}"
    document = Document(body.decode("utf-8"))
    documents[route] = document
    assert len(document.tags("h1")) == 1, f"{route}: expected one h1"
    assert len(document.tags("main")) == 1, f"{route}: expected one main landmark"
    assert any(node["text"].strip() for node in document.tags("title")), f"{route}: missing title"
    viewport = next((node["attrs"].get("content", "") for node in document.tags("meta") if node["attrs"].get("name") == "viewport"), "")
    assert "width=device-width" in viewport, f"{route}: missing device-width viewport"
    assert "user-scalable=no" not in viewport and "maximum-scale=1" not in viewport, f"{route}: browser zoom must remain available"
    assert any(node["attrs"].get("name") == "description" and node["attrs"].get("content") for node in document.tags("meta")), f"{route}: missing description"
    canonical = [node["attrs"].get("href") for node in document.tags("link") if node["attrs"].get("rel") == "canonical"]
    expected = "https://dukeautorepair.com" + (route.rstrip("/") + "/" if route != "/" else "/")
    assert canonical == [expected], f"{route}: canonical should be {expected}, found {canonical}"
    ids = Counter(node["attrs"]["id"] for node in document.nodes if "id" in node["attrs"])
    assert all(count == 1 for count in ids.values()), f"{route}: duplicate IDs"
    assert sum(node["attrs"].get("aria-label") == "Main navigation" for node in document.tags("nav")) == 1, f"{route}: navigation duplicated"
    for node in document.tags("button"):
        assert node["attrs"].get("aria-label") or node["text"].strip(), f"{route}: unnamed button"
    labels = {node["attrs"].get("for") for node in document.tags("label")}
    for node in document.nodes:
        if node["tag"] in {"input", "textarea", "select"} and node["attrs"].get("type") != "hidden":
            assert node["attrs"].get("id") in labels or node["attrs"].get("aria-label"), f"{route}: unlabeled form control"
    for image in document.tags("img"):
        assert "alt" in image["attrs"], f"{route}: image missing alt attribute"
        image_status, _, content_type = fetch(image["attrs"]["src"])
        assert image_status == 200 and content_type.startswith("image/"), f"{route}: broken image"
    print(f"PASS {route}: headings, landmarks, metadata, labels, IDs, and images")

for route, document in documents.items():
    for node in document.tags("a"):
        href = node["attrs"].get("href", "")
        assert href and href != "#", f"{route}: empty link"
        destination = urlsplit(urljoin(BASE + route, href))
        if destination.netloc != urlsplit(BASE).netloc or destination.scheme not in {"http", "https"}:
            continue
        path = destination.path.rstrip("/") or "/"
        assert path in documents, f"{route}: unknown internal page {href}"
        if destination.fragment:
            target_ids = {item["attrs"].get("id") for item in documents[path].nodes}
            assert unquote(destination.fragment) in target_ids, f"{route}: broken section link {href}"
    for node in document.tags("link"):
        if node["attrs"].get("rel") != "stylesheet":
            continue
        status, css, _ = fetch(node["attrs"]["href"])
        assert status == 200, f"{route}: stylesheet unavailable"
        for asset in re.findall(r"url\(\s*['\"]?(/[^\s)'\"]+)", css.decode("utf-8")):
            assert fetch(asset)[0] == 200, f"{route}: missing CSS asset {asset}"

# Old URLs: no page in the build (on the live server .htaccess 301s them).
for removed in ["/blog", "/emissions-test", "/tires", "/about", "/coupons", "/services/brakes", "/services/oil-change", "/vehicles/toyota", "/bmw-repair", "/vehicles/subaru", "/vehicles/chrysler"]:
    assert fetch(removed)[0] == 404, f"Removed {removed} route should return 404"
print("PASS internal page/section links, stylesheets, fonts, background images, and removed routes")
print("NOTE: These are document checks, not browser viewport or visual tests.")

# sitemap.xml, robots.txt and llms.txt (written by scripts/build-content.mjs).
# Served at /sitemap.xml by public/.htaccess; the local test server has no .htaccess.
status, body, _ = fetch("/sitemap-pages.xml")
assert status == 200, f"/sitemap-pages.xml: HTTP {status}"
locations = re.findall(r"<loc>([^<]+)</loc>", body.decode("utf-8"))
assert locations, "/sitemap.xml: no pages listed"
for location in locations:
    path = urlsplit(location).path.rstrip("/") or "/"
    assert path in documents, f"/sitemap.xml: lists {location}, which isn't a checked page"
status, body, _ = fetch("/robots.txt")
assert status == 200 and b"Sitemap: https://dukeautorepair.com/sitemap.xml" in body, "/robots.txt: missing Sitemap line"
status, body, _ = fetch("/llms.txt")
assert status == 200 and body.startswith(b"# Duke Auto Repair"), "/llms.txt: missing"
print(f"PASS sitemap.xml ({len(locations)} pages), robots.txt and llms.txt")
