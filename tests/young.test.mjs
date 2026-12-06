import assert from "node:assert/strict";
import { test } from "node:test";
import {
  defaultParameters, farFieldLimit, getScreenProfile, getYoungPlots, intensityAt, parameterDefinitions, solveYoung,
} from "../src/young.mjs";

function close(actual, expected, tolerance = 1e-12) {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} differs from ${expected} by more than ${tolerance}`);
}

function screenCoordinate(sine, distance) {
  return distance * sine / Math.sqrt(1 - sine ** 2);
}

test("equal in-phase apertures have a normalized central maximum and even intensity", () => {
  const model = solveYoung(defaultParameters);
  assert.equal(model.probe.intensity, 1);
  assert.equal(model.probe.envelope, 1);
  assert.equal(model.probe.interference, 1);
  assert.equal(model.probe.pathDifference, 0);
  for (const x of [0.001, 0.0044, 0.022, model.screenHalfWidth]) {
    const right = intensityAt(model, x);
    const left = intensityAt(model, -x);
    assert.equal(right.intensity, left.intensity);
    assert.equal(right.pathDifference, -left.pathDifference);
    assert.equal(right.angle, -left.angle);
    assert.ok(right.intensity <= right.envelope);
  }
});

test("interference minima and constructive orders occur at their analytical angles", () => {
  const model = solveYoung(defaultParameters);
  for (let order = 0; order < 5; order += 1) {
    const xMin = screenCoordinate((order + 0.5) * model.wavelength / model.slitSpacing, model.screenDistance);
    const point = intensityAt(model, xMin);
    close(point.pathDifference, (order + 0.5) * model.wavelength, 1e-19);
    close(point.intensity, 0);
    const xConstructive = screenCoordinate(order * model.wavelength / model.slitSpacing, model.screenDistance);
    const constructive = intensityAt(model, xConstructive);
    close(constructive.interference, 1);
    close(constructive.intensity, constructive.envelope);
  }
});

test("finite width gives envelope zeros with a nonzero interference factor", () => {
  const model = solveYoung(defaultParameters);
  const firstNull = screenCoordinate(model.wavelength / model.slitWidth, model.screenDistance);
  const point = intensityAt(model, firstNull);
  close(point.envelope, 0);
  close(point.intensity, 0);
  close(point.interference, 1);
});

test("narrow slits and small angles approach the paraxial fringe pitch", () => {
  const model = solveYoung({ ...defaultParameters, slitWidth: parameterDefinitions.slitWidth.min });
  close(model.fringeSpacing, 0.0044);
  const firstConstructive = screenCoordinate(model.wavelength / model.slitSpacing, model.screenDistance);
  close(firstConstructive, model.fringeSpacing, 2e-8);
  assert.ok(intensityAt(model, firstConstructive).intensity > 0.998);
  const wide = solveYoung(defaultParameters);
  assert.ok(intensityAt(wide, firstConstructive).intensity < 0.88);
});

test("invalid apertures, optics parameters and off-screen probes are rejected", () => {
  const invalid = [
    [{ wavelength: 0 }, /Wavelength/],
    [{ slitWidth: 0.25e-3 }, /smaller than the center spacing/],
    [{ slitWidth: 0.27e-3 }, /smaller than the center spacing/],
    [{ slitSpacing: -0.1 }, /Slit center spacing/],
    [{ screenDistance: "2" }, /Screen distance/],
    [{ screenHalfWidth: NaN }, /Screen half-width/],
    [{ probeX: -0.031 }, /on the modeled screen/],
  ];
  for (const [overrides, error] of invalid) {
    assert.throws(() => solveYoung({ ...defaultParameters, ...overrides }), error);
  }
});

test("the far-field diagnostic uses the full pair extent and does not alter the ideal profile", () => {
  const standard = solveYoung(defaultParameters);
  const closer = solveYoung({ ...defaultParameters, screenDistance: 0.1 });
  const half = (standard.slitSpacing + standard.slitWidth) / 2;
  close(standard.fraunhoferNumber, half ** 2 / (standard.wavelength * standard.screenDistance));
  assert.ok(standard.fraunhoferNumber < farFieldLimit);
  assert.ok(closer.fraunhoferNumber > farFieldLimit);
  assert.equal(standard.farFieldValid, true);
  assert.equal(closer.farFieldValid, false);
  close(closer.probe.intensity, 1);
});

test("resolved profiles are symmetric, sufficiently sampled, and consistent with the exact probe and plots", () => {
  const model = solveYoung({ ...defaultParameters, probeX: 0.003 });
  const profile = getScreenProfile(model);
  const [intensity, envelope] = getYoungPlots(model, profile);
  assert.equal(model.profileAveraged, false);
  assert.equal(profile[0].x, -model.screenHalfWidth);
  assert.equal(profile.at(-1).x, model.screenHalfWidth);
  assert.deepEqual(profile[(profile.length - 1) / 2], { x: 0, intensity: 1, envelope: 1 });
  assert.ok(2 * model.screenHalfWidth / (profile.length - 1) <= model.fringeSpacing / 16);
  for (const [index, point] of profile.entries()) {
    const theoretical = intensityAt(model, point.x);
    assert.equal(point.intensity, theoretical.intensity);
    assert.equal(point.envelope, theoretical.envelope);
    close(point.intensity, profile[profile.length - 1 - index].intensity);
    assert.deepEqual(intensity.points[index], { x: point.x * 1000, y: point.intensity });
    assert.deepEqual(envelope.points[index], { x: point.x * 1000, y: point.envelope });
  }
  assert.deepEqual(intensity.current, { x: model.probeX * 1000, y: model.probe.intensity });
  assert.deepEqual(envelope.current, { x: model.probeX * 1000, y: model.probe.envelope });
});

test("a dense screen profile reports resolved bin averages without replacing the point probe", () => {
  const model = solveYoung({
    ...defaultParameters,
    wavelength: parameterDefinitions.wavelength.min,
    slitSpacing: parameterDefinitions.slitSpacing.max,
    slitWidth: parameterDefinitions.slitWidth.min,
    screenDistance: parameterDefinitions.screenDistance.min,
    screenHalfWidth: parameterDefinitions.screenHalfWidth.max,
  });
  assert.equal(model.profileAveraged, true);
  assert.equal(model.probe.intensity, 1);
  const profile = getScreenProfile(model);
  const middle = (profile.length - 1) / 2;
  assert.ok(profile[middle].intensity > 0.45 && profile[middle].intensity < 0.55);
  for (const [index, point] of profile.entries()) {
    assert.ok(Number.isFinite(point.intensity) && point.intensity >= 0 && point.intensity <= point.envelope);
    close(point.intensity, profile[profile.length - 1 - index].intensity);
  }
  // Independently integrate the center bin to verify the displayed value.
  const binWidth = profile[middle + 1].x - profile[middle].x;
  const subdivisions = 4096;
  let sum = 0;
  for (let index = 0; index < subdivisions; index += 1) {
    sum += intensityAt(model, binWidth * ((index + 0.5) / subdivisions - 0.5)).intensity;
  }
  close(profile[middle].intensity, sum / subdivisions, 1e-4);
  for (const plot of getYoungPlots(model, profile)) {
    assert.match(plot.note, /spatial average/);
    assert.equal(plot.current, null);
  }
});
