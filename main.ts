// PalindromeSpan reports, for each line, the length of its longest palindromic substring.
//
// The grader places a single case file at /input/<id>.in and expects the
// answers at /output/<id>.out (MAKEFUN_INPUT_DIR / MAKEFUN_OUTPUT_DIR point
// at those folders when set). Input lines are printable ASCII, each ending
// in LF, so a character is one byte and the scan runs directly on the file
// bytes. Characters compare exactly as written: letter case, spaces and
// punctuation all count, and an empty line answers 0.
//
// Manacher's algorithm finds every maximal palindromic radius in linear
// time, which keeps 5,000-character lines of one repeated character fast
// where expanding around every centre would be quadratic. Odd and even
// radii are computed in two passes (d1 and d2), so no separator or sentinel
// characters are needed and input bytes such as ^, # or $ cannot collide
// with algorithm markers.

import { readdirSync, readFileSync, writeFileSync, mkdirSync, existsSync } from "node:fs";
import { join } from "node:path";

// Longest palindromic substring length within bytes[start..end).
function longestPalindrome(bytes: Uint8Array, start: number, end: number): number {
  const n = end - start;
  if (n <= 1) return n;
  let best = 1;

  // d1[i] = radius count of odd palindromes centred at i: the longest odd
  // palindrome centred at i spans [i - d1[i] + 1, i + d1[i] - 1], length
  // 2 * d1[i] - 1.
  const d1 = new Int32Array(n);
  let left = 0;
  let right = -1;
  for (let i = 0; i < n; i++) {
    let k = i > right ? 1 : Math.min(d1[left + right - i], right - i + 1);
    while (
      i - k >= 0 &&
      i + k < n &&
      bytes[start + i - k] === bytes[start + i + k]
    ) {
      k++;
    }
    d1[i] = k;
    if (i + k - 1 > right) {
      left = i - k + 1;
      right = i + k - 1;
    }
    const len = 2 * k - 1;
    if (len > best) best = len;
  }
  if (best === n) return best;

  // d2[i] = radius of even palindromes centred between i - 1 and i: the
  // longest even palindrome there spans [i - d2[i], i + d2[i] - 1], length
  // 2 * d2[i].
  const d2 = new Int32Array(n);
  left = 0;
  right = -1;
  for (let i = 0; i < n; i++) {
    let k = i > right ? 0 : Math.min(d2[left + right - i + 1], right - i + 1);
    while (
      i - k - 1 >= 0 &&
      i + k < n &&
      bytes[start + i - k - 1] === bytes[start + i + k]
    ) {
      k++;
    }
    d2[i] = k;
    if (i + k - 1 > right) {
      left = i - k;
      right = i + k - 1;
    }
    const len = 2 * k;
    if (len > best) best = len;
  }
  return best;
}

// One answer per LF-terminated line. The empty piece after the final LF is
// not a line; empty lines inside the file answer 0.
function solve(data: Buffer): string {
  const answers: string[] = [];
  let lineStart = 0;
  for (let i = 0; i < data.length; i++) {
    if (data[i] === 0x0a) {
      answers.push(String(longestPalindrome(data, lineStart, i)));
      lineStart = i + 1;
    }
  }
  // A final line without a trailing LF still counts if it holds bytes.
  if (lineStart < data.length) {
    answers.push(String(longestPalindrome(data, lineStart, data.length)));
  }
  return answers.length === 0 ? "" : answers.join("\n") + "\n";
}

function main(): void {
  const inputDir = process.env.MAKEFUN_INPUT_DIR || "/input";
  const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

  let cases: string[] = [];
  if (existsSync(inputDir)) {
    cases = readdirSync(inputDir).filter((name) => name.endsWith(".in")).sort();
  }

  if (cases.length === 0) {
    // Local fallback only: with no case file present, read standard input
    // and write the answers to standard output.
    const data = readFileSync(0);
    process.stdout.write(solve(data));
    return;
  }

  mkdirSync(outputDir, { recursive: true });
  for (const name of cases) {
    const data = readFileSync(join(inputDir, name));
    const outName = name.slice(0, -".in".length) + ".out";
    writeFileSync(join(outputDir, outName), solve(data), { mode: 0o644 });
  }
}

main();
