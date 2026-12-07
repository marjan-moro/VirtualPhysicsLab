import { defaultParameters, getPinholePlot, parameterDefinitions, solvePinhole } from "./ibn-al-haytham.mjs";
import { downloadCsv, drawPlot, format, sampleCurve, serializeCsv } from "./lab-tools.mjs";

const sourceLabels = { top: "Upper", center: "Middle", bottom: "Lower" };
const sourceIds = Object.keys(sourceLabels);
const measurementFields = [
  ["sourceDistance", "Source to opening (m)"],
  ["screenDistance", "Opening to screen (m)"],
  ["sourceSeparation", "Upper-to-lower source spacing (m)"],
  ["apertureWidth", "Aperture width (m)"],
  ["magnification", "Signed magnification"],
  ["imageSeparation", "Upper-to-lower image spacing (m)"],
  ["blurWidth", "Geometric footprint width (m)"],
  ...sourceIds.flatMap((id) => {
    const label = sourceLabels[id];
    return [
      [`${id}Active`, `${label} source on`],
      [`${id}ImageY`, `${label} source image center (m)`],
      [`${id}Min`, `${label} source footprint bottom (m)`],
      [`${id}Max`, `${label} source footprint top (m)`],
    ];
  }),
];

function fieldScale(key) {
  return key === "apertureWidth" ? 1000 : 1;
}

function fieldUnit(key) {
  return key === "apertureWidth" ? "mm" : parameterDefinitions[key].unit;
}

function numberField(key) {
  const { label, min, max } = parameterDefinitions[key];
  const scale = fieldScale(key);
  return `<label class="lab-field">${label} <span>(${fieldUnit(key)})</span>
    <input name="${key}" type="number" min="${min * scale}" max="${max * scale}" step="any" required
      aria-describedby="ibn-error">
  </label>`;
}

