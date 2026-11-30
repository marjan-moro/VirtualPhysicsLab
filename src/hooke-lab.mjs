import {
  createHookeModel,
  defaultParameters,
  getHookePlots,
  parameterDefinitions,
  solveHooke,
  springTravelLimit,
} from "./hooke.mjs";
import { downloadCsv, drawPlot, format, sampleCurve, serializeCsv } from "./lab-tools.mjs";

const topologyLabels = { single: "Single spring", series: "Two springs in series", parallel: "Two springs in parallel" };
const controlLabels = { force: "Set holding force", displacement: "Set displacement" };
const forceTarget = 12;
const forceTolerance = 0.1;
const resultFields = [
  ["effectiveStiffness", "Effective stiffness", "N/m"],
  ["force", "Holding force", "N"],
  ["restoringForce", "Spring restoring force", "N"],
  ["displacement", "Displacement", "m"],
  ["energy", "Stored elastic energy", "J"],
];
const measurementFields = [
  ["topology", "Configuration"],
  ["control", "Input mode"],
  ["stiffnessA", "Spring A stiffness (N/m)"],
  ["stiffnessB", "Spring B stiffness (N/m)"],
  ["effectiveStiffness", "Effective stiffness (N/m)"],
  ["force", "Holding force (N)"],
  ["restoringForce", "Restoring force (N)"],
  ["displacement", "Displacement (m)"],
  ["energy", "Total stored energy (J)"],
  ["forceA", "Spring A balancing force (N)"],
  ["displacementA", "Spring A displacement (m)"],
  ["energyA", "Spring A stored energy (J)"],
  ["forceB", "Spring B balancing force (N)"],
  ["displacementB", "Spring B displacement (m)"],
  ["energyB", "Spring B stored energy (J)"],
];

function numberField(key) {
  const { label, unit, min, max } = parameterDefinitions[key];
  const help = key === "force" || key === "displacement" ? "hooke-limit hooke-error" : "hooke-error";
  return `<label class="lab-field" id="hooke-field-${key}">${label} <span>(${unit})</span>
    <input type="number" name="${key}" min="${min}" max="${max}" step="any" aria-describedby="${help}" required>
  </label>`;
}

function selectField(name, label, options) {
  return `<label class="lab-field">${label}
    <select name="${name}">
      ${Object.entries(options).map(([value, title]) => `<option value="${value}">${title}</option>`).join("")}
    </select>
  </label>`;
}

