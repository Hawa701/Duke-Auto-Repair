// Bundles the editable content (content/, edited in the admin at
// admin.dukeautorepair.com or by hand) into lib/generated/ for the site, and
// stops the build with a clear message when something is missing or wrong.
// That way a bad edit fails the automatic deploy and the live site stays as
// it was.
//
// Runs before `next dev` and `next build` (see package.json). The output is
// generated, so it's not committed.
//
//   content/services/<slug>.json   one per service page
//   content/articles/<slug>.json   one per Car Tips article (body in Markdown)
//   content/vehicles/<slug>.json   one per vehicle make page
//   content/pages/*.json           pages admins add (e.g. /promotions/inspection/)
//   content/links/*.json           short links that forward (301) to any address
//
// It also writes public/sitemap.xml, public/robots.txt and public/llms.txt
// from the full list of pages, so they always match the site.
//   content/business.json          hours, phone, rating snapshot, ...
//   public/coupon-offers.json      coupons (also read by send-coupons.php)
import { promises as fs } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT = path.join(ROOT, "lib", "generated");

export const SERVICE_ICONS = [
  "oil", "fluids", "battery", "brakes", "suspension", "air-conditioning",
  "heating", "alignment", "diagnostics", "inspection", "tire",
  "transmission", "wrench", "tune-up",
];
export const SERVICE_GROUPS = ["maintenance", "repairs", "inspection"];
const LOGOS = ["ase", "va-safety", "air-check"];
const SLUG = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const DATE = /^\d{4}-\d{2}-\d{2}$/;
// Admin pages and links also allow underscores, e.g. /promotions/brake_coupon/.
const PAGE_SLUG = /^[a-z0-9]+(?:[-_][a-z0-9]+)*$/;
const LINK_PATH = /^[A-Za-z0-9_-]+(?:\/[A-Za-z0-9_-]+)*$/;
const SITE = "https://dukeautorepair.com";
// Pages that aren't made from content/ (see app/). Thank-you is left out: it's noindex.
const FIXED_PAGES = ["/", "/about-us/", "/services/", "/vehicles/", "/reviews/", "/contact/", "/promotions/", "/car-tips/", "/quote/"];
// Addresses a link must never take over.
const RESERVED = /^(_next|images|fonts|admin|send-[a-z]+\.php|404|sitemap\.xml|robots\.txt|llms\.txt)(\/|$)/i;

const problems = [];
const problem = (file, message) =>
  problems.push(`${path.relative(ROOT, file)}: ${message}`);
// Things worth knowing that shouldn't stop the site from publishing.
const warnings = [];
const warn = (file, message) =>
  warnings.push(`${path.relative(ROOT, file)}: ${message}`);

/* ---------- Markdown (article bodies) ---------- */

/**
 * The small Markdown the article view supports:
 *   paragraphs, "## Heading", "- item" / "1. item" lists,
 *   "- **Label:** text" (a list item with a bold label),
 *   **bold** and [link](/path/) inside text.
 * Anything else stays as plain text.
 */
