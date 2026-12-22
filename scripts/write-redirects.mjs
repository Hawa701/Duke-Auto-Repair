// Adds the admin's short links (content/links, via lib/generated/links.json)
// to out/.htaccess as 301 redirects. Runs after `next build`.
import fs from "node:fs/promises";
import path from "node:path";

const ROOT = path.resolve(import.meta.dirname, "..");
const htaccess = path.join(ROOT, "out", ".htaccess");
const links = JSON.parse(await fs.readFile(path.join(ROOT, "lib", "generated", "links.json"), "utf8"));

const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
const rules = links.map(
  ({ from, to }) => `  RewriteRule ^${escape(from)}/?$ ${to.replace(/ /g, "%20")} [R=301,L,NC]`,
);
let text = await fs.readFile(htaccess, "utf8");
text = text.replace(/\n# BEGIN admin links[\s\S]*?# END admin links\n/, "\n");
if (rules.length) {
  text += `\n# BEGIN admin links (admin → Short links; written by scripts/write-redirects.mjs)\n<IfModule mod_rewrite.c>\n  RewriteEngine On\n${rules.join("\n")}\n</IfModule>\n# END admin links\n`;
}
await fs.writeFile(htaccess, text);
console.log(`Short links: ${rules.length} written to out/.htaccess`);
