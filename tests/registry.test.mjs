import assert from "node:assert/strict";
import { test } from "node:test";
import { chronological, filterExperiments, formatDate, neighbors, relatedExperiments, timeline, validateRegistry } from "../src/registry.mjs";

test("catalog covers the six published labs and all seven eras", () => {
  assert.deepEqual(validateRegistry(timeline), []);
  assert.ok(timeline.length >= 70);
  assert.equal(new Set(timeline.map(({ era }) => era)).size, 7);
  assert.deepEqual(
    timeline.filter(({ laboratory }) => laboratory).map(({ id }) => id),
    ["archimedes", "eratosthenes", "ibn-al-haytham", "galileo", "hooke", "young"],
  );
});

test("validation catches duplicate keys, a year zero, and missing relations", () => {
  const entry = timeline[0];
  const messages = validateRegistry([entry, { ...entry, year: 0, related: ["missing"] }]).join("\n");
  assert.match(messages, /duplicate id/);
  assert.match(messages, /duplicate slug/);
  assert.match(messages, /invalid start year/);
  assert.match(messages, /invalid related id missing/);
});

test("chronology and date labels use signed historical years without year zero", () => {
  const years = [1, -1, -250, 1666];
  assert.deepEqual(chronological(years.map((year) => ({ year }))).map(({ year }) => year), [-250, -1, 1, 1666]);
  assert.equal(formatDate({ year: -250, endYear: -220, approximate: true }), "c. 250–220 BCE");
  assert.equal(formatDate({ year: -2, endYear: 2 }), "2 BCE–2 CE");
  assert.equal(formatDate({ year: 1666 }), "1666 CE");
});

test("search combines accent-insensitive terms with independent filters", () => {
  assert.ok(filterExperiments(timeline, { query: "romer light" }).length > 0);
  assert.equal(filterExperiments(timeline, { era: "ancient", category: "fluids", lab: "available", difficulty: "introductory" })[0]?.id, "archimedes");
  assert.deepEqual(filterExperiments(timeline, { query: "syene shadow", lab: "available" }).map(({ id }) => id), ["eratosthenes"]);
  assert.deepEqual(
    filterExperiments(timeline, { query: "alhazen pinhole", era: "ancient", category: "optics", lab: "available" }).map(({ id }) => id),
    ["ibn-al-haytham"],
  );
  assert.deepEqual(filterExperiments(timeline, { query: "rolling incline", lab: "available" }).map(({ id }) => id), ["galileo"]);
  assert.deepEqual(filterExperiments(timeline, { query: "hooke stiffness", category: "solids", lab: "available" }).map(({ id }) => id), ["hooke"]);
  assert.deepEqual(filterExperiments(timeline, { query: "young interference", category: "optics", lab: "available" }).map(({ id }) => id), ["young"]);
  assert.equal(filterExperiments(timeline, { era: "contemporary", lab: "available" }).length, 0);
  assert.equal(filterExperiments(timeline, { query: "nonexistent physics title" }).length, 0);
});

test("navigation skips planned experiments and keeps related entries detectable", () => {
  const published = { id: "example", title: "Published lesson", status: "published", year: 2000 };
  const archimedes = timeline.find(({ id }) => id === "archimedes");
  const eratosthenes = timeline.find(({ id }) => id === "eratosthenes");
  const ibnAlHaytham = timeline.find(({ id }) => id === "ibn-al-haytham");
  const galileo = timeline.find(({ id }) => id === "galileo");
  const hooke = timeline.find(({ id }) => id === "hooke");
  const young = timeline.find(({ id }) => id === "young");
  assert.equal(neighbors(timeline, "archimedes").next, eratosthenes);
  assert.equal(neighbors(timeline, "eratosthenes").previous, archimedes);
  assert.equal(neighbors(timeline, "eratosthenes").next, ibnAlHaytham);
  assert.deepEqual(neighbors(timeline, "ibn-al-haytham"), { previous: eratosthenes, next: galileo });
  assert.equal(neighbors(timeline, "galileo").previous, ibnAlHaytham);
  assert.equal(neighbors(timeline, "galileo").next, hooke);
  assert.equal(neighbors(timeline, "hooke").previous, galileo);
  assert.equal(neighbors(timeline, "hooke").next, young);
  assert.equal(neighbors(timeline, "young").previous, hooke);
  assert.equal(neighbors(timeline, "young").next, undefined);
  assert.equal(neighbors([...timeline, published], "young").next, published);
  assert.deepEqual(neighbors(timeline, "missing"), {});
  assert.equal(relatedExperiments(timeline, archimedes).length, archimedes.related.length);
});