function labMarkup() {
  return `
    <div class="lab-bench">
      <form class="lab-controls lab-panel" aria-label="Pinhole camera parameters" novalidate>
        <h3>Parameters</h3>
        ${Object.keys(parameterDefinitions).map(numberField).join("")}
        <fieldset class="ibn-source-controls">
          <legend>Light sources</legend>
          ${sourceIds.map((id) => `<label>
            <input id="ibn-source-${id}" name="source-${id}" type="checkbox" checked>
            <span>${sourceLabels[id]} source</span>
          </label>`).join("")}
        </fieldset>
        <p class="lab-help">Each source sends rays through the same opening. Turn sources on and off to see which screen patches they produce.</p>
        <p class="lab-error" id="ibn-error" role="status" hidden></p>
        <div class="lab-actions"><button type="button" id="ibn-reset">Reset parameters</button></div>
      </form>
      <section class="lab-panel" aria-labelledby="ibn-layout-heading">
        <h3 id="ibn-layout-heading">Rays through the aperture</h3>
        <div id="ibn-results">
          <figure class="lab-figure">
            <div id="ibn-diagram"></div>
            <figcaption>Solid rays pass through the aperture center. Dashed rays pass through its edges. The horizontal and vertical axes are scaled independently to fit.</figcaption>
          </figure>
          <dl class="lab-results" aria-label="Pinhole geometry results">
            <div><dt>Signed magnification</dt><dd id="ibn-magnification"></dd></div>
            <div><dt>Outer image separation</dt><dd id="ibn-image-separation"></dd></div>
            <div><dt>Footprint width per point</dt><dd id="ibn-blur-width"></dd></div>
            <div><dt>Sources on</dt><dd id="ibn-active-count"></dd></div>
          </dl>
          <p class="lab-help">A negative magnification indicates an inverted image. Outer image separation is the distance between the upper and lower sources’ projected centers. These geometry values describe the current setup, including when a source is off.</p>
        </div>
        <p class="lab-help" id="ibn-unavailable" hidden>Enter valid parameters to trace the rays.</p>
      </section>
    </div>
    <section class="lab-panel" id="ibn-image-panel" aria-labelledby="ibn-image-heading">
      <h3 id="ibn-image-heading">Image on the screen</h3>
      <div class="ibn-image-grid">
        <figure class="lab-figure">
          <div id="ibn-screen"></div>
          <figcaption>Bars show illuminated height intervals. The shapes match each active source to its projected center. This is a geometric view of height.</figcaption>
        </figure>
        <div class="lab-table-scroll" tabindex="0" role="region" aria-label="Image positions and footprints">
          <table class="lab-table">
            <caption>Positive heights are above the optical axis. Source and screen heights use the same sign convention.</caption>
            <thead><tr><th scope="col">Source</th><th scope="col">State</th><th scope="col">Source height (cm)</th>
              <th scope="col">Image center (cm)</th><th scope="col">Lit interval (cm)</th></tr></thead>
            <tbody id="ibn-source-results"></tbody>
          </table>
          <p class="lab-help">The model traces straight rays through an ideal aperture. Diffraction also affects real small openings.</p>
        </div>
      </div>
    </section>
    <section class="lab-panel lab-plot" id="ibn-plot-panel" aria-labelledby="ibn-plot-heading">
      <h3 id="ibn-plot-heading">Aperture and footprint width</h3>
      <p class="lab-help" id="ibn-plot-note"></p>
      <div class="lab-chart" id="ibn-plot"></div>
      <div class="lab-plot-controls">
        <label class="lab-field">Read plot value
          <input type="range" id="ibn-cursor" class="lab-range" min="0" max="100" step="0.1" value="0">
        </label>
        <p id="ibn-plot-reading"></p>
      </div>
      <p class="lab-model-key"><span aria-hidden="true">◆</span> Current aperture</p>
      <p class="lab-model-key" id="ibn-measurement-key" hidden><span aria-hidden="true">○</span> Recorded readings at these distances</p>
    </section>
    <section class="lab-panel" aria-labelledby="ibn-measurements-heading">
      <div class="lab-card-heading">
        <h3 id="ibn-measurements-heading">Measurements</h3>
        <div class="lab-actions">
          <button type="button" id="ibn-record" class="lab-primary">Record measurement</button>
          <button type="button" id="ibn-export">Export CSV</button>
          <button type="button" id="ibn-clear">Clear measurements</button>
        </div>
      </div>
      <p class="lab-help" id="ibn-measurement-status" role="status">No measurements recorded.</p>
      <div class="lab-table-scroll" id="ibn-measurements" tabindex="0" role="region" aria-label="Recorded pinhole measurements" hidden>
        <table class="lab-table">
          <caption>Calculated geometry and active sources for each reading. The CSV includes active source footprints in SI units.</caption>
          <thead><tr><th scope="col">Trial</th><th scope="col">Aperture (mm)</th><th scope="col">Magnification</th>
            <th scope="col">Footprint (mm)</th><th scope="col">Sources on</th></tr></thead>
          <tbody></tbody>
        </table>
      </div>
    </section>
    <section class="lab-panel" aria-labelledby="ibn-challenges-heading">
      <h3 id="ibn-challenges-heading">Challenges</h3>
      <div class="lab-challenges">
        <article>
          <h4>Trace the sources</h4>
          <p>Switch off the source that produces the projected center below the optical axis. Keep the other two on.</p>
          <button type="button" id="ibn-check-source">Check source choice</button>
          <p id="ibn-source-feedback" class="lab-challenge-response" role="status" hidden></p>
        </article>
        <article>
          <h4>Make a same-size image</h4>
          <p>Adjust the distances until the outer images are as far apart as the outer sources. Keep both outer sources on. Aim for a magnification within 0.02 of −1.</p>
          <button type="button" id="ibn-check-size">Check image size</button>
          <p id="ibn-size-feedback" class="lab-challenge-response" role="status" hidden></p>
        </article>
      </div>
    </section>`;
}

function sourceMark(id, x, y) {
  if (id === "top") return `<circle class="ibn-mark" cx="${x}" cy="${y}" r="4.4"/>`;
  if (id === "center") return `<rect class="ibn-mark" x="${x - 4}" y="${y - 4}" width="8" height="8"/>`;
  return `<path class="ibn-mark" d="M${x},${y - 5} l5,5 -5,5 -5,-5 z"/>`;
}

