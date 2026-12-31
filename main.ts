const fs = require("node:fs");
const path = require("node:path");

const inputDir = process.env.MAKEFUN_INPUT_DIR || "/input";
const outputDir = process.env.MAKEFUN_OUTPUT_DIR || "/output";

const entry = fs.readdirSync(inputDir).find((name) => name.endsWith(".in"));
if (!entry) process.exit(0);
const id = entry.slice(0, -3);
const data = fs.readFileSync(path.join(inputDir, entry));

// Byte-level scan: only LF (10) ends a line; CR and every other byte is
// content. starts[i] is the offset where line i begins. A trailing LF
// terminates the last line instead of starting an extra empty one, and a
// final line without LF still counts (the output adds its LF).
let starts = new Int32Array(1024);
let count = 0;
if (data.length > 0) {
  starts[count++] = 0;
  for (let i = 0; i < data.length; i++) {
    if (data[i] === 10 && i + 1 < data.length) {
      if (count === starts.length) {
        const grown = new Int32Array(starts.length * 2);
        grown.set(starts);
        starts = grown;
      }
      starts[count++] = i + 1;
    }
  }
}

const hasTrailingLf = data.length > 0 && data[data.length - 1] === 10;
const out = Buffer.allocUnsafe(
  data.length === 0 || hasTrailingLf ? data.length : data.length + 1
);
const lastEnd = hasTrailingLf ? data.length - 1 : data.length;
let offset = 0;
for (let i = count - 1; i >= 0; i--) {
  const start = starts[i];
  const end = i + 1 < count ? starts[i + 1] - 1 : lastEnd;
  if (end - start > 64) {
    data.copy(out, offset, start, end);
    offset += end - start;
  } else {
    for (let j = start; j < end; j++) out[offset++] = data[j];
  }
  out[offset++] = 10;
}

fs.mkdirSync(outputDir, { recursive: true });
fs.writeFileSync(path.join(outputDir, id + ".out"), out);
