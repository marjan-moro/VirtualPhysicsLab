import assert from "node:assert/strict";
import { test } from "node:test";
import { createHookeModel, defaultParameters, getHookePlots, solveHooke, springTravelLimit } from "../src/hooke.mjs";

function close(actual, expected, tolerance = 1e-12) {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} differs from ${expected} by more than ${tolerance}`);
}

test("single ideal spring follows the signed force law in extension and compression", () => {
  const extension = solveHooke(defaultParameters);
  const compression = solveHooke({ ...defaultParameters, force: -20 });
  assert.equal(extension.effectiveStiffness, 200);
  close(extension.displacement, 0.1);
  close(extension.energy, 1);
  assert.equal(extension.restoringForce, -20);
  close(compression.displacement, -0.1);
  close(compression.energy, extension.energy);
  assert.equal(compression.restoringForce, 20);
});

test("force and displacement control recover the same equilibrium for each topology", () => {
  for (const topology of ["single", "series", "parallel"]) {
    const forceControlled = solveHooke({ ...defaultParameters, topology, force: -20 });
    const displacementControlled = solveHooke({
      ...defaultParameters,
      topology,
      control: "displacement",
      displacement: forceControlled.displacement,
      force: Infinity, // The inactive value is not needed in this mode.
    });
    close(forceControlled.force, displacementControlled.force);
    close(forceControlled.displacement, displacementControlled.displacement);
    close(forceControlled.energy, displacementControlled.energy);
  }
});

test("series springs share force and sum their end displacements", () => {
  const model = solveHooke({ ...defaultParameters, topology: "series" });
  const [a, b] = model.springs;
  close(model.effectiveStiffness, 120);
  close(model.displacement, 1 / 6);
  assert.equal(a.force, 20);
  assert.equal(b.force, 20);
  close(a.displacement + b.displacement, model.displacement);
  close(a.displacement, 0.1);
  close(b.displacement, 1 / 15);
  close(model.energy, a.energy + b.energy);
  close(model.energy, 0.5 * model.force * model.displacement);
});

test("parallel springs share end displacement and sum their forces", () => {
  const model = solveHooke({ ...defaultParameters, topology: "parallel" });
  const [a, b] = model.springs;
  assert.equal(model.effectiveStiffness, 500);
  close(a.displacement, 0.04);
  close(a.displacement, b.displacement);
  close(a.force, 8);
  close(b.force, 12);
  close(a.force + b.force, model.force);
  close(model.energy, 0.4);
  close(model.energy, 0.5 * model.force * model.displacement);
});

test("zero control input gives the unloaded state in all arrangements", () => {
  for (const topology of ["single", "series", "parallel"]) {
    for (const control of ["force", "displacement"]) {
      const model = solveHooke({ ...defaultParameters, topology, control, [control]: -0 });
      assert.equal(model.force, 0);
      assert.equal(model.displacement, 0);
      assert.equal(model.restoringForce, 0);
      assert.equal(model.energy, 0);
    }
  }
});

test("unsupported arrangements, control values, and nonphysical stiffnesses fail clearly", () => {
  assert.throws(() => solveHooke({ ...defaultParameters, topology: "broken" }), /spring arrangement/);
  assert.throws(() => solveHooke({ ...defaultParameters, control: "unloaded" }), /control/);
  assert.throws(() => solveHooke({ ...defaultParameters, stiffnessA: 0 }), /Spring A stiffness/);
  assert.throws(() => solveHooke({ ...defaultParameters, topology: "series", stiffnessB: -10 }), /Spring B stiffness/);
  assert.doesNotThrow(() => solveHooke({ ...defaultParameters, stiffnessB: NaN }));
  assert.throws(() => solveHooke({ ...defaultParameters, force: Infinity }), /finite holding force/);
  assert.throws(() => solveHooke({ ...defaultParameters, control: "displacement", displacement: NaN }), /finite end displacement/);
});

test("travel limits apply to individual springs and reject overtravel in either sign", () => {
  const parameters = { ...defaultParameters, topology: "series", stiffnessA: 50, stiffnessB: 1000 };
  const model = createHookeModel(parameters);
  close(model.forceLimit, 7.5);
  close(model.displacementLimit, 0.1575);
  const atLimit = solveHooke({ ...parameters, force: model.forceLimit });
  close(atLimit.springs[0].displacement, springTravelLimit);
  close(atLimit.springs[1].displacement, 0.0075);
  for (const sign of [-1, 1]) {
    const forceState = solveHooke({ ...parameters, force: sign * model.forceLimit });
    const displacementState = solveHooke({
      ...parameters, control: "displacement", displacement: forceState.displacement,
    });
    assert.equal(displacementState.force, forceState.force);
    assert.equal(displacementState.displacement, sign * model.displacementLimit);
    assert.throws(() => solveHooke({ ...parameters, force: sign * (model.forceLimit + 0.01) }), /travel limit/);
    assert.throws(() => solveHooke({
      ...parameters, control: "displacement", displacement: sign * (model.displacementLimit + 0.01),
    }), /travel limit/);
  }
});

test("plot data match the holding force gradient, even energy, and signed trial marker", () => {
  const result = solveHooke({ ...defaultParameters, topology: "series", force: -20 });
  const [forcePlot, energyPlot] = getHookePlots(result);
  const [from, to] = forcePlot.points;
  close((to.y - from.y) / (to.x - from.x), result.effectiveStiffness);
  assert.deepEqual(forcePlot.current, { x: result.displacement, y: result.force });
  assert.deepEqual(energyPlot.current, { x: result.displacement, y: result.energy });
  assert.deepEqual(energyPlot.points[32], { x: 0, y: 0 });
  for (const [index, point] of energyPlot.points.entries()) {
    close(point.y, 0.5 * result.effectiveStiffness * point.x ** 2);
    close(point.y, energyPlot.points[64 - index].y);
  }
});
