// Fails if a tracked file contains invisible or bidirectional Unicode characters.
// They can make code look different from what it actually does ("Trojan Source").
// Write them as escapes instead, for example String.fromCodePoint(0x202e).
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';

const SUSPICIOUS = [
  [0x00a0, 0x00a0, 'no-break space'],
  [0x00ad, 0x00ad, 'soft hyphen'],
  [0x061c, 0x061c, 'bidi mark'],
  [0x200b, 0x200f, 'zero-width or bidi mark'],
  [0x202a, 0x202e, 'bidi control'],
  [0x2060, 0x2064, 'invisible operator'],
  [0x2066, 0x2069, 'bidi isolate'],
  [0xfeff, 0xfeff, 'byte order mark'],
];

const BINARY = /\.(png|jpe?g|gif|webp|avif|ico|woff2?|pdf)$/i;

const files = execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8' })
  .split(String.fromCharCode(0))
  .filter((file) => file && !BINARY.test(file));

let problems = 0;
for (const file of files) {
  const lines = readFileSync(file, 'utf8').split('\n');
  lines.forEach((line, index) => {
    for (const character of line) {
      const code = character.codePointAt(0) ?? 0;
      const match = SUSPICIOUS.find(([from, to]) => code >= from && code <= to);
      if (match) {
        problems++;
        const hex = code.toString(16).toUpperCase().padStart(4, '0');
        console.error(`${file}:${index + 1}: ${match[2]} (U+${hex})`);
      }
    }
  });
}

if (problems > 0) {
  console.error(`\nFound ${problems} hidden Unicode character(s). Use escapes instead.`);
  process.exit(1);
}
console.log(`No hidden Unicode characters in ${files.length} files.`);
