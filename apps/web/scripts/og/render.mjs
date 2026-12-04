// Renderar scripts/og/og.html till public/og.png med en lokalt installerad Edge eller Chrome (headless).
import { execFileSync } from "node:child_process";
import { existsSync } from "node:fs";
import { fileURLToPath, pathToFileURL } from "node:url";

const candidates = [
  process.env.BROWSER,
  "C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe",
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "/usr/bin/google-chrome",
  "/usr/bin/chromium",
].filter(Boolean);
const browser = candidates.find((path) => existsSync(path));
if (!browser)
  throw new Error("Hittar ingen Edge eller Chrome. Ange sökvägen i BROWSER.");

const html = pathToFileURL(
  fileURLToPath(new URL("og.html", import.meta.url)),
).href;
const out = fileURLToPath(new URL("../../public/og.png", import.meta.url));
execFileSync(browser, [
  "--headless",
  "--disable-gpu",
  "--hide-scrollbars",
  "--allow-file-access-from-files",
  "--window-size=1200,630",
  `--screenshot=${out}`,
  html,
]);
console.log(`Skrev ${out}`);
