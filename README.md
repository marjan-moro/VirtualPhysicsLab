# Physics Through Time

Physics Through Time is a historical physics timeline and browser-based virtual laboratory. Browse milestones by era, scientific category, difficulty, and lab availability. The published labs cover static buoyancy, estimating Earth’s circumference from shadows, pinhole imaging, inclined-plane motion, spring elasticity, and optical interference.

## Develop

Use Node.js 22 or newer and npm. The local preview also uses Python 3. The site has zero npm dependencies.

```sh
npm test
npm run build
npm run dev
```

Open `http://localhost:3000/` for the timeline. The lab routes follow `/experiments/<slug>/#virtual-lab`, with slugs `archimedes`, `eratosthenes`, `ibn-al-haytham`, `galileo`, `hooke`, and `young`. Run `npm run build` after edits while the preview server is running, then reload the page.

## Host or link from a website

Run `npm run build` and publish the contents of `dist/` to a static host. Use a host that serves `index.html` for directory URLs and JavaScript modules with a JavaScript MIME type. Relative links allow the same output to work at the root of a domain or under a subdirectory. The repository tracks the source and regenerates `dist/` on demand.

A physics or engineering website can link to the hosted timeline, chapter, or lab. For example, if the output is hosted under `/physics-through-time/`, a link can open the lab directly.

```html
<a href="/physics-through-time/experiments/archimedes/#virtual-lab">
  Open the Archimedes virtual laboratory
</a>
```

If the host permits framing, use the same URL with a descriptive iframe title and enough height for the laboratory controls.

```html
<iframe
  src="/physics-through-time/experiments/archimedes/#virtual-lab"
  title="Archimedes’ principle virtual laboratory"
  width="100%"
  height="1000"
  loading="lazy"
></iframe>
```

## Repository map

| Path | Purpose |
| --- | --- |
| `src/catalog.mjs` | Historical milestone metadata and references |
| `src/registry.mjs` | Era and category definitions, validation, search, navigation, and lazy module loaders |
| `scripts/build.mjs` | Static timeline and shared experiment page templates |
| `src/timeline.mjs`, `src/experiment.mjs` | Timeline filtering and lesson-level interactions |
| `src/archimedes-content.mjs` | Sourced lesson sections, equations, and model assumptions |
| `src/archimedes.mjs` | DOM-independent parameters, solver, and plot data |
| `src/lab.mjs` | Archimedes controls, tank visualization, and measurement collection |
| `src/eratosthenes-content.mjs` | Sourced chapter on historical accounts, geometry, and assumptions |
| `src/eratosthenes.mjs` | Forward shadow prediction and inverse geometry in SI units |
| `src/eratosthenes-lab.mjs`, `src/eratosthenes-lab.css` | Shadow measurement controls and diagrams |
| `src/ibn-al-haytham-content.mjs` | Sourced account of light propagation and the dark-room experiments |
| `src/ibn-al-haytham.mjs` | Geometric ray paths, image magnification, and finite-aperture footprints |
| `src/ibn-al-haytham-lab.mjs`, `src/ibn-al-haytham-lab.css` | Pinhole experiment controls, ray diagram, and measurements |
| `src/galileo-content.mjs` | Sourced account of the inclined plane and the kinematic and rolling models |
| `src/galileo.mjs` | Incline dynamics, analytic solution, finish event, energy and plot data |
| `src/galileo-lab.mjs`, `src/galileo-lab.css` | Incline visualization, playback, controls, and trial measurements |
| `src/hooke-content.mjs` | Sourced account of Hooke’s experiments, force balance, and linear elasticity |
| `src/hooke.mjs` | Signed static equilibrium, spring configurations, and analytical plots |
| `src/hooke-lab.mjs`, `src/hooke-lab.css` | Spring visualizations, measurement overlays, controls, and trials |
| `src/young-content.mjs` | Sourced account of Young’s experiments and the modern two-slit model |
| `src/young.mjs` | Fraunhofer intensity, fringe geometry, and screen sampling in SI units |
| `src/young-lab.mjs`, `src/young-lab.css` | Optical fringe visualization, screen probe, measurement data, and challenges |
| `src/fixed-step-clock.mjs` | Fixed physics ticks independent of render-frame pacing |
| `src/lab-tools.mjs` | Shared plot rendering, cursor sampling, and CSV export |
| `tests/` | Registry, physics, and integration checks |

The site builds published lessons into shareable directories. Planned experiments are discoverable as timeline entries. The laboratory module loads on its experiment page. Learn how to add and publish a milestone in the [authoring guide](docs/AUTHORING.md).

## Current scope

- Archimedes, Eratosthenes, Ibn al-Haytham, Galileo, Hooke, and Young have published lessons and laboratories. The other 68 catalog entries are planned milestones.
- The Archimedes model solves static vertical force balance for a rigid upright cuboid in a stationary, uniform-density liquid with constant gravity and a fixed free surface. The lesson documents the geometry, sign conventions, and a worked analytical check.
- Dynamic buoyancy, drag, rotation, additional geometries, and finite-tank effects remain future stages.
- The Eratosthenes lab models a spherical Earth, two sites on a shared meridian, and parallel sunlight at local solar noon. The lesson discusses how this idealization differs from the ancient accounts.
- The Ibn al-Haytham lab uses straight rays from independently switchable point sources through a thin aperture. It models image inversion, magnification, and geometric blur. Wave diffraction and image brightness are outside the model.
- The Galileo lab compares an ideal uniform sphere rolling without slipping with a frictionless slider, both released from rest. A fixed 1/120 s physics step drives playback regardless of frame rate. The model assumes constant gravity and incline angle and ends the calculation at the marked finish.
- The Hooke lab compares a single spring with two in series or parallel under prescribed force or displacement. It models ideal static linear springs over a bounded range in tension and compression. Material yield, buckling, coil contact, and dynamics are outside the model.
- The Young lab models two identical slits under coherent monochromatic illumination and plots far-field intensity relative to the center. It shows how slit width shapes the diffraction envelope and flags settings where the far-field approximation is weak.
- All six labs keep measurements in the current page session and support CSV export. Newton’s prism and the Cavendish experiment are the next laboratory priorities.
