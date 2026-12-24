// Adds the admin's short links (content/links, via lib/generated/links.json)
// to out/.htaccess as 301 redirects. Runs after `next build`.
import fs from "node:fs/promises";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const htaccess = path.join(ROOT, "out", ".htaccess");
const links = JSON.parse(await fs.readFile(path.join(ROOT, "lib", "generated", "links.json"), "utf8"));

const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
// Links inside the site go straight to the main address (one redirect, not two).
const target = (to) => (to.startsWith("/") ? `https://dukeautorepair.com${to}` : to).replace(/ /g, "%20");
const rules = links.map(({ from, to }) => `  RewriteRule ^${escape(from)}/?$ ${target(to)} [R=301,L,NC]`);
const MARKER = "  # ADMIN LINKS";
let text = await fs.readFile(htaccess, "utf8");
if (!text.includes(MARKER)) throw new Error(`out/.htaccess has no "${MARKER.trim()}" line to put the short links at`);
text = text.replace(MARKER, rules.length ? rules.join("\n") : "  # (none yet)");
await fs.writeFile(htaccess, text);
console.log(`Short links: ${rules.length} written to out/.htaccess`);
