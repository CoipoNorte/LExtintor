import { test } from "vitest";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";

const pngSize = (path: string) => {
  const buf = readFileSync(path);
  assert.equal(buf.toString("ascii", 1, 4), "PNG", `${path} is not a PNG`);
  return `${buf.readUInt32BE(16)}x${buf.readUInt32BE(20)}`;
};

test("every file the service worker precaches exists (otherwise offline install breaks)", () => {
  const sw = readFileSync("public/sw.js", "utf8");
  const core = sw.match(/const CORE = \[([^\]]*)\]/)![1];
  const files = [...core.matchAll(/"\.\/([^"]*)"/g)].map((m) => m[1]).filter((f) => f && f !== "index.html");
  assert.ok(files.length >= 3);
  for (const file of files) assert.ok(existsSync(`public/${file}`), `precached file missing: ${file}`);
});

test("manifest icons and screenshots exist with the declared sizes", () => {
  const manifest = JSON.parse(readFileSync("public/manifest.webmanifest", "utf8"));
  for (const icon of manifest.icons) {
    const path = `public/${icon.src.replace("./", "")}`;
    assert.ok(existsSync(path), `missing icon ${path}`);
    assert.equal(pngSize(path), icon.sizes, `${path} size mismatch`);
  }
  for (const shot of manifest.screenshots) {
    const path = `public/${shot.src.replace("./", "")}`;
    assert.ok(existsSync(path), `missing screenshot ${shot.src}`);
    assert.equal(pngSize(path), shot.sizes, `${path} size mismatch`);
  }
});
