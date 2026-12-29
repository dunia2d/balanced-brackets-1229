// Balanced brackets checker (rebuild 2026-12-29).
// For each input line, write "true" when (), [] and {} are balanced and
// properly nested on that line, otherwise "false". Every other character
// is ignored. Lines end at LF only.
const fs = require("node:fs");
const path = require("node:path");

// Revision: scan the raw bytes in one pass instead of decoding and
// splitting the whole file into per-line strings. The six bracket bytes
// and LF never occur inside a multi-byte UTF-8 sequence, so BOM, NUL,
// emoji, look-alike brackets and separator characters (VT, FF, U+0085,
// U+2028, U+2029) are all ignored exactly as required, and empty lines
// (including a final empty line, i.e. a file ending in two LFs) each
// produce their own verdict. A preallocated stack holds the openers, so
// nests 10,800 deep need no recursion; once a line is known unbalanced
// (a closer with nothing open, or crossed kinds like ([)]), the rest of
// that line is skipped until its LF.
function solve(buf) {
  const stack = new Uint8Array(40000);
  const out = [];
  let depth = 0;
  let bad = false;
  let sawByteOnLine = false;
  for (let i = 0; i < buf.length; i++) {
    const b = buf[i];
    if (b === 10) {
      // LF: end of a line (possibly empty).
      out.push(!bad && depth === 0 ? "true\n" : "false\n");
      depth = 0;
      bad = false;
      sawByteOnLine = false;
    } else {
      sawByteOnLine = true;
      if (bad) continue;
      if (b === 40 || b === 91 || b === 123) {
        stack[depth++] = b;
      } else if (b === 41 || b === 93 || b === 125) {
        if (depth === 0) {
          bad = true;
        } else {
          const open = stack[--depth];
          if (
            (b === 41 && open !== 40) ||
            (b === 93 && open !== 91) ||
            (b === 125 && open !== 123)
          ) {
            bad = true;
          }
        }
      }
    }
  }
  // The brief guarantees a trailing LF; if one is ever missing, the
  // final partial line still gets its verdict rather than being lost.
  if (sawByteOnLine) out.push(!bad && depth === 0 ? "true\n" : "false\n");
  return out.join("");
}

const inDir = process.env.MAKEFUN_INPUT_DIR || "/input";
const outDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";
const name = fs.readdirSync(inDir).find((f) => f.endsWith(".in"));
const buf = fs.readFileSync(path.join(inDir, name));
fs.mkdirSync(outDir, { recursive: true });
fs.writeFileSync(path.join(outDir, name.slice(0, -3) + ".out"), solve(buf));