function labMarkup() {
  return `
    <div class="lab-bench">
      <form class="lab-controls lab-panel" aria-label="Spring parameters" novalidate>
        <h3>Parameters</h3>
        ${selectField("topology", "Spring configuration", topologyLabels)}
        ${numberField("stiffnessA")}
        ${numberField("stiffnessB")}
        ${selectField("control", "Input mode", controlLabels)}
        ${numberField("force")}
        ${numberField("displacement")}
        <label class="lab-field"><span id="hooke-slider-label"></span>
          <input id="hooke-control-slider" type="range" class="lab-range" step="any" aria-describedby="hooke-limit">
        </label>
        <p class="lab-help" id="hooke-limit"></p>
        <p class="lab-help">Positive inputs stretch the spring assembly. Negative inputs compress it.</p>
        <p class="lab-error" id="hooke-error" role="status" hidden></p>
        <div class="lab-actions">
          <button type="button" id="hooke-zero">Set zero load</button>
          <button type="button" id="hooke-reset">Reset parameters</button>
        </div>
      </form>
      <section class="lab-panel" aria-labelledby="hooke-spring-heading">
        <h3 id="hooke-spring-heading">Spring equilibrium</h3>
        <div id="hooke-results">
          <figure class="lab-figure">
            <div id="hooke-scene"></div>
            <figcaption>The dashed line marks the unloaded endpoint. The applied holding force balances the restoring force. Arrow lengths are scaled for the current configuration. Spring sizes are schematic.</figcaption>
          </figure>
          <dl class="lab-results" aria-label="Calculated spring results">
            ${resultFields.map(([key, label]) => `<div><dt>${label}</dt><dd id="hooke-${key}"></dd></div>`).join("")}
          </dl>
          <div class="lab-table-scroll" tabindex="0" role="region" aria-label="Individual spring readings">
            <table class="lab-table">
              <caption>Individual spring readings</caption>
              <thead><tr><th scope="col">Spring</th><th scope="col">Displacement (m)</th><th scope="col">Balancing force (N)</th><th scope="col">Stored energy (J)</th></tr></thead>
              <tbody id="hooke-components"></tbody>
            </table>
          </div>
        </div>
        <p class="lab-help" id="hooke-unavailable" hidden>Enter a valid setting to display the spring equilibrium.</p>
      </section>
    </div>
    <section class="lab-panel lab-plot" id="hooke-plots" aria-labelledby="hooke-plot-heading">
      <div class="lab-card-heading">
        <h3 id="hooke-plot-heading">Spring response</h3>
        <label class="lab-field">Plot
          <select id="hooke-plot-select"></select>
        </label>
      </div>
      <p class="lab-help" id="hooke-plot-note"></p>
      <div class="lab-chart" id="hooke-plot"></div>
      <div class="lab-plot-controls">
        <label class="lab-field">Read plot value
          <input id="hooke-cursor" class="lab-range" type="range" min="0" max="100" step="0.1" value="50">
        </label>
        <p id="hooke-plot-reading"></p>
      </div>
      <p class="lab-model-key"><span aria-hidden="true">◆</span> Current setting</p>
      <p class="lab-model-key hooke-measurement-key" id="hooke-measurement-key" hidden><span aria-hidden="true">○</span> Recorded readings for this spring configuration</p>
    </section>
    <section class="lab-panel" aria-labelledby="hooke-measurements-heading">
      <div class="lab-card-heading">
        <h3 id="hooke-measurements-heading">Measurements</h3>
        <div class="lab-actions">
          <button type="button" id="hooke-record" class="lab-primary">Record measurement</button>
          <button type="button" id="hooke-export">Export CSV</button>
          <button type="button" id="hooke-clear">Clear measurements</button>
        </div>
      </div>
      <p class="lab-help" id="hooke-measurement-status" role="status">No measurements recorded.</p>
      <div class="lab-table-scroll" id="hooke-measurements" tabindex="0" role="region" aria-label="Recorded spring measurements" hidden>
        <table class="lab-table">
          <caption>Equilibrium readings. The CSV includes the inputs, assembly outputs, and individual spring readings in SI units.</caption>
          <thead><tr>
            <th scope="col">Trial</th><th scope="col">Configuration</th><th scope="col">Stiffness (N/m)</th>
            <th scope="col">Displacement (m)</th><th scope="col">Holding force (N)</th><th scope="col">Energy (J)</th>
          </tr></thead>
          <tbody></tbody>
        </table>
      </div>
    </section>
    <section class="lab-panel" aria-labelledby="hooke-challenges-heading">
      <h3 id="hooke-challenges-heading">Challenges</h3>
      <div class="lab-challenges">
        <article>
          <h4>Hold the spring in compression</h4>
          <p>Set the displacement or holding force so it takes ${forceTarget} N to hold the springs in compression, within ${forceTolerance} N.</p>
          <button type="button" id="hooke-check-force">Check compression</button>
          <p class="lab-challenge-response" id="hooke-force-feedback" role="status" hidden></p>
        </article>
        <article>
          <h4>Measure the force–displacement slope</h4>
          <p>Record a compression reading and a stretch reading with the same spring configuration and stiffnesses. Use the two points to calculate the effective stiffness.</p>
          <button type="button" id="hooke-check-slope">Check recorded readings</button>
          <p class="lab-challenge-response" id="hooke-slope-feedback" role="status" hidden></p>
        </article>
      </div>
    </section>`;
}

function springPath(start, end, y) {
  const straight = 7;
  const width = end - start - 2 * straight;
  const zigzags = Array.from({ length: 15 }, (_, index) => (
    `L${start + straight + width * (index + 1) / 16},${y + (index % 2 ? 9 : -9)}`
  )).join("");
  return `M${start},${y} H${start + straight}${zigzags} L${end - straight},${y} H${end}`;
}

