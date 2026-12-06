import {
  defaultParameters,
  farFieldLimit,
  getScreenProfile,
  getYoungPlots,
  parameterDefinitions,
  solveYoung,
} from "./young.mjs";
import { downloadCsv, drawPlot, format, sampleCurve, serializeCsv } from "./lab-tools.mjs";

const displayUnits = {
  wavelength: { power: -9, unit: "nm" },
  slitSpacing: { power: -6, unit: "µm" },
  slitWidth: { power: -6, unit: "µm" },
  screenDistance: { power: 0, unit: "m" },
  screenHalfWidth: { power: -3, unit: "mm" },
  probeX: { power: -3, unit: "mm" },
};
const opticalKeys = ["wavelength", "slitSpacing", "slitWidth", "screenDistance"];
const measurementFields = [
  ["wavelength", "Wavelength (m)"],
  ["slitSpacing", "Slit center separation (m)"],
  ["slitWidth", "Slit width (m)"],
  ["screenDistance", "Screen distance (m)"],
  ["screenHalfWidth", "Screen half-width (m)"],
  ["probeX", "Probe position (m)"],
  ["angle", "Probe angle (rad)"],
  ["pathDifference", "Signed path difference (m)"],
  ["intensity", "Normalized intensity"],
  ["envelope", "Normalized diffraction envelope"],
  ["interference", "Normalized interference factor"],
  ["fringeSpacing", "Approximate near-axis fringe spacing (m)"],
  ["fraunhoferNumber", "Fraunhofer number"],
  ["farFieldValid", "Within far-field criterion"],
];

// Shift the exponent in decimal so an exact displayed boundary such as
// 50 µm becomes 0.00005 m even on floating-point rounding boundaries.
function shiftDecimal(value, exponent) {
  const [digits, power] = value.toExponential().split("e");
  return Number(`${digits}e${Number(power) + exponent}`);
}

function displayValue(key, meters) {
  return shiftDecimal(meters, -displayUnits[key].power);
}

function numberField(key) {
  const { label, min, max } = parameterDefinitions[key];
  return `<label class="lab-field">${label} <span>(${displayUnits[key].unit})</span>
    <input name="${key}" type="number" min="${displayValue(key, min)}" max="${displayValue(key, max)}"
      step="any" required aria-describedby="young-error">
  </label>`;
}

