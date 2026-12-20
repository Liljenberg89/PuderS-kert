#!/usr/bin/env node
// Tar skärmdumpar av sidor i flera bredder och färgscheman och kör en axe-kontroll av tillgängligheten.
// Används av /check-ui. Kräver att appen redan körs (t.ex. npm run dev) och att projektet har
// @playwright/test och @axe-core/playwright som dev-beroenden.
//
//   node .claude/skills/check-ui/check-ui.mjs --url http://localhost:5173 --path / --path /recept
//
// Flaggor:
//   --url <bas>        appens adress (standard http://localhost:5173)
//   --path <sökväg>    sida att kontrollera, kan anges flera gånger (standard /)
//   --widths <lista>   bredder i px, kommaseparerade (standard 360,768,1280)
//   --schemes <lista>  light, dark eller båda (standard light,dark)
//   --out <mapp>       var bilderna sparas (standard test-results/check-ui)
//   --storage <fil>    Playwright storageState (JSON) för sidor bakom inloggning
//   --no-axe           hoppa över tillgänglighetskontrollen
//
// Avslutningskod: 0 = inga axe-fynd eller sidfel, 2 = fynd finns (se rapporten), 1 = verktyget kunde inte köra.

import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";

// Skriver utan console, så att projektens lint-regler (no-console) inte fäller standardens filer.
const print = (text = "") => process.stdout.write(`${text}\n`);

function parseArgs(argv) {
  const opts = {
    url: "http://localhost:5173",
    paths: [],
    widths: [360, 768, 1280],
    schemes: ["light", "dark"],
    out: "test-results/check-ui",
    storage: undefined,
    axe: true,
  };
  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i];
    const next = () => {
      const value = argv[++i];
      if (value === undefined) throw new Error(`${arg} saknar värde`);
      return value;
    };
    if (arg === "--url") opts.url = next();
    else if (arg === "--path") opts.paths.push(next());
    else if (arg === "--widths") opts.widths = next().split(",").map((w) => Number.parseInt(w, 10));
    else if (arg === "--schemes") opts.schemes = next().split(",").map((s) => s.trim());
    else if (arg === "--out") opts.out = next();
    else if (arg === "--storage") opts.storage = next();
    else if (arg === "--no-axe") opts.axe = false;
    else throw new Error(`okänd flagga: ${arg}`);
  }
  if (opts.paths.length === 0) opts.paths.push("/");
  if (opts.widths.some((w) => !Number.isInteger(w) || w < 200 || w > 3840)) {
    throw new Error("--widths ska vara heltal mellan 200 och 3840");
  }
  if (opts.schemes.some((s) => s !== "light" && s !== "dark")) {
    throw new Error("--schemes accepterar bara light och dark");
  }
  const base = new URL(opts.url);
  if (!["localhost", "127.0.0.1", "[::1]"].includes(base.hostname) && !base.hostname.endsWith(".localhost")) {
    throw new Error(`--url ska peka på en lokal server, inte ${base.hostname}`);
  }
  return opts;
}

async function importOrExplain(name) {
  try {
    return await import(name);
  } catch {
    throw new Error(
      `${name} saknas. Installera det som dev-beroende i roten (via npm-vakten): npm install -D ${name}`,
    );
  }
}

async function launch(chromium) {
  try {
    return await chromium.launch();
  } catch (bundledError) {
    // Ingen nedladdad Chromium: försök med Chrome som redan finns på datorn.
    try {
      return await chromium.launch({ channel: "chrome" });
    } catch {
      throw new Error(
        "hittar ingen webbläsare. Kör `npx --no playwright install chromium` en gång, eller installera Chrome.\n" +
          String(bundledError.message ?? bundledError).split("\n")[0],
      );
    }
  }
}