function springDiagram(state) {
  const anchor = 42;
  const middle = 109;
  const nominalPixels = 106;
  const pixelsPerMeter = 400;
  const series = state.topology === "series";
  const parallel = state.topology === "parallel";
  const nominalEnd = anchor + nominalPixels * (series ? 2 : 1);
  const end = nominalEnd + state.displacement * pixelsPerMeter;
  const joint = anchor + nominalPixels + state.springs[0].displacement * pixelsPerMeter;
  const condition = state.displacement === 0 ? "unloaded" : state.displacement > 0 ? "stretched" : "compressed";
  const length = 50 * Math.abs(state.force) / state.forceLimit;
  const springs = series
    ? [[anchor, joint, middle], [joint, end, middle]]
    : parallel
      ? [[anchor, end, middle - 22], [anchor, end, middle + 22]]
      : [[anchor, end, middle]];
  const forces = state.force === 0 ? "" : `
    <path class="hooke-applied" d="M${end},57 H${end + Math.sign(state.force) * length}" marker-end="url(#hooke-applied-tip)"/>
    <path class="hooke-restoring" d="M${end},161 H${end + Math.sign(state.restoringForce) * length}" marker-end="url(#hooke-restoring-tip)"/>`;
  const links = series
    ? `<circle class="hooke-junction" cx="${joint}" cy="${middle}" r="4"/>`
    : parallel ? `<path class="hooke-clamp" d="M${end},${middle - 24} V${middle + 24}"/>` : "";
  return `<svg class="lab-diagram hooke-diagram" viewBox="0 0 444 195" role="img" aria-labelledby="hooke-diagram-title hooke-diagram-desc">
    <title id="hooke-diagram-title">${topologyLabels[state.topology]} at equilibrium</title>
    <desc id="hooke-diagram-desc">The spring assembly is ${condition}. Displacement is ${format(state.displacement)} meters. The holding force is ${format(state.force)} newtons and the spring restoring force is ${format(state.restoringForce)} newtons.</desc>
    <defs>
      <marker id="hooke-applied-tip" markerWidth="7" markerHeight="7" refX="6.5" refY="3.5" orient="auto" markerUnits="userSpaceOnUse"><path class="hooke-applied-tip" d="M0 0L7 3.5L0 7Z"/></marker>
      <marker id="hooke-restoring-tip" markerWidth="7" markerHeight="7" refX="6.5" refY="3.5" orient="auto" markerUnits="userSpaceOnUse"><path class="hooke-restoring-tip" d="M0 0L7 3.5L0 7Z"/></marker>
    </defs>
    <rect width="444" height="195" class="lab-scene-bg"/>
    <path class="hooke-clamp" d="M${anchor},81 V139"/>
    <path class="hooke-ground" d="M${anchor},81l-14 14 m14-2l-14 14 m14-2l-14 14 m14-2l-14 14 m14-2l-14 14"/>
    <path class="hooke-zero-line" d="M${nominalEnd},71 V149"/>
    <text class="hooke-neutral" x="${nominalEnd}" y="77" text-anchor="middle">x = 0</text>
    ${springs.map(([start, stop, y], index) => `<path class="hooke-coil" d="${springPath(start, stop, y)}"/>
      <text class="hooke-spring-label" x="${(start + stop) / 2}" y="${y - 13}" text-anchor="middle">${state.springs[index].id}</text>`).join("")}
    ${links}
    <circle class="hooke-junction" cx="${end}" cy="${middle}" r="5"/>
    ${forces}
    <text class="hooke-force-label hooke-force-label-applied" x="18" y="36">Holding force</text>
    <text class="hooke-force-label hooke-force-label-restoring" x="18" y="183">Spring restoring force</text>
    <text class="hooke-neutral" x="426" y="183" text-anchor="end">Positive x →</text>
  </svg>`;
}

function configurationKey(state) {
  return [state.topology, state.stiffnessA, state.topology === "single" ? null : state.stiffnessB].join(":");
}

function snapshot(state) {
  const [first, second] = state.springs;
  return {
    topology: topologyLabels[state.topology],
    key: configurationKey(state),
    control: controlLabels[state.control],
    stiffnessA: state.stiffnessA,
    stiffnessB: second ? state.stiffnessB : null,
    effectiveStiffness: state.effectiveStiffness,
    force: state.force,
    restoringForce: state.restoringForce,
    displacement: state.displacement,
    energy: state.energy,
    forceA: first.force,
    displacementA: first.displacement,
    energyA: first.energy,
    forceB: second?.force,
    displacementB: second?.displacement,
    energyB: second?.energy,
  };
}