function labMarkup() {
  return `
    <div class="lab-bench">
      <form class="lab-panel lab-controls" aria-label="Double-slit parameters" novalidate>
        <h3>Parameters</h3>
        <fieldset>
          <legend>Light and slits</legend>
          ${numberField("wavelength")}
          ${numberField("slitSpacing")}
          ${numberField("slitWidth")}
        </fieldset>
        <fieldset>
          <legend>Detection screen</legend>
          ${numberField("screenDistance")}
          ${numberField("screenHalfWidth")}
          ${numberField("probeX")}
          <label class="lab-field">Read plot value · probe position (mm)
            <input id="young-probe-slider" type="range" class="lab-range" step="any" aria-describedby="young-probe-help">
          </label>
          <p class="lab-help" id="young-probe-help">Zero is the center of the screen. Positive positions lie to the right.</p>
        </fieldset>
        <p class="lab-error" id="young-error" role="status" hidden></p>
        <div class="lab-actions">
          <button type="button" id="young-center">Center probe</button>
          <button type="button" id="young-reset">Reset parameters</button>
        </div>
      </form>
      <section class="lab-panel" aria-labelledby="young-screen-heading">
        <h3 id="young-screen-heading">Screen intensity</h3>
        <div id="young-results">
          <figure class="lab-figure">
            <div id="young-screen"></div>
            <figcaption>The grayscale shows normalized intensity from 0 (dark) to 1 (bright). The vertical marker locates the probe.</figcaption>
          </figure>
          <p class="lab-help young-model-note" id="young-averaged" hidden>The fringes are very closely spaced across this screen width. The strip and plots show local averages. The probe results report the intensity at an exact position.</p>
          <dl class="lab-results" aria-label="Probe and model results">
            <div><dt>Normalized intensity</dt><dd id="young-intensity"></dd></div>
            <div><dt>Diffraction envelope at probe</dt><dd id="young-envelope"></dd></div>
            <div><dt>Path difference at probe</dt><dd id="young-path-difference"></dd></div>
            <div><dt>Approx. near-axis fringe spacing</dt><dd id="young-fringe-spacing"></dd></div>
            <div><dt>Fraunhofer number</dt><dd id="young-fraunhofer-number"></dd></div>
          </dl>
          <p class="lab-help young-model-note" id="young-validity" role="status"></p>
        </div>
        <p class="lab-help" id="young-unavailable" hidden>Enter a valid setup to display the screen pattern.</p>
      </section>
    </div>
    <section class="lab-panel lab-plot" id="young-plots" aria-labelledby="young-plot-heading">
      <div class="lab-card-heading">
        <h3 id="young-plot-heading">Intensity profile</h3>
        <label class="lab-field">Plot
          <select id="young-plot-select"></select>
        </label>
      </div>
      <p class="lab-help" id="young-plot-note"></p>
      <div class="lab-chart" id="young-plot"></div>
      <p id="young-plot-reading" class="lab-model-key young-plot-reading"></p>
      <p class="lab-model-key" id="young-measurement-key" hidden><span aria-hidden="true">○</span> Recorded readings for this setup</p>
    </section>
    <section class="lab-panel" aria-labelledby="young-measurements-heading">
      <div class="lab-card-heading">
        <h3 id="young-measurements-heading">Measurements</h3>
        <div class="lab-actions">
          <button type="button" id="young-record" class="lab-primary">Record measurement</button>
          <button type="button" id="young-export">Export CSV</button>
          <button type="button" id="young-clear">Clear measurements</button>
        </div>
      </div>
      <p class="lab-help" id="young-measurement-status" role="status">No measurements recorded.</p>
      <div class="lab-table-scroll" id="young-measurements" tabindex="0" role="region" aria-label="Recorded intensity measurements" hidden>
        <table class="lab-table">
          <caption>Calculated probe readings. The CSV includes all physical inputs and outputs in SI units, along with the far-field criterion result.</caption>
          <thead><tr>
            <th scope="col">Trial</th><th scope="col">Wavelength (nm)</th><th scope="col">Probe (mm)</th>
            <th scope="col">Normalized intensity</th><th scope="col">Envelope</th><th scope="col">Fringe spacing (mm)</th>
          </tr></thead>
          <tbody></tbody>
        </table>
      </div>
    </section>
    <section class="lab-panel" aria-labelledby="young-challenges-heading">
      <h3 id="young-challenges-heading">Challenges</h3>
      <div class="lab-challenges">
        <article>
          <h4>Find the first interference minimum</h4>
          <p>Move the probe off center until the absolute path difference is within 0.025 wavelengths of half a wavelength.</p>
          <button type="button" id="young-check-dark">Check probe position</button>
          <p class="lab-challenge-response" id="young-dark-feedback" role="status" hidden></p>
        </article>
        <article>
          <h4>Set the fringe spacing</h4>
          <p>Adjust the light, slits, or screen distance to get a near-axis spacing of 5 mm, within 0.1 mm. Keep the model within its far-field criterion.</p>
          <button type="button" id="young-check-spacing">Check fringe spacing</button>
          <p class="lab-challenge-response" id="young-spacing-feedback" role="status" hidden></p>
        </article>
      </div>
    </section>`;
}

// Encode normalized linear intensity as a gray sRGB signal.
function gray(intensity) {
  const signal = intensity <= 0.0031308 ? 12.92 * intensity : 1.055 * intensity ** (1 / 2.4) - 0.055;
  const channel = Math.round(255 * signal);
  return `rgb(${channel} ${channel} ${channel})`;
}

function screenMarkup(profile, halfWidth) {
  const stops = profile.map(({ x, intensity }) => (
    `<stop offset="${(x + halfWidth) / (2 * halfWidth)}" stop-color="${gray(intensity)}"/>`
  )).join("");
  const extent = format(displayValue("screenHalfWidth", halfWidth));
  return `<svg class="lab-diagram young-screen-svg" viewBox="0 0 504 112" role="img" aria-labelledby="young-screen-title young-screen-desc">
    <title id="young-screen-title">Double-slit spatial intensity on the detection screen</title>
    <desc id="young-screen-desc"></desc>
    <defs><linearGradient id="young-brightness" color-interpolation="linearRGB">${stops}</linearGradient></defs>
    <rect width="504" height="112" class="lab-scene-bg"/>
    <rect class="young-fringe-band" x="22" y="20" width="460" height="57" fill="url(#young-brightness)"/>
    <path class="young-screen-ticks" d="M22 79v6 M252 79v6 M482 79v6"/>
    <line class="young-probe-border" x1="252" x2="252" y1="15" y2="81"/>
    <line class="young-probe-marker" x1="252" x2="252" y1="15" y2="81"/>
    <text class="young-axis-label" x="22" y="101">−${extent} mm</text>
    <text class="young-axis-label" x="252" y="101" text-anchor="middle">0</text>
    <text class="young-axis-label" x="482" y="101" text-anchor="end">${extent} mm</text>
  </svg>`;
}

function opticalKey(state) {
  return opticalKeys.map((key) => state[key]).join(":");
}

function snapshot(state) {
  const { x: probeX, angle, pathDifference, intensity, envelope, interference } = state.probe;
  return { ...state, probeX, angle, pathDifference, intensity, envelope, interference };
}

