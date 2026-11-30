// Static, one-dimensional linear springs with no prestress. Positive end
// displacement extends the assembly, and positive holding force pulls it
// in that direction. Spring forces on the moving end act toward equilibrium.
// A series junction is massless. Parallel springs share the end displacement.
export const springTravelLimit = 0.15;

export const defaultParameters = Object.freeze({
  topology: "single",
  control: "force",
  stiffnessA: 200,
  stiffnessB: 300,
  force: 20,
  displacement: 0.1,
});

const stiffnessBounds = { unit: "N/m", min: 50, max: 1000, step: 1 };

export const parameterDefinitions = {
  stiffnessA: { ...stiffnessBounds, label: "Spring A stiffness" },
  stiffnessB: { ...stiffnessBounds, label: "Spring B stiffness" },
  force: { label: "Holding force", unit: "N", min: -300, max: 300, step: 0.1 },
  displacement: { label: "End displacement", unit: "m", min: -0.3, max: 0.3, step: 0.001 },
};

function validateStiffness(value, definition) {
  const { label, min, max, unit } = definition;
  if (!Number.isFinite(value) || value < min || value > max) {
    throw new RangeError(`${label} must be a finite value from ${min} to ${max} ${unit}.`);
  }
}

export function createHookeModel(parameters) {
  const { topology, stiffnessA } = parameters ?? {};
  if (!["single", "series", "parallel"].includes(topology)) {
    throw new RangeError("Choose a single, series, or parallel spring arrangement.");
  }
  validateStiffness(stiffnessA, parameterDefinitions.stiffnessA);
  const stiffnessB = topology === "single" ? null : parameters.stiffnessB;
  if (topology !== "single") validateStiffness(stiffnessB, parameterDefinitions.stiffnessB);

  let effectiveStiffness = stiffnessA;
  let displacementLimit = springTravelLimit;
  if (topology === "series") {
    const softer = Math.min(stiffnessA, stiffnessB);
    const stiffer = Math.max(stiffnessA, stiffnessB);
    const spanRatio = 1 + softer / stiffer;
    effectiveStiffness = softer / spanRatio;
    // Both springs carry the same force, so the softer one reaches its
    // travel bound first. Each spring stays within the same stated limit.
    displacementLimit = springTravelLimit * spanRatio;
  } else if (topology === "parallel") {
    effectiveStiffness = stiffnessA + stiffnessB;
  }
  const forceLimit = topology === "series"
    ? Math.min(stiffnessA, stiffnessB) * springTravelLimit
    : effectiveStiffness * displacementLimit;

  return { topology, stiffnessA, stiffnessB, effectiveStiffness, displacementLimit, forceLimit };
}

function springState(id, stiffness, force, displacement) {
  return {
    id,
    stiffness,
    force,
    displacement,
    energy: 0.5 * stiffness * displacement * displacement,
  };
}

export function solveHooke(parameters) {
  const model = createHookeModel(parameters);
  const { control } = parameters;
  if (control !== "force" && control !== "displacement") {
    throw new RangeError("Choose force control or displacement control.");
  }
  const forceControlled = control === "force";
  const value = parameters[control];
  const limit = forceControlled ? model.forceLimit : model.displacementLimit;
  if (!Number.isFinite(value)) throw new RangeError(`Enter a finite ${parameterDefinitions[control].label.toLowerCase()}.`);
  if (Math.abs(value) > limit) {
    throw new RangeError(`This setting exceeds the ±${springTravelLimit} m travel limit of at least one spring. Reduce the load magnitude.`);
  }
  const input = value === 0 ? 0 : value;
  // Use the equivalent analytical endpoint for the derived quantity so
  // changing control modes at that endpoint cannot fail due to roundoff.
  const atLimit = Math.abs(input) === limit;
  const sign = Math.sign(input);
  const force = forceControlled ? input
    : atLimit ? sign * model.forceLimit : model.effectiveStiffness * input;
  const displacement = !forceControlled ? input
    : atLimit ? sign * model.displacementLimit : input / model.effectiveStiffness;
  const { topology, stiffnessA, stiffnessB } = model;
  const springs = topology === "series" ? [
    springState("A", stiffnessA, force, force / stiffnessA),
    springState("B", stiffnessB, force, force / stiffnessB),
  ] : [
    springState("A", stiffnessA, stiffnessA * displacement, displacement),
  ];
  if (topology === "parallel") {
    springs.push(springState("B", stiffnessB, stiffnessB * displacement, displacement));
  }

  return {
    ...model,
    control,
    force,
    displacement,
    restoringForce: force === 0 ? 0 : -force,
    energy: springs.reduce((sum, spring) => sum + spring.energy, 0),
    springs,
  };
}

export function getHookePlots(result) {
  const { displacement, displacementLimit, effectiveStiffness, force, forceLimit, energy } = result;
  return [
    {
      id: "force-displacement",
      title: "Holding force versus end displacement",
      xLabel: "End displacement (m)",
      yLabel: "Holding force (N)",
      note: "The slope is the effective stiffness. The assembly exerts an equal and opposite restoring force.",
      points: [{ x: -displacementLimit, y: -forceLimit }, { x: displacementLimit, y: forceLimit }],
      current: { x: displacement, y: force },
    },
    {
      id: "energy-displacement",
      title: "Elastic energy versus end displacement",
      xLabel: "End displacement (m)",
      yLabel: "Elastic energy (J)",
      note: "Elastic energy is quadratic. Equal magnitudes of extension and compression store equal energy.",
      points: Array.from({ length: 65 }, (_, index) => {
        const x = displacementLimit * (index / 32 - 1);
        return { x, y: 0.5 * effectiveStiffness * x * x };
      }),
      current: { x: displacement, y: energy },
    },
  ];
}
