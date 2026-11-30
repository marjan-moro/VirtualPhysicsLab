import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { readFile, readdir, stat } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { test } from "node:test";
import { laboratories, timeline } from "../src/registry.mjs";

test("the static build has navigable published routes and all local assets", async () => {
  const root = new URL("../", import.meta.url);
  execFileSync(process.execPath, ["scripts/build.mjs"], { cwd: fileURLToPath(root) });
  const dist = new URL("dist/", root);
  const published = timeline.filter(({ status }) => status === "published");
  const routes = await readdir(new URL("experiments/", dist));
  assert.deepEqual(routes.sort(), published.map(({ slug }) => slug).sort());

  const pages = [
    new URL("index.html", dist),
    ...published.map(({ slug }) => new URL(`experiments/${slug}/index.html`, dist)),
  ];
  for (const page of pages) {
    const html = await readFile(page, "utf8");
    assert.match(html, /<meta name="viewport" content="width=device-width, initial-scale=1">/);
    const localLinks = [...html.matchAll(/\b(?:href|src)="([^"]+)"/g)].map(([, href]) => href)
      .filter((href) => /^(?:\.\/|\.\.\/)/.test(href));
    for (const href of new Set(localLinks)) {
      const target = new URL(href, page);
      const entry = await stat(target);
      if (entry.isDirectory()) await stat(new URL("index.html", target));
    }
  }
  const home = await readFile(pages[0], "utf8");
  assert.equal((home.match(/class="experiment-card"/g) ?? []).length, timeline.length);
  assert.match(home, /href="\.\/experiments\/eratosthenes\/"/);
  assert.match(home, /href="\.\/experiments\/galileo\/"/);
  assert.match(home, /href="\.\/experiments\/hooke\/"/);
  assert.doesNotMatch(home, /href="\.\/experiments\/young\//);
  for (const [index, { slug, laboratory }] of published.entries()) {
    const lesson = await readFile(new URL(`experiments/${slug}/index.html`, dist), "utf8");
    const navigation = lesson.match(/<nav class="lesson-neighbors"[^>]*>([\s\S]*?)<\/nav>/)?.[1] ?? "";
    const navigationTargets = [...navigation.matchAll(/href="([^"]+)"/g)].map(([, href]) => href);
    const expectedTargets = [published[index - 1], published[index + 1]]
      .filter(Boolean).map(({ slug }) => `../../experiments/${slug}/`);
    assert.deepEqual(navigationTargets, expectedTargets, slug);
    if (!laboratory) continue;
    const { load, stylesheet } = laboratories[laboratory];
    assert.match(lesson, /id="virtual-lab"/);
    assert.ok(lesson.includes(`data-laboratory="${laboratory}"`));
    assert.ok(lesson.includes('href="../../assets/lab.css"'));
    for (const { stylesheet: file } of Object.values(laboratories)) {
      if (file) assert.equal(lesson.includes(`href="../../assets/${file}"`), file === stylesheet, slug);
    }
    assert.equal(typeof (await load()).mountLab, "function");
  }
});