export function mountLab(root) {
  root.classList.add("lab", "young-lab");
  root.innerHTML = labMarkup();

  const find = (selector) => root.querySelector(selector);
  const form = find("form");
  const input = (name) => form.elements.namedItem(name);
  const fields = Object.keys(parameterDefinitions);
  const error = find("#young-error");
  const probeSlider = find("#young-probe-slider");
  const screen = find("#young-screen");
  const chart = find("#young-plot");
  const selector = find("#young-plot-select");
  const validity = find("#young-validity");
  const record = find("#young-record");
  const download = find("#young-export");
  const clear = find("#young-clear");
  const darkCheck = find("#young-check-dark");
  const spacingCheck = find("#young-check-spacing");
  const darkFeedback = find("#young-dark-feedback");
  const spacingFeedback = find("#young-spacing-feedback");
  const measurements = [];
  let state;
  let profile;
  let profileKey;

  function updateScreen() {
    const key = `${opticalKey(state)}:${state.screenHalfWidth}`;
    if (key !== profileKey) {
      profileKey = key;
      profile = getScreenProfile(state);
      screen.innerHTML = screenMarkup(profile, state.screenHalfWidth);
    }

    const markerX = 252 + 230 * state.probe.x / state.screenHalfWidth;
    for (const marker of screen.querySelectorAll("line")) {
      marker.setAttribute("x1", markerX);
      marker.setAttribute("x2", markerX);
    }
    const probeLocation = format(displayValue("probeX", state.probe.x));
    const patternDescription = state.profileAveraged
      ? "The grayscale strip shows local spatial averages of intensity."
      : "Bright and dark fringes extend across the screen.";
    find("#young-screen-desc").textContent =
      `${patternDescription} The probe is at ${probeLocation} millimeters and its point intensity relative to the central maximum is ${format(state.probe.intensity)}.`;
  }

  function updatePlot() {
    if (!state) return;
    const plots = getYoungPlots(state, profile);
    if (!selector.options.length) {
      selector.innerHTML = plots.map(({ id, title }) => `<option value="${id}">${title}</option>`).join("");
    }
    const plot = plots.find(({ id }) => id === selector.value);
    const yKey = plot.id === "intensity-position" ? "intensity" : "envelope";
    const sameOptics = opticalKey(state);
    const marks = state.profileAveraged ? [] : measurements
      .filter((row) => opticalKey(row) === sameOptics && Math.abs(row.probeX) <= state.screenHalfWidth)
      .map((row) => ({ x: displayValue("probeX", row.probeX), y: row[yKey] }));
    const selected = state.profileAveraged
      ? sampleCurve(plot.points, (state.probe.x / state.screenHalfWidth + 1) / 2)
      : { x: displayValue("probeX", state.probe.x), y: state.probe[yKey] };
    const reading = `${plot.xLabel} · ${format(selected.x)} | ${plot.yLabel} · ${format(selected.y)}`;
    find("#young-plot-reading").textContent = reading;
    find("#young-plot-note").textContent = plot.note;
    find("#young-measurement-key").hidden = marks.length === 0;
    chart.innerHTML = drawPlot(
      { ...plot, current: null, measurements: marks },
      selected,
      chart.clientWidth,
    );
  }

  function updateState() {
    const parameters = {};
    let issue = "";
    for (const key of fields) {
      const field = input(key);
      const valid = field.validity.valid;
      field.setAttribute("aria-invalid", String(!valid));
      if (!valid && !issue) {
        const { label } = parameterDefinitions[key];
        issue = `Enter ${label.toLowerCase()} from ${field.min} to ${field.max} ${displayUnits[key].unit}.`;
      }
      parameters[key] = shiftDecimal(field.valueAsNumber, displayUnits[key].power);
    }

    const halfWidthIsValid = input("screenHalfWidth").validity.valid;
    probeSlider.disabled = !halfWidthIsValid;
    find("#young-center").disabled = !halfWidthIsValid;
    if (halfWidthIsValid) {
      probeSlider.min = -input("screenHalfWidth").valueAsNumber;
      probeSlider.max = input("screenHalfWidth").valueAsNumber;
      probeSlider.value = input("probeX").value || 0;
      probeSlider.setAttribute("aria-valuetext", `${format(Number(probeSlider.value))} millimeters`);
    }

    state = null;
    if (!issue) {
      try {
        state = solveYoung(parameters);
      } catch (problem) {
        if (!(problem instanceof RangeError)) throw problem;
        issue = problem.message;
        if (parameters.slitWidth >= parameters.slitSpacing) input("slitWidth").setAttribute("aria-invalid", "true");
        if (Math.abs(parameters.probeX) > parameters.screenHalfWidth) input("probeX").setAttribute("aria-invalid", "true");
      }
    }

    error.textContent = issue;
    error.hidden = !issue;
    find("#young-results").hidden = !state;
    find("#young-unavailable").hidden = Boolean(state);
    find("#young-plots").hidden = !state;
    [record, darkCheck, spacingCheck].forEach((button) => { button.disabled = !state; });
    darkFeedback.hidden = true;
    spacingFeedback.hidden = true;
    if (!state) return;

    find("#young-intensity").textContent = format(state.probe.intensity);
    find("#young-envelope").textContent = format(state.probe.envelope);
    find("#young-path-difference").textContent = `${format(shiftDecimal(state.probe.pathDifference, 9))} nm`;
    find("#young-fringe-spacing").textContent = `${format(shiftDecimal(state.fringeSpacing, 3))} mm`;
    find("#young-fraunhofer-number").textContent = format(state.fraunhoferNumber);
    find("#young-averaged").hidden = !state.profileAveraged;
    validity.dataset.warning = String(!state.farFieldValid);
    const message = state.farFieldValid
      ? `This setup meets the lab’s far-field criterion (F ≤ ${farFieldLimit}).`
      : `F exceeds ${farFieldLimit}. The far-field pattern shown here can differ from the actual near-field pattern.`;
    if (validity.textContent !== message) validity.textContent = message;

    updateScreen();
    updatePlot();
  }

  function updateMeasurements() {
    const count = measurements.length;
    download.disabled = !count;
    clear.disabled = !count;
    find("#young-measurements").hidden = !count;
    find("#young-measurement-status").textContent = count
      ? `${count} measurement${count === 1 ? "" : "s"} recorded in this session.`
      : "No measurements recorded.";
    find("#young-measurements tbody").innerHTML = measurements.map((row, index) => `<tr>
      <th scope="row">${index + 1}</th><td>${format(displayValue("wavelength", row.wavelength))}</td>
      <td>${format(displayValue("probeX", row.probeX))}</td><td>${format(row.intensity)}</td>
      <td>${format(row.envelope)}</td><td>${format(shiftDecimal(row.fringeSpacing, 3))}</td>
    </tr>`).join("");
    updatePlot();
  }

  function reset() {
    for (const [key, value] of Object.entries(defaultParameters)) input(key).value = displayValue(key, value);
    if (selector.options.length) selector.selectedIndex = 0;
    updateState();
  }

  form.addEventListener("submit", (event) => event.preventDefault());
  form.addEventListener("input", (event) => {
    if (event.target.type === "number") updateState();
  });
  probeSlider.addEventListener("input", () => {
    input("probeX").value = probeSlider.value;
    updateState();
  });
  find("#young-center").addEventListener("click", () => {
    input("probeX").value = 0;
    updateState();
  });
  find("#young-reset").addEventListener("click", reset);
  selector.addEventListener("change", updatePlot);
  record.addEventListener("click", () => {
    measurements.push(snapshot(state));
    updateMeasurements();
  });
  download.addEventListener("click", () => {
    downloadCsv("young-double-slit.csv", serializeCsv(
      ["Trial", ...measurementFields.map(([, label]) => label)],
      measurements.map((row, index) => [index + 1, ...measurementFields.map(([key]) => row[key])]),
    ));
  });
  clear.addEventListener("click", () => {
    measurements.length = 0;
    updateMeasurements();
    if (!record.disabled) record.focus();
  });
  darkCheck.addEventListener("click", () => {
    const relativePath = Math.abs(state.probe.pathDifference / state.wavelength);
    const close = Math.abs(relativePath - 0.5) <= 0.025;
    const reading = `The absolute path difference is ${format(relativePath)} wavelengths.`;
    darkFeedback.textContent = close
      ? `Correct. ${reading} A difference of half a wavelength puts the two waves in opposition.`
      : `${reading} Move the probe toward a difference of half a wavelength.`;
    darkFeedback.hidden = false;
  });
  spacingCheck.addEventListener("click", () => {
    const millimeters = shiftDecimal(state.fringeSpacing, 3);
    const reading = `The estimated spacing is ${format(millimeters)} mm.`;
    if (!state.farFieldValid) {
      spacingFeedback.textContent = `${reading} Adjust the setup until it meets the far-field criterion first.`;
    } else {
      spacingFeedback.textContent = Math.abs(millimeters - 5) <= 0.1
        ? `Correct. ${reading}`
        : `${reading} Try adjusting the wavelength, slit separation, or screen distance.`;
    }
    spacingFeedback.hidden = false;
  });

  reset();
  updateMeasurements();
  if (typeof ResizeObserver !== "undefined") {
    const resize = new ResizeObserver(() => {
      if (chart.isConnected) updatePlot();
      else resize.disconnect();
    });
    resize.observe(chart);
  }
}