export function mountLab(root) {
  root.classList.add("lab", "hooke-lab");
  root.innerHTML = labMarkup();

  const find = (selector) => root.querySelector(selector);
  const form = find("form");
  const input = (name) => form.elements.namedItem(name);
  const limit = find("#hooke-limit");
  const error = find("#hooke-error");
  const slider = find("#hooke-control-slider");
  const zero = find("#hooke-zero");
  const selector = find("#hooke-plot-select");
  const cursor = find("#hooke-cursor");
  const chart = find("#hooke-plot");
  const record = find("#hooke-record");
  const download = find("#hooke-export");
  const clear = find("#hooke-clear");
  const forceCheck = find("#hooke-check-force");
  const slopeCheck = find("#hooke-check-slope");
  const forceFeedback = find("#hooke-force-feedback");
  const slopeFeedback = find("#hooke-slope-feedback");
  const measurements = [];
  let state;

  function updatePlot() {
    if (!state) return;
    const plots = getHookePlots(state);
    if (!selector.options.length) {
      selector.innerHTML = plots.map(({ id, title }) => `<option value="${id}">${title}</option>`).join("");
    }
    const plot = plots.find(({ id }) => id === selector.value);
    const selectedY = plot.id === "force-displacement" ? "force" : "energy";
    const overlay = measurements.filter(({ key }) => key === configurationKey(state))
      .map((row) => ({ x: row.displacement, y: row[selectedY] }));
    const sample = sampleCurve(plot.points, Number(cursor.value) / 100);
    const reading = `${plot.xLabel} · ${format(sample.x)}  |  ${plot.yLabel} · ${format(sample.y)}`;
    cursor.setAttribute("aria-valuetext", reading);
    find("#hooke-plot-reading").textContent = reading;
    find("#hooke-plot-note").textContent = plot.note;
    find("#hooke-measurement-key").hidden = overlay.length === 0;
    chart.innerHTML = drawPlot({ ...plot, measurements: overlay }, sample, chart.clientWidth);
  }

  function readNumber(key) {
    const field = input(key);
    const valid = field.validity.valid;
    field.setAttribute("aria-invalid", String(!valid));
    if (!valid) {
      const { label, unit, min, max } = parameterDefinitions[key];
      throw new RangeError(`Enter ${label.toLowerCase()} from ${min} to ${max} ${unit}.`);
    }
    return field.valueAsNumber;
  }

  function updateState() {
    const topology = input("topology").value;
    const control = input("control").value;
    const useSecond = topology !== "single";
    input("stiffnessB").disabled = !useSecond;
    find("#hooke-field-stiffnessB").hidden = !useSecond;
    for (const key of ["force", "displacement"]) {
      input(key).disabled = key !== control;
      find(`#hooke-field-${key}`).hidden = key !== control;
    }

    let issue = "";
    let model;
    state = null;
    const { label, unit } = parameterDefinitions[control];
    find("#hooke-slider-label").textContent = `Adjust ${label.toLowerCase()} (${unit})`;
    try {
      const parameters = {
        topology,
        control,
        stiffnessA: readNumber("stiffnessA"),
        stiffnessB: useSecond ? readNumber("stiffnessB") : defaultParameters.stiffnessB,
      };
      model = createHookeModel(parameters);
      const max = control === "force" ? model.forceLimit : model.displacementLimit;
      slider.min = -max;
      slider.max = max;
      slider.value = input(control).value || 0;
      limit.textContent = `This setup supports ${format(-max)} to ${format(max)} ${unit}. Each spring can move up to ${format(springTravelLimit)} m either way.`;
      parameters[control] = readNumber(control);
      state = solveHooke(parameters);
    } catch (problem) {
      if (!(problem instanceof RangeError)) throw problem;
      issue = problem.message;
      if (model) input(control).setAttribute("aria-invalid", "true");
    }

    slider.disabled = !model;
    zero.disabled = !model;
    limit.hidden = !model;
    error.textContent = issue;
    error.hidden = !issue;
    find("#hooke-results").hidden = !state;
    find("#hooke-unavailable").hidden = Boolean(state);
    find("#hooke-plots").hidden = !state;
    [record, forceCheck, slopeCheck].forEach((button) => { button.disabled = !state; });
    forceFeedback.hidden = true;
    slopeFeedback.hidden = true;
    slider.setAttribute("aria-valuetext", `${format(Number(slider.value))} ${unit}`);
    if (!state) return;

    find("#hooke-scene").innerHTML = springDiagram(state);
    for (const [key, , resultUnit] of resultFields) {
      find(`#hooke-${key}`).textContent = `${format(state[key])} ${resultUnit}`;
    }
    find("#hooke-components").innerHTML = state.springs.map((spring) => `<tr>
      <th scope="row">${spring.id}</th><td>${format(spring.displacement)}</td>
      <td>${format(spring.force)}</td><td>${format(spring.energy)}</td>
    </tr>`).join("");
    updatePlot();
  }

  function updateMeasurements() {
    const count = measurements.length;
    download.disabled = !count;
    clear.disabled = !count;
    find("#hooke-measurements").hidden = !count;
    find("#hooke-measurement-status").textContent = count
      ? `${count} measurement${count === 1 ? "" : "s"} recorded in this session.`
      : "No measurements recorded.";
    find("#hooke-measurements tbody").innerHTML = measurements.map((row, index) => `<tr>
      <th scope="row">${index + 1}</th><td>${row.topology}</td><td>${format(row.effectiveStiffness)}</td>
      <td>${format(row.displacement)}</td><td>${format(row.force)}</td><td>${format(row.energy)}</td>
    </tr>`).join("");
    slopeFeedback.hidden = true;
    updatePlot();
  }

  function reset() {
    for (const [key, value] of Object.entries(defaultParameters)) input(key).value = value;
    if (selector.options.length) selector.selectedIndex = 0;
    cursor.value = 50;
    updateState();
  }

  form.addEventListener("submit", (event) => event.preventDefault());
  form.addEventListener("input", (event) => {
    if (event.target.type === "number") updateState();
  });
  input("topology").addEventListener("change", updateState);
  input("control").addEventListener("change", () => {
    const control = input("control").value;
    if (state) input(control).value = state[control];
    updateState();
  });
  slider.addEventListener("input", () => {
    input(input("control").value).value = slider.value;
    updateState();
  });
  zero.addEventListener("click", () => {
    input(input("control").value).value = 0;
    updateState();
  });
  find("#hooke-reset").addEventListener("click", reset);
  selector.addEventListener("change", updatePlot);
  cursor.addEventListener("input", updatePlot);
  record.addEventListener("click", () => {
    measurements.push(snapshot(state));
    updateMeasurements();
  });
  download.addEventListener("click", () => {
    downloadCsv("hooke-elasticity.csv", serializeCsv(
      ["Trial", ...measurementFields.map(([, label]) => label)],
      measurements.map((row, index) => [index + 1, ...measurementFields.map(([key]) => row[key])]),
    ));
  });
  clear.addEventListener("click", () => {
    measurements.length = 0;
    updateMeasurements();
    if (!record.disabled) record.focus();
  });
  forceCheck.addEventListener("click", () => {
    forceFeedback.textContent = Math.abs(state.force + forceTarget) <= forceTolerance
      ? `Correct. The spring assembly is compressed, with ${format(state.force)} N of holding force.`
      : `The holding force is ${format(state.force)} N. Aim for −${forceTarget} N to keep the assembly in compression.`;
    forceFeedback.hidden = false;
  });
  slopeCheck.addEventListener("click", () => {
    const key = configurationKey(state);
    const compression = measurements.find((row) => row.key === key && row.displacement < 0);
    const stretch = measurements.find((row) => row.key === key && row.displacement > 0);
    if (compression && stretch) {
      const slope = (stretch.force - compression.force) / (stretch.displacement - compression.displacement);
      slopeFeedback.textContent = `Your recorded slope is ${format(slope)} N/m. Divide the change in holding force by the change in displacement to find the effective stiffness.`;
    } else {
      slopeFeedback.textContent = "Record one negative and one positive displacement for the current configuration, using the same stiffness values.";
    }
    slopeFeedback.hidden = false;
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
