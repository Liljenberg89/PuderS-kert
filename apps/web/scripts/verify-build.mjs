// Kontrollerar det förrenderade bygget: sidorna finns med innehåll, och zod är inte med i klientbunten.
import { readdirSync, readFileSync, existsSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const client = fileURLToPath(new URL("../build/client/", import.meta.url));
const failures = [];

function expectPage(route, ...texts) {
  const file = path.join(client, route, "index.html");
  if (!existsSync(file))
    return failures.push(`saknas: ${path.relative(client, file)}`);
  const html = readFileSync(file, "utf8");
  for (const text of texts)
    if (!html.includes(text)) failures.push(`${route || "/"} saknar "${text}"`);
}

expectPage("", "<title>PuderSäkert", "Åre", "Chamonix", 'lang="sv"');
expectPage("404", "Sidan finns inte");
expectPage("om", "Om datan", "CC BY 4.0", "Copernicus");
expectPage("skidort/are", "<h1>Åre</h1>", "Mäthöjd");

// 42 indexerbara sidor (start, om, 40 orter) med unika titlar. Ortsidorna har JSON-LD.
function pageFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return entry.name === "404" ? [] : pageFiles(full);
    return entry.name === "index.html" ? [full] : [];
  });
}
const pages = pageFiles(client);
if (pages.length !== 42)
  failures.push(`${pages.length} förrenderade sidor, väntade 42`);
const titles = pages.map(
  (file) => /<title>([^<]*)<\/title>/.exec(readFileSync(file, "utf8"))?.[1],
);
if (new Set(titles).size !== pages.length || titles.includes(undefined))
  failures.push("titlarna är inte unika");
for (const file of pages.filter((f) =>
  f.includes(`${path.sep}skidort${path.sep}`),
)) {
  const html = readFileSync(file, "utf8");
  if (!html.includes('"@type":"SkiResort"'))
    failures.push(`JSON-LD saknas: ${path.relative(client, file)}`);
}
const sitemap = path.join(client, "sitemap.xml");
const locs = existsSync(sitemap)
  ? (readFileSync(sitemap, "utf8").match(/<loc>/g) ?? []).length
  : 0;
if (locs !== 42) failures.push(`sitemap.xml har ${locs} URL:er, väntade 42`);
for (const file of ["robots.txt", "og.png", "favicon.svg"]) {
  if (!existsSync(path.join(client, file))) failures.push(`saknas: ${file}`);
}

function jsFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return jsFiles(full);
    return entry.name.endsWith(".js") ? [full] : [];
  });
}
for (const file of jsFiles(client)) {
  if (/\$?Zod(Error|Type|Object)\b/.test(readFileSync(file, "utf8"))) {
    failures.push(`zod finns i klientbunten: ${path.relative(client, file)}`);
  }
}

if (failures.length > 0) {
  console.error(`Bygget är inte godkänt:\n- ${failures.join("\n- ")}`);
  process.exit(1);
}
console.log(
  "Bygget är godkänt: sidorna är förrenderade och zod ingår inte i klientbunten.",
);
