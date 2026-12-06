// Equal, uniformly illuminated rectangular slits, with the same incident
// phase and fixed monochromatic wavelength. The slits and screen are
// parallel. All distances are in meters and angles in radians. Positive x
// is screen-right, so the left-minus-right signed path difference is
// positive on that side. Intensity is normalized to the central maximum.
export const defaultParameters = Object.freeze({
  wavelength: 550e-9,
  slitSpacing: 0.25e-3,
  slitWidth: 0.05e-3,
  screenDistance: 2,
  screenHalfWidth: 0.03,
  probeX: 0,
});

export const parameterDefinitions = {
  wavelength: { label: "Wavelength", unit: "m", min: 380e-9, max: 780e-9, step: 1e-9 },
  slitSpacing: { label: "Slit center spacing", unit: "m", min: 50e-6, max: 1e-3, step: 1e-6 },
  slitWidth: { label: "Slit width", unit: "m", min: 5e-6, max: 300e-6, step: 1e-6 },
  screenDistance: { label: "Screen distance", unit: "m", min: 0.1, max: 10, step: 0.01 },
  screenHalfWidth: { label: "Screen half-width", unit: "m", min: 0.005, max: 0.1, step: 0.001 },
  probeX: { label: "Probe position", unit: "m", min: -0.1, max: 0.1, step: 0.0001 },
};

// The Fresnel number convention used here divides the square of the aperture
// half-extent by wavelength × screen distance. Pi times this number estimates
// the largest omitted quadratic phase (in radians) on axis.
export const farFieldLimit = 0.1;
const maxProfileIntervals = 1536;
const minSamplesPerPeriod = 16;

function patternAt(parameters, x) {
  const { wavelength, slitSpacing, slitWidth, screenDistance } = parameters;
  const sinTheta = x / Math.hypot(screenDistance, x);
  const pathDifference = slitSpacing * sinTheta;
  const singlePhase = Math.PI * slitWidth * sinTheta / wavelength;
  const doublePhase = Math.PI * pathDifference / wavelength;
  const sinc = singlePhase === 0 ? 1 : Math.sin(singlePhase) / singlePhase;
  const envelope = sinc * sinc;
  const cosine = Math.cos(doublePhase);
  const interference = cosine * cosine;
  return { pathDifference, envelope, interference, intensity: envelope * interference };
}

// Evaluate the pattern of a validated optical setup at a finite screen x.
export function intensityAt(parameters, x) {
  if (!Number.isFinite(x)) throw new RangeError("Probe position must be finite.");
  return { x, angle: Math.atan2(x, parameters.screenDistance), ...patternAt(parameters, x) };
}

export function solveYoung(parameters) {
  for (const [key, { label, min, max }] of Object.entries(parameterDefinitions)) {
    const value = parameters?.[key];
    if (!Number.isFinite(value) || value < min || value > max) {
      throw new RangeError(`${label} is outside the laboratory range.`);
    }
  }
  const { wavelength, slitSpacing, slitWidth, screenDistance, screenHalfWidth, probeX } = parameters;
  if (slitWidth >= slitSpacing) throw new RangeError("Slit width must be smaller than the center spacing.");
  if (Math.abs(probeX) > screenHalfWidth) throw new RangeError("Probe position must be on the modeled screen.");

  const apertureHalfExtent = (slitSpacing + slitWidth) / 2;
  const fraunhoferNumber = (apertureHalfExtent ** 2) / (wavelength * screenDistance);
  const fringeSpacing = wavelength * screenDistance / slitSpacing;
  // The paraxial pitch is the shortest local fringe period on the screen.
  // It gives a conservative sample count even when the setup is off-axis.
  const profileAveraged = minSamplesPerPeriod * (2 * screenHalfWidth / fringeSpacing) > maxProfileIntervals;

  return {
    wavelength, slitSpacing, slitWidth, screenDistance, screenHalfWidth, probeX,
    probe: intensityAt(parameters, probeX),
    fringeSpacing,
    fraunhoferNumber,
    farFieldValid: fraunhoferNumber <= farFieldLimit,
    profileAveraged,
  };
}

function meanPattern(result, from, to) {
  // Composite two-point Gauss quadrature. Use at least 24 integration samples
  // per shortest central fringe when the plot cannot show individual bands.
  const count = Math.max(3, Math.ceil(12 * (to - from) / result.fringeSpacing));
  const step = (to - from) / count;
  const offset = step / (2 * Math.sqrt(3));
  let intensity = 0;
  let envelope = 0;
  for (let index = 0; index < count; index += 1) {
    const center = from + (index + 0.5) * step;
    const left = patternAt(result, center - offset);
    const right = patternAt(result, center + offset);
    intensity += left.intensity + right.intensity;
    envelope += left.envelope + right.envelope;
  }
  return { intensity: intensity / (2 * count), envelope: envelope / (2 * count) };
}

export function getScreenProfile(result) {
  const half = result.screenHalfWidth;
  const minimumIntervals = minSamplesPerPeriod * (2 * half / result.fringeSpacing);
  const intervals = result.profileAveraged ? maxProfileIntervals : Math.max(256, 2 * Math.ceil(minimumIntervals / 2));
  const halfBin = half / intervals;
  return Array.from({ length: intervals + 1 }, (_, index) => {
    const x = half * (2 * index / intervals - 1);
    const point = result.profileAveraged
      ? meanPattern(result, Math.max(-half, x - halfBin), Math.min(half, x + halfBin))
      : patternAt(result, x);
    return { x, intensity: point.intensity, envelope: point.envelope };
  });
}

export function getYoungPlots(result, profile = getScreenProfile(result)) {
  const averaging = result.profileAveraged
    ? " At this zoom, each value is a local spatial average and the point probe is reported separately."
    : "";
  const plots = [
    {
      id: "intensity-position",
      title: "Double-slit intensity across the screen",
      yLabel: "Relative intensity (I/I₀)",
      note: "Interference bands sit inside the diffraction envelope.",
      quantity: "intensity",
    },
    {
      id: "envelope-position",
      title: "Diffraction envelope across the screen",
      yLabel: "Relative envelope",
      note: "The finite width of each slit determines the envelope that bounds the interference bands.",
      quantity: "envelope",
    },
  ];
  return plots.map(({ quantity, note, ...descriptor }) => ({
    ...descriptor,
    xLabel: "Screen position (mm)",
    note: note + averaging,
    points: profile.map((point) => ({ x: point.x * 1000, y: point[quantity] })),
    current: result.profileAveraged ? null : { x: result.probe.x * 1000, y: result.probe[quantity] },
  }));
}