function sourceDescription(state, active) {
  if (!active.size) return "All sources are off. The screen is dark in this model.";
  return state.sources.filter(({ id }) => active.has(id)).map((source) =>
    `${sourceLabels[source.id]} source projects at ${format(100 * source.imageY)} centimeters.`,
  ).join(" ");
}

function opticalLayout(state, active) {
  const sourceX = 36;
  const screenX = 510;
  const top = 36;
  const bottom = 174;
  const center = (top + bottom) / 2;
  const maxY = Math.max(...state.sources.flatMap(({ y, footprint }) =>
    [Math.abs(y), Math.abs(footprint.min), Math.abs(footprint.max)]));
  const along = (worldX) => sourceX + (screenX - sourceX) * (worldX + state.sourceDistance) /
    (state.sourceDistance + state.screenDistance);
  const vertical = (worldY) => center - worldY * (bottom - top) / (2.2 * maxY);
  const aperture = along(0);
  const openingTop = vertical(state.apertureWidth / 2);
  const openingBottom = vertical(-state.apertureWidth / 2);

  const rays = state.sources.filter(({ id }) => active.has(id)).map(({ id, rays: points }) => `
    <g class="ibn-signal ibn-signal-${id}">
      ${Object.entries(points).map(([kind, { source, aperture: opening, screen }]) => `<path
        class="ibn-ray${kind === "center" ? " ibn-central" : " ibn-edge"}"
        d="M${along(source.x)},${vertical(source.y)} L${along(opening.x)},${vertical(opening.y)} L${along(screen.x)},${vertical(screen.y)}"/>`
      ).join("")}
    </g>`).join("");

  const sources = state.sources.map(({ id, y, imageY, footprint }) => {
    const on = active.has(id);
    return `<g class="ibn-signal ibn-signal-${id}${on ? "" : " ibn-inactive"}">
      ${sourceMark(id, sourceX, vertical(y))}
      ${on ? `<path class="ibn-footprint" d="M${screenX},${vertical(footprint.max)} V${vertical(footprint.min)}"/>
        ${sourceMark(id, screenX, vertical(imageY))}` : ""}
    </g>`;
  }).join("");

  return `<svg class="lab-diagram ibn-ray-diagram" viewBox="0 0 546 210" role="img" aria-labelledby="ibn-diagram-title ibn-diagram-desc">
    <title id="ibn-diagram-title">Side view of light rays passing through an aperture</title>
    <desc id="ibn-diagram-desc">The aperture is between the source plane and screen. Solid rays travel through the center of the aperture. Dashed rays travel through its edges. ${sourceDescription(state, active)}</desc>
    <rect width="546" height="210" class="lab-scene-bg"/>
    <path class="ibn-axis" d="M22,${center}H524"/>
    <path class="ibn-plane-guide" d="M${sourceX},${top}V${bottom}"/>
    <path class="ibn-screen-line" d="M${screenX},${top}V${bottom}"/>
    ${rays}
    <path class="ibn-aperture-wall" d="M${aperture},${top}V${openingTop} M${aperture},${openingBottom}V${bottom}"/>
    ${sources}
    <text class="ibn-axis-label" x="19" y="24">Sources</text>
    <text class="ibn-axis-label" x="527" y="24" text-anchor="end">Screen</text>
    <text class="ibn-axis-label" x="${aperture}" y="195" text-anchor="middle">Opening</text>
  </svg>`;
}

function screenImage(state, active) {
  const center = 102;
  const maxY = Math.max(...state.sources.flatMap(({ footprint }) =>
    [Math.abs(footprint.min), Math.abs(footprint.max)]));
  const vertical = (worldY) => center - 72 * worldY / maxY;
  const footprints = state.sources.filter(({ id }) => active.has(id)).map(({ id, imageY, footprint }) => `
    <g class="ibn-signal ibn-signal-${id}">
      <rect class="ibn-screen-fill" x="92" y="${vertical(footprint.max)}" width="100"
        height="${vertical(footprint.min) - vertical(footprint.max)}"/>
      <path class="ibn-screen-center" d="M92,${vertical(imageY)}H192"/>
      ${sourceMark(id, 142, vertical(imageY))}
    </g>`).join("");

  return `<svg class="lab-diagram ibn-screen-diagram" viewBox="0 0 276 204" role="img" aria-labelledby="ibn-screen-title ibn-screen-desc">
    <title id="ibn-screen-title">Projected positions on the image screen</title>
    <desc id="ibn-screen-desc">${sourceDescription(state, active)} Bars show the possible illuminated height at each point.</desc>
    <rect width="276" height="204" class="lab-scene-bg"/>
    <rect class="ibn-image-background" x="87" y="23" width="110" height="158" rx="4"/>
    ${footprints}
    <path class="ibn-axis" d="M76,${center}H202"/>
    <text class="ibn-axis-label" x="215" y="32">+y</text>
    <text class="ibn-axis-label" x="215" y="${center + 4}">0</text>
    <text class="ibn-axis-label" x="215" y="177">−y</text>
  </svg>`;
}