export function markdownToBlocks(markdown) {
  const blocks = [];
  const lines = String(markdown ?? "").replace(/\r\n?/g, "\n").split("\n");
  let paragraph = [];
  let list = null;
  const flushParagraph = () => {
    if (paragraph.length) blocks.push({ type: "p", text: paragraph.join(" ").trim() });
    paragraph = [];
  };
  const flushList = () => {
    if (list) blocks.push(list);
    list = null;
  };
  for (const raw of lines) {
    const line = raw.trim();
    if (!line) {
      flushParagraph();
      flushList();
      continue;
    }
    const heading = line.match(/^#{2,6}\s+(.*)$/);
    if (heading) {
      flushParagraph();
      flushList();
      blocks.push({ type: "h2", text: heading[1].trim() });
      continue;
    }
    const bullet = line.match(/^[-*+]\s+(.*)$/);
    const numbered = line.match(/^\d+[.)]\s+(.*)$/);
    if (bullet || numbered) {
      flushParagraph();
      const ordered = Boolean(numbered);
      if (list && Boolean(list.ordered) !== ordered) flushList();
      if (!list) list = ordered ? { type: "list", ordered: true, items: [] } : { type: "list", items: [] };
      const text = (bullet ?? numbered)[1].trim();
      const labelled = text.match(/^\*\*([^*]+?):\*\*\s+(.*)$/);
      list.items.push(labelled ? { label: labelled[1], text: labelled[2] } : { text });
      continue;
    }
    if (list) {
      // A line under a list item continues it.
      list.items[list.items.length - 1].text += " " + line;
      continue;
    }
    paragraph.push(line.replace(/^\\(?=[#\-*+\d])/, ""));
  }
  flushParagraph();
  flushList();
  return blocks;
}

/** The reverse, used once to move the existing articles into content/. */
export function blocksToMarkdown(blocks) {
  return (blocks ?? [])
    .map((block) => {
      if (block.type === "h2") return `## ${block.text}`;
      if (block.type === "list") {
        return block.items
          .map((item, index) => {
            const marker = block.ordered ? `${index + 1}.` : "-";
            return `${marker} ${item.label ? `**${item.label}:** ` : ""}${item.text}`;
          })
          .join("\n");
      }
      // A paragraph that would read as Markdown syntax gets escaped.
      return /^(#|[-*+]\s|\d+[.)]\s)/.test(block.text) ? `\\${block.text}` : block.text;
    })
    .join("\n\n");
}

/* ---------- Image sizes (JPEG, PNG, WebP, GIF) ---------- */

export async function imageSize(file) {
  const handle = await fs.open(file, "r");
  try {
    const { buffer, bytesRead } = await handle.read(Buffer.alloc(256 * 1024), 0, 256 * 1024, 0);
    const b = buffer.subarray(0, bytesRead);
    if (b[0] === 0x89 && b.toString("ascii", 1, 4) === "PNG") return [b.readUInt32BE(16), b.readUInt32BE(20)];
    if (b.toString("ascii", 0, 3) === "GIF") return [b.readUInt16LE(6), b.readUInt16LE(8)];
    if (b.toString("ascii", 0, 4) === "RIFF" && b.toString("ascii", 8, 12) === "WEBP") {
      const chunk = b.toString("ascii", 12, 16);
      if (chunk === "VP8X") return [1 + b.readUIntLE(24, 3), 1 + b.readUIntLE(27, 3)];
      if (chunk === "VP8 ") return [b.readUInt16LE(26) & 0x3fff, b.readUInt16LE(28) & 0x3fff];
      if (chunk === "VP8L") {
        const bits = b.readUInt32LE(21);
        return [1 + (bits & 0x3fff), 1 + ((bits >> 14) & 0x3fff)];
      }
    }
    if (b[0] === 0xff && b[1] === 0xd8) {
      let offset = 2;
      while (offset + 9 < b.length) {
        if (b[offset] !== 0xff) { offset++; continue; }
        const marker = b[offset + 1];
        const length = b.readUInt16BE(offset + 2);
        if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
          return [b.readUInt16BE(offset + 7), b.readUInt16BE(offset + 5)];
        }
        offset += 2 + length;
      }
    }
  } finally {
    await handle.close();
  }
  return null;
}

/* ---------- Checks ---------- */

async function readJson(file) {
  try {
    return JSON.parse(await fs.readFile(file, "utf8"));
  } catch (error) {
    problem(file, `can't be read (${error.message})`);
    return null;
  }
}

const requireText = (file, data, keys) => {
  for (const key of keys) {
    if (typeof data[key] !== "string" || !data[key].trim()) problem(file, `"${key}" is empty`);
  }
};

async function checkImage(file, src, what) {
  if (typeof src !== "string" || !src.startsWith("/")) {
    problem(file, `${what}: "${src}" isn't a site image path (should start with /images/)`);
    return null;
  }
  const local = path.join(ROOT, "public", decodeURIComponent(src.split(/[?#]/)[0]));
  try {
    return await imageSize(local);
  } catch {
    problem(file, `${what}: ${src} doesn't exist in public/`);
    return null;
  }
}

async function readFolder(folder) {
  const dir = path.join(ROOT, "content", folder);
  const names = (await fs.readdir(dir)).filter((name) => name.endsWith(".json")).sort();
  const entries = [];
  for (const name of names) {
    const file = path.join(dir, name);
    const data = await readJson(file);
    if (data) entries.push({ file, data });
  }
  return entries;
}

const byOrder = (a, b) =>
  (a.data.order ?? 999) - (b.data.order ?? 999) || a.data.slug.localeCompare(b.data.slug);

async function buildServices() {
  const services = [];
  for (const { file, data } of (await readFolder("services")).sort(byOrder)) {
    requireText(file, data, ["slug", "name", "summary", "heading", "metaTitle", "metaDescription", "intro", "image", "imageAlt", "banner"]);
    if (!SLUG.test(data.slug ?? "")) problem(file, `slug "${data.slug}" must be lowercase words joined by hyphens`);
    if (!SERVICE_ICONS.includes(data.icon)) problem(file, `icon "${data.icon}" isn't one of: ${SERVICE_ICONS.join(", ")}`);
    if (!SERVICE_GROUPS.includes(data.group)) problem(file, `group "${data.group}" isn't one of: ${SERVICE_GROUPS.join(", ")}`);
    for (const logo of data.logos ?? []) if (!LOGOS.includes(logo)) problem(file, `logo "${logo}" isn't one of: ${LOGOS.join(", ")}`);
    if (!Array.isArray(data.sections) || !data.sections.length) problem(file, "needs at least one section");
    for (const [index, section] of (data.sections ?? []).entries()) {
      if (!section.title || !section.body) problem(file, `section ${index + 1} needs a title and text`);
    }
    await checkImage(file, data.image, "hero image");
    const gallery = [];
    for (const [index, photo] of (data.gallery ?? []).entries()) {
      if (!photo?.alt?.trim()) problem(file, `shop photo ${index + 1} needs alt text`);
      const size = await checkImage(file, photo?.src, `shop photo ${index + 1}`);
      gallery.push({
        src: photo.src,
        alt: photo.alt,
        ...(size ? { width: size[0], height: size[1] } : {}),
        ...(photo.position ? { position: photo.position } : {}),
      });
    }
    const { order, gallery: _gallery, logos, ...rest } = data;
    services.push({
      ...rest,
      imagePosition: data.imagePosition || "center 50%",
      ...(logos?.length ? { logos } : {}),
      ...(gallery.length ? { gallery } : {}),
    });
  }
  return services;
}

async function buildArticles(serviceSlugs) {
  const articles = [];
  for (const { file, data } of (await readFolder("articles")).sort(byOrder)) {
    requireText(file, data, ["slug", "title", "category"]);
    if (!SLUG.test(data.slug ?? "")) problem(file, `slug "${data.slug}" must be lowercase words joined by hyphens`);
    if (data.date && !DATE.test(data.date)) problem(file, `date "${data.date}" must look like 2026-12-31`);
    if (data.image) await checkImage(file, data.image, "image");
    const { order, body, ...rest } = data;
    const blocks = markdownToBlocks(body);
    // Drop empty optional fields the editor may save as "".
    const clean = Object.fromEntries(
      Object.entries(rest).filter(([, value]) => value !== "" && value !== null && !(Array.isArray(value) && !value.length)),
    );
    articles.push({ ...clean, ...(blocks.length ? { body: blocks } : {}) });
  }
  const slugs = new Set(articles.map((article) => article.slug));
  for (const article of articles) {
    for (const related of article.related ?? []) {
      if (!slugs.has(related)) problems.push(`content/articles/${article.slug}.json: related article "${related}" doesn't exist`);
    }
    if (article.root && serviceSlugs.has(article.slug)) problems.push(`content/articles/${article.slug}.json: same address as a service page`);
  }
  return articles;
}

async function buildVehicles() {
  const vehicles = [];
  for (const { file, data } of (await readFolder("vehicles")).sort(byOrder)) {
    requireText(file, data, ["slug", "name", "heading", "metaTitle", "metaDescription", "intro", "image", "imageAlt", "banner"]);
    if (!SLUG.test(data.slug ?? "")) problem(file, `slug "${data.slug}" must be lowercase words joined by hyphens`);
    const models = (data.models ?? []).map((model) => String(model).trim()).filter(Boolean);
    if (!models.length) problem(file, "needs at least one model (shown on the Vehicles page)");
    if (!Array.isArray(data.sections) || !data.sections.length) problem(file, "needs at least one section");
    for (const [index, section] of (data.sections ?? []).entries()) {
      if (!section?.title || !section?.body) problem(file, `section ${index + 1} needs a title and text`);
    }
    await checkImage(file, data.image, "photo");
    const { order, ...rest } = data;
    vehicles.push({ ...rest, models, imagePosition: data.imagePosition || "center 50%" });
  }
  return vehicles;
}

async function buildPages(couponCodes) {
  const pages = [];
  for (const { file, data } of await readFolder("pages")) {
    requireText(file, data, ["slug", "title", "intro"]);
    if (!["promotions", "root"].includes(data.location)) problem(file, `location "${data.location}" must be promotions or root`);
    if (!PAGE_SLUG.test(data.slug ?? "")) problem(file, `address "${data.slug}" must be lowercase letters and numbers, joined by - or _`);
    if (data.image) await checkImage(file, data.image, "photo");
    else problem(file, "needs a photo for the top of the page");
    for (const code of data.coupons ?? []) {
      // A deleted coupon just disappears from the page (it then says the offer
      // has ended), so deleting coupons in the admin never blocks a deploy.
      if (!couponCodes.has(code.trim().toUpperCase())) warn(file, `coupon ${code} no longer exists, so the page shows "This offer has ended". Edit or delete the page in admin → Pages.`);
    }
    for (const [index, section] of (data.sections ?? []).entries()) {
      if (!section?.title || !section?.body) problem(file, `section ${index + 1} needs a title and text`);
    }
    if (data.buttonLink && !/^(\/|https?:\/\/|tel:|mailto:)/.test(data.buttonLink)) problem(file, `button link "${data.buttonLink}" must start with /, https://, tel: or mailto:`);
    const path = data.location === "root" ? `/${data.slug}/` : `/promotions/${data.slug}/`;
    pages.push({
      ...data,
      path,
      coupons: data.coupons ?? [],
      sections: data.sections ?? [],
      imagePosition: data.imagePosition || "center 50%",
      hideFromSearch: Boolean(data.hideFromSearch),
      file: path,
    });
  }
  return pages.sort((a, b) => a.path.localeCompare(b.path)).map(({ file, ...page }) => page);
}

async function buildLinks(takenPaths) {
  const links = [];
  const seen = new Map();
  for (const { file, data } of await readFolder("links")) {
    const from = String(data.from ?? "").trim().replace(/^\/+|\/+$/g, "");
    const to = String(data.to ?? "").trim();
    if (!LINK_PATH.test(from)) problem(file, `short link "${data.from}" may only use letters, numbers, - and _, with / between parts (e.g. promotions/brake_coupon)`);
    else if (RESERVED.test(from)) problem(file, `short link "${from}" would take over a system address`);
    else if (takenPaths.has(`/${from.toLowerCase()}/`)) problem(file, `short link /${from}/ is already a page on the site`);
    else if (seen.has(from.toLowerCase())) problem(file, `short link /${from}/ is set twice (also in ${seen.get(from.toLowerCase())})`);
    if (!/^(\/|https?:\/\/)[^\s$]*$/.test(to)) problem(file, `"forwards to" must start with / or https:// and contain no spaces`);
    seen.set(from.toLowerCase(), path.basename(file));
    links.push({ from, to, ...(data.note ? { note: data.note } : {}) });
  }
  return links.sort((a, b) => a.from.localeCompare(b.from));
}

async function checkBusiness() {
  const file = path.join(ROOT, "content", "business.json");
  const data = await readJson(file);
  if (!data) return;
  requireText(file, data, ["phone", "email", "inspectionLabel", "laborRate", "bookingUrl"]);
  if ((data.phone ?? "").replace(/\D/g, "").length !== 10) problem(file, `phone "${data.phone}" should be a 10-digit US number like (703) 212-0608`);
  for (const [index, row] of (data.hours ?? []).entries()) {
    if (!row.days || !row.short || !row.dayOfWeek?.length) problem(file, `hours row ${index + 1} needs days, a short label and weekdays`);
    if (!row.closed && (!TIME.test(row.opens ?? "") || !TIME.test(row.closes ?? ""))) {
      problem(file, `hours row ${index + 1}: opening and closing times must look like 08:00 and 18:00 (24-hour)`);
    }
  }
  if (!(data.googleRating?.rating > 0 && data.googleRating.rating <= 5)) problem(file, "Google rating must be between 0 and 5");
  if (!(data.googleRating?.reviewCount > 0)) problem(file, "Google review count must be a number above 0");
}

async function checkCoupons() {
  const file = path.join(ROOT, "public", "coupon-offers.json");
  const data = await readJson(file);
  if (!data) return [];
  const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  for (const key of ["senderEmail", "shopCopyEmail"]) {
    if (!EMAIL.test(data[key] ?? "")) problem(file, `${key} "${data[key] ?? ""}" isn't an email address`);
  }
  const codes = new Set();
  for (const [index, coupon] of (data.coupons ?? []).entries()) {
    const where = `coupon ${index + 1} (${coupon.title ?? "untitled"})`;
    for (const key of ["id", "code", "group", "value", "title", "label", "detail", "terms", "booking", "bookingUrl"]) {
      if (!String(coupon[key] ?? "").trim()) problem(file, `${where}: "${key}" is empty`);
    }
    if (!["winter", "winter-driving", "evergreen"].includes(coupon.group)) problem(file, `${where}: unknown group "${coupon.group}"`);
    if (codes.has(coupon.code)) problem(file, `${where}: promo code ${coupon.code} is used twice`);
    codes.add(coupon.code);
  }
  return data.coupons ?? [];
}

/* ---------- sitemap.xml, robots.txt, llms.txt ---------- */

const xml = (text) => String(text).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
// Plain text for llms.txt: "[link](/path/)" and "**bold**" become plain words.
const plain = (text) => String(text ?? "").replace(/\[([^\]]+)\]\([^)]*\)/g, "$1").replace(/\*\*/g, "").trim();
// SiteGround serves .txt files without a charset, so some readers would show
// "–" or "’" as garbage. robots.txt and llms.txt are kept to plain ASCII.
const ascii = (text) =>
  text
    .replace(/[\u2013\u2014]/g, "-")
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/\u2026/g, "...")
    .replace(/\u00A0/g, " ")
    .normalize("NFKD")
    .replace(/[^\x00-\x7F]/g, "");
const clock = (time) => {
  const [hours, minutes] = time.split(":").map(Number);
  return `${hours % 12 || 12}:${String(minutes).padStart(2, "0")} ${hours < 12 ? "AM" : "PM"}`;
};

async function writeSeoFiles({ services, articles, vehicles, pages, pagePaths }) {
  const pub = path.join(ROOT, "public");

  const urls = pagePaths.map(({ path: p, lastModified }) =>
    `  <url>\n    <loc>${xml(SITE + p)}</loc>\n${lastModified ? `    <lastmod>${lastModified}</lastmod>\n` : ""}  </url>`);
  // Written as sitemap-pages.xml and served at /sitemap.xml by public/.htaccess:
  // SiteGround serves real files without running .htaccess, so a real
  // sitemap.xml couldn't forward www.dukeautorepair.com/sitemap.xml.
  await fs.rm(path.join(pub, "sitemap.xml"), { force: true });
  await fs.writeFile(path.join(pub, "sitemap-pages.xml"),
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`);

  await fs.writeFile(path.join(pub, "robots.txt"), [
    "# dukeautorepair.com: every page may be crawled. Generated by scripts/build-content.mjs.",
    "User-agent: *",
    "Allow: /",
    // The email scripts aren't pages.
    "Disallow: /send-quote.php",
    "Disallow: /send-coupons.php",
    // SiteGround adds "Crawl-delay: 10" unless robots.txt sets its own value;
    // 1 second is the lowest it allows. (Google ignores Crawl-delay; Bing
    // and others follow it, so 10 would slow them down.)
    "Crawl-delay: 1",
    "",
    `Sitemap: ${SITE}/sitemap.xml`,
    "",
  ].join("\n"));

  const business = JSON.parse(await fs.readFile(path.join(ROOT, "content", "business.json"), "utf8"));
  const hours = business.hours.map((row) => `${row.days}: ${row.closed ? "Closed" : `${clock(row.opens)} – ${clock(row.closes)}`}`).join("; ");
  const published = articles.filter((a) => a.body && a.subheading && a.image && a.date);
  const line = (title, href, about) => `- [${plain(title)}](${SITE}${href})${about ? `: ${plain(about)}` : ""}`;
  const llms = [
    "# Duke Auto Repair & Service",
    "",
    "> Independent, ASE-certified auto repair shop at 5220 Duke St, Alexandria, VA 22304, serving Alexandria and Northern Virginia: maintenance, repairs, diagnostics, and Virginia safety and emissions inspections for domestic, Asian and European vehicles.",
    "",
    `- Phone: ${business.phone}`,
    `- Email: ${business.email}`,
    `- Hours: ${hours}`,
    `- Book online: ${business.bookingUrl}`,
    `- Warranty: ${business.warranty?.long ?? ""}`,
    `- Google rating: ${business.googleRating.rating} from ${Math.floor(business.googleRating.reviewCount / 10) * 10}+ reviews`,
    // Same awards as the trust badges (components/trust-badges.tsx).
    "- Recognition: CARFAX Top-Rated Service Center 2022-2025; BusinessRate Best of 2025 Winner",
    "",
    "## Main pages",
    "",
    line("About Duke Auto Repair", "/about-us/", "the shop, team and history"),
    line("All services", "/services/"),
    line("Vehicles we service", "/vehicles/"),
    line("Coupons and offers", "/promotions/"),
    line("Customer reviews", "/reviews/"),
    line("Contact and directions", "/contact/"),
    line("Request a quote", "/quote/"),
    "",
    "## Services",
    "",
    ...services.map((svc) => line(svc.name, `/${svc.slug}/`, svc.summary)),
    "",
    "## Vehicles",
    "",
    ...vehicles.map((v) => line(`${v.name} repair`, `/${v.slug}/`, v.models.join(", "))),
    ...(pages.some((p) => !p.hideFromSearch) ? ["", "## Offers and other pages", "", ...pages.filter((p) => !p.hideFromSearch).map((p) => line(p.title, p.path))] : []),
    ...(published.length ? ["", "## Car Tips", "", ...published.map((a) => line(a.title, a.root ? `/${a.slug}/` : `/car-tips/${a.slug}/`, a.subheading))] : []),
    "",
  ].join("\n");
  await fs.writeFile(path.join(pub, "llms.txt"), ascii(llms));
}

export async function buildContent() {
  problems.length = 0;
  warnings.length = 0;
  const services = await buildServices();
  const serviceSlugs = new Set();
  for (const service of services) {
    if (serviceSlugs.has(service.slug)) problems.push(`two service pages use the address /${service.slug}/`);
    serviceSlugs.add(service.slug);
  }
  const articles = await buildArticles(serviceSlugs);
  const vehicles = await buildVehicles();
  // Service, vehicle and root-level article pages share the site root.
  const rootPages = new Map(services.map((service) => [service.slug, "service page"]));
  for (const article of articles.filter((item) => item.root)) rootPages.set(article.slug, "article");
  for (const vehicle of vehicles) {
    if (rootPages.has(vehicle.slug)) problems.push(`Vehicle "${vehicle.name}": the address /${vehicle.slug}/ is already used by a ${rootPages.get(vehicle.slug)}`);
    rootPages.set(vehicle.slug, "vehicle page");
  }
  await checkBusiness();
  const coupons = await checkCoupons();
  const pages = await buildPages(new Set(coupons.map((coupon) => coupon.code)));
  // Every address that is a page, for clash checks and the sitemap.
  const published = articles.filter((a) => a.body && a.subheading && a.image && a.date);
  const pagePaths = [
    ...FIXED_PAGES.map((p) => ({ path: p })),
    ...services.map((s) => ({ path: `/${s.slug}/` })),
    ...vehicles.map((v) => ({ path: `/${v.slug}/` })),
    ...published.map((a) => ({ path: a.root ? `/${a.slug}/` : `/car-tips/${a.slug}/`, lastModified: a.date })),
    ...pages.filter((p) => !p.hideFromSearch).map((p) => ({ path: p.path })),
  ];
  const taken = new Set([...pagePaths.map((p) => p.path), ...pages.map((p) => p.path), "/thank-you-coupons/"].map((p) => p.toLowerCase()));
  for (const page of pages.filter((p) => p.location === "root")) {
    if (rootPages.has(page.slug)) problems.push(`Page "${page.title}": the address ${page.path} is already used by a ${rootPages.get(page.slug)}`);
    rootPages.set(page.slug, "page");
  }
  const promoSeen = new Set();
  for (const page of pages) {
    if (promoSeen.has(page.path)) problems.push(`Two pages use the address ${page.path}`);
    promoSeen.add(page.path);
  }
  const links = await buildLinks(taken);
  return { services, articles, vehicles, pages, links, pagePaths, problems: [...problems], warnings: [...warnings] };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const { services, articles, vehicles, pages, links, pagePaths, problems: found, warnings: notes } = await buildContent();
  for (const message of notes) {
    console.warn(`Note: ${message}`);
    // Shows as a yellow note on the GitHub Actions run.
    if (process.env.GITHUB_ACTIONS) console.log(`::warning::${message}`);
  }
  if (found.length) {
    console.error(`\nContent check failed (${found.length} problem${found.length > 1 ? "s" : ""}):`);
    for (const message of found) console.error(`  - ${message}`);
    console.error("\nFix these in the admin (or the files above), then build again.\n");
    process.exit(1);
  }
  await fs.mkdir(OUT, { recursive: true });
  await fs.writeFile(path.join(OUT, "services.json"), JSON.stringify(services, null, 2) + "\n");
  await fs.writeFile(path.join(OUT, "articles.json"), JSON.stringify(articles, null, 2) + "\n");
  await fs.writeFile(path.join(OUT, "vehicles.json"), JSON.stringify(vehicles, null, 2) + "\n");
  await fs.writeFile(path.join(OUT, "pages.json"), JSON.stringify(pages, null, 2) + "\n");
  await fs.writeFile(path.join(OUT, "links.json"), JSON.stringify(links, null, 2) + "\n");
  await writeSeoFiles({ services, articles, vehicles, pages, pagePaths });
  console.log(`Content OK: ${services.length} service pages, ${articles.length} articles, ${vehicles.length} vehicles, ${pages.length} added pages, ${links.length} short links.`);
}
