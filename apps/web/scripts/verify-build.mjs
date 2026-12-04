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
