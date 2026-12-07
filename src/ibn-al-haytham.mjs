// Geometric optics in one cross-section. The optical axis points along +x
// from the source plane to the aperture and screen. Height y is positive up.
// The opaque stop is thin, centered on the axis, and transmits straight
// rays within its opening. The screen is wide enough to collect every ray.
export const defaultParameters = Object.freeze({
  sourceDistance: 1,
  screenDistance: 0.5,
  sourceSeparation: 0.12,
  apertureWidth: 0.004,
});

// These SI ranges keep the interactive geometry within the modeled domain.
export const parameterDefinitions = {
  sourceDistance: { label: "Source distance", unit: "m", min: 0.2, max: 3, step: 0.01 },
  screenDistance: { label: "Screen distance", unit: "m", min: 0.1, max: 2, step: 0.01 },
  sourceSeparation: { label: "Source separation", unit: "m", min: 0.02, max: 0.5, step: 0.001 },
  apertureWidth: { label: "Aperture width", unit: "m", min: 0.0005, max: 0.05, step: 0.0001 },
};

// Evaluate one ray in a validated setup. Both y values are signed heights
// in meters. Source height can be anywhere in the modeled source plane.
export function projectRay(parameters, sourceY, apertureY) {
  if (!Number.isFinite(sourceY) || !Number.isFinite(apertureY)) {
    throw new RangeError("Source and aperture heights must be finite.");
  }
  if (Math.abs(apertureY) > parameters.apertureWidth / 2) {
    throw new RangeError("This ray intersects the opaque stop outside its opening.");
  }

  const { sourceDistance, screenDistance } = parameters;
  const screenY = apertureY + (screenDistance / sourceDistance) * (apertureY - sourceY);
  if (!Number.isFinite(screenY)) throw new RangeError("Projected screen height must be finite.");
  return {
    source: { x: -sourceDistance, y: sourceY },
    aperture: { x: 0, y: apertureY },
    screen: { x: screenDistance, y: screenY },
  };
}

export function solvePinhole(parameters) {
  for (const [key, { label, min, max, unit }] of Object.entries(parameterDefinitions)) {
    const value = parameters?.[key];
    if (!Number.isFinite(value) || value < min || value > max) {
      throw new RangeError(`${label} must be a finite number between ${min} and ${max} ${unit}.`);
    }
  }
  const { sourceDistance, screenDistance, sourceSeparation, apertureWidth } = parameters;
  const distanceRatio = screenDistance / sourceDistance;
  const magnification = -distanceRatio;
  const imageSeparation = distanceRatio * sourceSeparation;
  const blurWidth = (1 + distanceRatio) * apertureWidth;
  // The extreme point-source footprints are intersecting intervals of equal
  // width. A negative signed gap represents a positive overlap, not lost light.
  const overlapWidth = Math.max(0, blurWidth - imageSeparation);
  const halfAperture = apertureWidth / 2;
  const sourceLocations = [
    { id: "top", y: sourceSeparation / 2 },
    { id: "center", y: 0 },
    { id: "bottom", y: -sourceSeparation / 2 },
  ];

  const sources = sourceLocations.map(({ id, y }) => {
    const rays = {
      low: projectRay(parameters, y, -halfAperture),
      center: projectRay(parameters, y, 0),
      high: projectRay(parameters, y, halfAperture),
    };
    return {
      id,
      y,
      imageY: rays.center.screen.y,
      footprint: { min: rays.low.screen.y, max: rays.high.screen.y, width: blurWidth },
      rays,
    };
  });

  return {
    sourceDistance,
    screenDistance,
    sourceSeparation,
    apertureWidth,
    magnification,
    imageSeparation,
    blurWidth,
    overlapWidth,
    sources,
  };
}

export function getPinholePlot(setup) {
  const { min, max } = parameterDefinitions.apertureWidth;
  const factor = 1 - setup.magnification;
  const mm = 1000;
  return {
    id: "aperture-blur",
    title: "Geometric blur versus aperture width",
    xLabel: "Aperture width (mm)",
    yLabel: "Point footprint width (mm)",
    note: "At fixed source and screen distances, the footprint grows linearly with the opening.",
    points: [min, max].map((width) => ({ x: width * mm, y: width * factor * mm })),
    current: { x: setup.apertureWidth * mm, y: setup.blurWidth * mm },
  };
}
