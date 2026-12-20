// Stops design values that bypass tokens.css.
//
// tokens.css is the only source of design values. Tailwind gets them through an
// `@theme inline` block whose variables point at the tokens, with the default theme
// turned off (`--*: initial`). Tailwind still accepts arbitrary values like `p-[13px]`,
// `bg-[#f0f]` or `bg-(--x)`, so this script fails when it finds one, and when an
// @theme block holds anything other than references to the tokens.
//
// Usage: node scripts/check-design-tokens.mjs [folder ...]
// Without folders it checks the frontend folders from frontend.md that exist.
//
// A line that really needs an arbitrary value (never a color, spacing, size, radius,
// shadow, font or breakpoint, those go into tokens.css) carries a comment with a
// reason, like `/* tokens-ok: third-party widget needs exact height */`.
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';

const DEFAULT_ROOTS = ['apps/web', 'apps/site', 'packages/ui', 'client', 'web', 'frontend', 'site'];
const CODE = /\.(tsx?|jsx?|html|css|astro)$/i;
const TOKEN_PREFIX = '--ds-';

// Arbitrary variants that select an element, not a design value, like
// data-[state=open]: or group-has-[input:checked]:. min-[…] and max-[…] are
// arbitrary breakpoints and stay forbidden.
const SELECTOR_VARIANT = /(^|-)(data|aria|has|not|in|supports|group|peer|nth|nth-last|nth-of-type|nth-last-of-type)$/;

const roots = process.argv.slice(2).length > 0 ? process.argv.slice(2) : DEFAULT_ROOTS.filter((root) => existsSync(root));
if (roots.length === 0) {
  console.log('No frontend folder found, nothing to check.');
  process.exit(0);
}

const files = execFileSync('git', ['ls-files', '-z', '--', ...roots], { encoding: 'utf8' })
  .split(String.fromCharCode(0))
  .filter((file) => file && CODE.test(file));

const problems = [];
const report = (file, line, message) => problems.push(`${file}:${line}: ${message}`);

// --- Arbitrary values in class names ---------------------------------------------

function arbitraryValues(line) {
  const found = [];
  // Split into candidate class names: whitespace, quotes, backticks and braces separate them.
  for (const token of line.split(/[\s"'`{}]+/)) {
    if (!token.includes('[') && !token.includes('(')) continue;
    if (isArbitrary(token)) found.push(token);
  }
  return found;
}

function isArbitrary(token) {
  // Arbitrary property at the start of a class or after a variant: [mask-type:luminance]
  if (/(?:^|:)!?\[[a-z][a-z-]*:[^\s\]]+\]/.test(token)) return true;

  // Arbitrary value or variant: p-[13px], bg-[#f0f], max-[600px]:, data-[state=open]:
  // An arbitrary selector variant, like [&>li]:mt-2, has no prefix and is allowed.
  for (const [, prefix, variant] of token.matchAll(/([a-z0-9-]*)-\[[^\s\]]*\]((?:\/[\w-]+)?:)?/g)) {
    if (!(variant && SELECTOR_VARIANT.test(prefix))) return true;
  }

  // Variable shorthand: bg-(--x), bg-(color:--x)
  if (/[a-z0-9]-\((?:[a-z-]+:)?--[\w-]+\)/.test(token)) return true;

  // Arbitrary modifier: bg-accent/[0.37], text-sm/[17px], bg-accent/(--x).
  // Only after a class character, so regex literals like /[a-z]+/ are left alone.
  return /[a-z0-9]\/(\[[^\s\]]+\]|\(--[\w-]+\))/.test(token);
}

// --- @theme blocks ---------------------------------------------------------------

const tokenNames = new Set();
const themeReferences = [];

function checkTheme(file, original) {
  // Blank out comments but keep line breaks, so line numbers stay right.
  const text = original.replace(/\/\*[\s\S]*?\*\//g, (comment) => comment.replace(/[^\n]/g, ' '));
  const lineAt = (index) => text.slice(0, index).split('\n').length;

  for (const match of text.matchAll(new RegExp(`(${TOKEN_PREFIX}[\\w-]+)\\s*:`, 'g'))) tokenNames.add(match[1]);

  for (const block of text.matchAll(/@theme\b([^{]*)\{([^}]*)\}/g)) {
    const [whole, options, body] = block;
    const line = lineAt(block.index);
    const bodyStart = block.index + whole.indexOf('{') + 1;
    if (!/\binline\b/.test(options)) {
      report(file, line, '@theme must be "@theme inline", so utilities read the token where they are used (dark mode and other overrides keep working)');
    }
    if (!/--\*\s*:\s*initial\s*;/.test(body)) {
      report(file, line, '@theme must contain "--*: initial;" so Tailwind\'s default palette and scales are off');
    }
    // Each declaration on its own, also when several share a line.
    for (const declaration of body.matchAll(/(--[\w*-]+)\s*:\s*([^;]+);/g)) {
      const [, name, rawValue] = declaration;
      const value = rawValue.trim();
      const where = lineAt(bodyStart + declaration.index);
      if (name === '--*') continue;
      // Media queries cannot read CSS variables, so breakpoints are the one literal.
      if (name.startsWith('--breakpoint-')) continue;
      const reference = new RegExp(`^var\\((${TOKEN_PREFIX}[\\w-]+)\\)$`).exec(value);
      if (!reference) {
        report(file, where, `${name}: ${value} must point at a token in tokens.css, like var(${TOKEN_PREFIX}…)`);
        continue;
      }
      themeReferences.push({ file, line: where, token: reference[1] });
    }
  }
}

// --- Run -------------------------------------------------------------------------

for (const file of files) {
  const text = readFileSync(file, 'utf8');
  if (file.endsWith('.css')) checkTheme(file, text);
  text.split('\n').forEach((line, index) => {
    if (/tokens-ok:\s*\S/.test(line)) return;
    for (const value of arbitraryValues(line)) {
      report(file, index + 1, `arbitrary value in "${value}". Use a class from the theme, or add the value to tokens.css and map it in @theme`);
    }
  });
}

for (const { file, line, token } of themeReferences) {
  if (!tokenNames.has(token)) report(file, line, `${token} is not defined in any CSS file under ${roots.join(', ')}`);
}

if (problems.length > 0) {
  console.error(problems.join('\n'));
  console.error(`\nFound ${problems.length} design value(s) outside tokens.css.`);
  process.exit(1);
}
console.log(`Design tokens OK in ${files.length} files.`);