function sourceMarker(id) {
  return `<svg class="ibn-table-mark ibn-signal ibn-signal-${id}" aria-hidden="true" viewBox="0 0 16 16">
    ${sourceMark(id, 8, 8)}
  </svg>`;
}

function snapshot(state, active) {
  const projected = {};
  for (const { id, imageY, footprint } of state.sources) {
    const on = active.has(id);
    projected[`${id}Active`] = on;
    projected[`${id}ImageY`] = on ? imageY : null;
    projected[`${id}Min`] = on ? footprint.min : null;
    projected[`${id}Max`] = on ? footprint.max : null;
  }
  return { ...state, ...projected, activeCount: active.size };
}

export function mountLab(root) {
  root.classList.add("lab", "ibn-lab");
  root.innerHTML = labMarkup();

  const find = (selector) => root.querySelector(selector);
  const form = find("form");
  const input = (name) => form.elements.namedItem(name);
  const sources = sourceIds.map((id) => find(`#ibn-source-${id}`));
  const error = find("#ibn-error");
  const record = find("#ibn-record");
  const download = find("#ibn-export");
  const clear = find("#ibn-clear");
  const chart = find("#ibn-plot");
  const cursor = find("#ibn-cursor");
  const sourceCheck = find("#ibn-check-source");
  const sizeCheck = find("#ibn-check-size");
  const sourceFeedback = find("#ibn-source-feedback");
  const sizeFeedback = find("#ibn-size-feedback");
  const measurements = [];
  let state;
  let active;

  function updatePlot() {
    if (!state) return;
    const plot = getPinholePlot(state);
    const sameDistances = (row) =>
      row.sourceDistance === state.sourceDistance && row.screenDistance === state.screenDistance;
    const marks = measurements.filter(sameDistances).map((row) => ({
      x: 1000 * row.apertureWidth,
      y: 1000 * row.blurWidth,
    }));
    const sample = sampleCurve(plot.points, Number(cursor.value) / 100);
    const reading = `${plot.xLabel} · ${format(sample.x)} | ${plot.yLabel} · ${format(sample.y)}`;
    cursor.setAttribute("aria-valuetext", reading);
    find("#ibn-plot-note").textContent = plot.note;
    find("#ibn-plot-reading").textContent = reading;
    find("#ibn-measurement-key").hidden = marks.length === 0;
    chart.innerHTML = drawPlot({ ...plot, measurements: marks }, sample, chart.clientWidth);
  }

  function updateImage() {
    active = new Set(sourceIds.filter((id) => find(`#ibn-source-${id}`).checked));
    record.disabled = !state || active.size === 0;
    sourceFeedback.hidden = true;
    sizeFeedback.hidden = true;
    if (!state) return;

    find("#ibn-active-count").textContent = `${active.size} of ${sourceIds.length}`;
    find("#ibn-diagram").innerHTML = opticalLayout(state, active);
    find("#ibn-screen").innerHTML = screenImage(state, active);
    find("#ibn-source-results").innerHTML = state.sources.map(({ id, y, imageY, footprint }) => {
      const on = active.has(id);
      return `<tr><th scope="row"><span class="ibn-source-name">${sourceMarker(id)} ${sourceLabels[id]}</span></th>
        <td>${on ? "On" : "Off"}</td><td>${format(100 * y)}</td>
        <td>${on ? format(100 * imageY) : "—"}</td>
        <td>${on ? `${format(100 * footprint.min)} to ${format(100 * footprint.max)}` : "—"}</td></tr>`;
    }).join("");
  }

  function updateState() {
    const parameters = {};
    let issue = "";
    for (const [key, { label }] of Object.entries(parameterDefinitions)) {
      const field = input(key);
      const valid = field.validity.valid;
      field.setAttribute("aria-invalid", String(!valid));
      if (!valid && !issue) {
        issue = `Enter ${label.toLowerCase()} from ${field.min} to ${field.max} ${fieldUnit(key)}.`;
      }
      parameters[key] = field.valueAsNumber / fieldScale(key);
    }

    state = null;
    if (!issue) {
      try {
        state = solvePinhole(parameters);
      } catch (problem) {
        if (!(problem instanceof RangeError)) throw problem;
        issue = problem.message;
      }
    }

    error.textContent = issue;
    error.hidden = !issue;
    find("#ibn-results").hidden = !state;
    find("#ibn-image-panel").hidden = !state;
    find("#ibn-plot-panel").hidden = !state;
    find("#ibn-unavailable").hidden = Boolean(state);
    [sourceCheck, sizeCheck].forEach((button) => { button.disabled = !state; });
    updateImage();
    if (!state) return;

    find("#ibn-magnification").textContent = format(state.magnification);
    find("#ibn-image-separation").textContent = `${format(100 * state.imageSeparation)} cm`;
    find("#ibn-blur-width").textContent = `${format(1000 * state.blurWidth)} mm`;
    updatePlot();
  }

  function updateMeasurements() {
    const count = measurements.length;
    download.disabled = !count;
    clear.disabled = !count;
    find("#ibn-measurements").hidden = !count;
    find("#ibn-measurement-status").textContent = count
      ? `${count} measurement${count === 1 ? "" : "s"} recorded in this session.`
      : "No measurements recorded.";
    find("#ibn-measurements tbody").innerHTML = measurements.map((row, index) => `<tr>
      <th scope="row">${index + 1}</th><td>${format(1000 * row.apertureWidth)}</td>
      <td>${format(row.magnification)}</td><td>${format(1000 * row.blurWidth)}</td><td>${row.activeCount}</td>
    </tr>`).join("");
    updatePlot();
  }

  function reset() {
    for (const [key, value] of Object.entries(defaultParameters)) input(key).value = value * fieldScale(key);
    sources.forEach((box) => { box.checked = true; });
    cursor.value = 0;
    updateState();
  }

  form.addEventListener("submit", (event) => event.preventDefault());
  form.addEventListener("input", (event) => {
    if (event.target.type === "number") updateState();
  });
  sources.forEach((box) => box.addEventListener("change", updateImage));
  find("#ibn-reset").addEventListener("click", reset);
  cursor.addEventListener("input", updatePlot);
  record.addEventListener("click", () => {
    measurements.push(snapshot(state, active));
    updateMeasurements();
  });
  download.addEventListener("click", () => {
    downloadCsv("ibn-al-haytham-pinhole.csv", serializeCsv(
      ["Trial", ...measurementFields.map(([, label]) => label)],
      measurements.map((row, index) => [index + 1, ...measurementFields.map(([key]) => row[key])]),
    ));
  });
  clear.addEventListener("click", () => {
    measurements.length = 0;
    updateMeasurements();
    if (!record.disabled) record.focus();
  });
  sourceCheck.addEventListener("click", () => {
    sourceFeedback.textContent = !active.has("top") && active.has("center") && active.has("bottom")
      ? "Correct. An upper source’s center ray reaches the screen below the optical axis."
      : "Follow the center ray that ends below the axis back through the aperture. Switch off only its source.";
    sourceFeedback.hidden = false;
  });
  sizeCheck.addEventListener("click", () => {
    if (!active.has("top") || !active.has("bottom")) {
      sizeFeedback.textContent = "Switch on both outer sources to compare their projected centers.";
    } else {
      const reading = `Current magnification is ${format(state.magnification)}.`;
      sizeFeedback.textContent = Math.abs(state.magnification + 1) <= 0.02
        ? `Correct. ${reading} Equal source and screen distances give a same-size inverted image.`
        : `${reading} Bring the source and screen distances closer to equality.`;
    }
    sizeFeedback.hidden = false;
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