function slug(p) {
  const s = p.replace(/^\/+|\/+$/g, "").replace(/[^a-zA-Z0-9-]+/g, "-");
  return s === "" ? "start" : s;
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  const { chromium } = await importOrExplain("@playwright/test");
  const AxeBuilder = opts.axe ? (await importOrExplain("@axe-core/playwright")).default : undefined;

  await mkdir(opts.out, { recursive: true });
  const browser = await launch(chromium);
  const report = { url: opts.url, pages: [] };
  let problems = 0;

  try {
    for (const p of opts.paths) {
      const target = new URL(p, opts.url).toString();
      const pageReport = { path: p, screenshots: [], consoleErrors: [], failedRequests: [], axe: [] };

      for (const scheme of opts.schemes) {
        for (const width of opts.widths) {
          const context = await browser.newContext({
            viewport: { width, height: 900 },
            colorScheme: scheme,
            reducedMotion: "reduce",
            storageState: opts.storage,
          });
          const page = await context.newPage();
          page.on("console", (msg) => {
            if (msg.type() === "error") pageReport.consoleErrors.push(`${scheme} ${width}px: ${msg.text()}`);
          });
          page.on("pageerror", (err) => pageReport.consoleErrors.push(`${scheme} ${width}px: ${err.message}`));
          page.on("response", (res) => {
            if (res.status() >= 400) pageReport.failedRequests.push(`${res.status()} ${res.url()}`);
          });

          const response = await page.goto(target, { waitUntil: "networkidle" });
          if (!response || response.status() >= 400) {
            pageReport.failedRequests.push(`${response?.status() ?? "inget svar"} ${target}`);
          }

          // Horisontell scroll är nästan alltid ett layoutfel.
          // Som sträng, så att projektens lint (no-undef för document) inte fäller filen.
          const overflow = await page.evaluate(
            "document.documentElement.scrollWidth - document.documentElement.clientWidth",
          );
          if (overflow > 1) pageReport.consoleErrors.push(`${scheme} ${width}px: horisontell scroll (${overflow}px för bred)`);

          const file = path.join(opts.out, `${slug(p)}-${width}-${scheme}.png`);
          await page.screenshot({ path: file, fullPage: true });
          pageReport.screenshots.push(file);

          // axe en gång per färgschema, i den största bredden.
          if (AxeBuilder && width === Math.max(...opts.widths)) {
            const result = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze();
            for (const v of result.violations) {
              pageReport.axe.push({
                scheme,
                id: v.id,
                impact: v.impact,
                help: v.help,
                nodes: v.nodes.slice(0, 5).map((n) => n.target.join(" ")),
              });
            }
          }
          await context.close();
        }
      }

      pageReport.failedRequests = [...new Set(pageReport.failedRequests)];
      pageReport.consoleErrors = [...new Set(pageReport.consoleErrors)];
      problems += pageReport.consoleErrors.length + pageReport.failedRequests.length + pageReport.axe.length;
      report.pages.push(pageReport);
    }
  } finally {
    await browser.close();
  }

  await writeFile(path.join(opts.out, "rapport.json"), JSON.stringify(report, null, 2));
  for (const p of report.pages) {
    print(`\n## ${p.path}`);
    print(`Skärmdumpar:\n${p.screenshots.map((s) => `  ${s}`).join("\n")}`);
    if (p.consoleErrors.length) print(`Fel i sidan:\n${p.consoleErrors.map((e) => `  ${e}`).join("\n")}`);
    if (p.failedRequests.length) print(`Misslyckade anrop:\n${p.failedRequests.map((e) => `  ${e}`).join("\n")}`);
    if (p.axe.length) {
      print("Tillgänglighet (axe):");
      for (const v of p.axe) print(`  [${v.impact}] ${v.id} (${v.scheme}): ${v.help}\n    ${v.nodes.join("\n    ")}`);
    }
    if (!p.consoleErrors.length && !p.failedRequests.length && !p.axe.length) print("Inga fynd.");
  }
  print(`\nRapport: ${path.join(opts.out, "rapport.json")}`);
  process.exit(problems > 0 ? 2 : 0);
}

main().catch((err) => {
  process.stderr.write(`check-ui: ${err.message ?? err}\n`);
  process.exit(1);
});
