import assert from "node:assert/strict";
import { test } from "node:test";
import { defaultParameters, getPinholePlot, parameterDefinitions, projectRay, solvePinhole } from "../src/ibn-al-haytham.mjs";

function close(actual, expected, tolerance = 1e-12) {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} differs from ${expected} by more than ${tolerance}`);
}

test("central rays invert the source pair at the analytical magnification", () => {
  const setup = solvePinhole(defaultParameters);
  const [top, center, bottom] = setup.sources;
  assert.deepEqual(setup.sources.map(({ id }) => id), ["top", "center", "bottom"]);
  assert.equal(top.y, -bottom.y);
  assert.equal(top.imageY, -bottom.imageY);
  assert.equal(center.imageY, 0);
  close(setup.magnification, -0.5);
  close(top.imageY, -0.03);
  close(bottom.imageY, 0.03);
  close(setup.imageSeparation, 0.06);
  close(setup.blurWidth, 0.006);
  assert.equal(setup.overlapWidth, 0);
});

test("every plotted ray is straight through the aperture", () => {
  const setup = solvePinhole({ ...defaultParameters, screenDistance: 1.2, apertureWidth: 0.02 });
  for (const { rays } of setup.sources) {
    for (const { source, aperture, screen } of Object.values(rays)) {
      assert.equal(source.x, -setup.sourceDistance);
      assert.equal(aperture.x, 0);
      assert.equal(screen.x, setup.screenDistance);
      close((aperture.y - source.y) / (aperture.x - source.x), (screen.y - aperture.y) / (screen.x - aperture.x));
    }
  }
});

test("both aperture edges bound a symmetric finite footprint around each central hit", () => {
  const setup = solvePinhole({ ...defaultParameters, sourceDistance: 0.4, screenDistance: 1.5 });
  for (const { imageY, footprint, rays } of setup.sources) {
    assert.equal(rays.low.aperture.y, -setup.apertureWidth / 2);
    assert.equal(rays.high.aperture.y, setup.apertureWidth / 2);
    assert.equal(footprint.min, rays.low.screen.y);
    assert.equal(footprint.max, rays.high.screen.y);
    close(0.5 * (footprint.min + footprint.max), imageY);
    close(footprint.max - footprint.min, setup.blurWidth);
    close(footprint.width, (1 + 1.5 / 0.4) * setup.apertureWidth);
  }
});

test("changing aperture width scales geometric blur without changing magnification", () => {
  const narrow = solvePinhole(defaultParameters);
  const wide = solvePinhole({ ...defaultParameters, apertureWidth: 2 * narrow.apertureWidth });
  assert.equal(wide.magnification, narrow.magnification);
  assert.equal(wide.imageSeparation, narrow.imageSeparation);
  close(wide.blurWidth, 2 * narrow.blurWidth);
  const taller = solvePinhole({ ...defaultParameters, sourceSeparation: 2 * narrow.sourceSeparation });
  close(taller.imageSeparation, 2 * narrow.imageSeparation);
  assert.equal(taller.blurWidth, narrow.blurWidth);
});

test("overlap matches the intersection of the two extreme screen footprints", () => {
  const threshold = defaultParameters.sourceSeparation / 3;
  const touching = solvePinhole({ ...defaultParameters, apertureWidth: threshold });
  close(touching.overlapWidth, 0);
  const wide = solvePinhole({ ...defaultParameters, apertureWidth: 0.05 });
  const [top, , bottom] = wide.sources;
  assert.ok(wide.overlapWidth > 0);
  close(wide.overlapWidth, 0.015);
  close(wide.overlapWidth, Math.min(top.footprint.max, bottom.footprint.max)
    - Math.max(top.footprint.min, bottom.footprint.min));
});

test("mixed limits yield finite images, and invalid inputs or blocked rays are rejected", () => {
  const { sourceDistance, screenDistance, sourceSeparation, apertureWidth } = parameterDefinitions;
  const setup = solvePinhole({
    sourceDistance: sourceDistance.min,
    screenDistance: screenDistance.max,
    sourceSeparation: sourceSeparation.max,
    apertureWidth: apertureWidth.max,
  });
  assert.ok(Number.isFinite(setup.sources[0].imageY) && Number.isFinite(setup.blurWidth));
  assert.throws(() => solvePinhole({ ...defaultParameters, sourceDistance: 0 }), /Source distance/);
  assert.throws(() => solvePinhole({ ...defaultParameters, screenDistance: Infinity }), /Screen distance/);
  assert.throws(() => solvePinhole({ ...defaultParameters, sourceSeparation: "0.12" }), /Source separation/);
  assert.throws(() => solvePinhole({ ...defaultParameters, apertureWidth: 0 }), /Aperture width/);
  assert.throws(() => projectRay(setup, 0, setup.apertureWidth), /opaque stop/);
  assert.throws(() => projectRay(setup, NaN, 0), /finite/);
});

test("blur plot uses the analytical linear slope and current measured dimensions", () => {
  const setup = solvePinhole(defaultParameters);
  const plot = getPinholePlot(setup);
  const [start, end] = plot.points;
  close((end.y - start.y) / (end.x - start.x), 1 - setup.magnification);
  assert.deepEqual(plot.current, { x: 4, y: 6 });
});
