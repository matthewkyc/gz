// Writes public/sw.js from scripts/sw-template.js with this build's version and the list of photos/icons to save offline.
import { createHash } from "node:crypto";
import { readFileSync, readdirSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";

const root = new URL("..", import.meta.url).pathname;
const pub = join(root, "public");

function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)],
  );
}

const files = {};
for (const f of walk(pub)) {
  if (!/\.(jpe?g|png|webp)$/i.test(f)) continue;
  files["/" + relative(pub, f)] = createHash("sha1").update(readFileSync(f)).digest("hex").slice(0, 10);
}

const version = (process.env.VERCEL_GIT_COMMIT_SHA ?? Date.now().toString(36)).slice(0, 12);
const out = readFileSync(join(root, "scripts/sw-template.js"), "utf8")
  .replace("__VERSION__", version)
  .replace("__FILES__", JSON.stringify(files));
writeFileSync(join(pub, "sw.js"), out);
console.log(`sw.js: version ${version}, ${Object.keys(files).length} files`);
