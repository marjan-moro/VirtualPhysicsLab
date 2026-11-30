export const content = [
  {
    id: "question",
    title: "How much force stretches a spring?",
    level: "explore",
    paragraphs: [
      "Hang one weight from a spring and mark where the end settles. If you double the weight, does it stretch twice as far? The answer is yes while the spring behaves linearly. The stiffness describes how much extra force is needed for each extra meter of extension.",
      "This rule can turn a spring into a force scale. Calibrate its extension using known loads, then use the marks to read the force of an unknown load. With a vertical spring, a hanging mass at rest applies its weight mg.",
    ],
  },
  {
    id: "history",
    title: "From an anagram to a published law",
    level: "explore",
    paragraphs: [
      "In 1676, Robert Hooke included an encoded statement of his theory of elasticity in the postscript to A Description of Helioscopes, and Some Other Instruments. He printed the letters ceiiinosssttuu as an anagram.",
      "In 1678, he published the solution, ut tensio sic vis, in Lectures de Potentia Restitutiva, or Of Spring, Explaining the Power of Springing Bodies. The phrase translates as “as the extension, so the force.” The timeline uses the publication date of this explicit statement and its accompanying experiments.",
    ],
    references: [
      {
        label: "Robert Hooke, A Description of Helioscopes, and Some Other Instruments (1676), ETH Library scan",
        url: "https://www.e-rara.ch/doi/10.3931/e-rara-2171",
      },
      {
        label: "Robert Hooke, Lectures de Potentia Restitutiva, or Of Spring (1678), digitized edition",
        url: "https://archive.org/details/bim_early-english-books-1641-1700_lectures-de-potentia-res_hooke-robert_1678",
      },
      {
        label: "American Institute of Physics, Introducing Laws of Physics",
        url: "https://www.aip.org/library/ex-libris-universum/introducing-laws-of-physics",
      },
    ],
  },
  {
    id: "apparatus",
    title: "Testing a coil with weights",
    level: "explore",
    paragraphs: [
      "Hooke described a test using metal wire wound into a helix with loops at both ends. He instructed readers to suspend the coil from one loop and attach weights to the other. He specified measuring extension relative to the length of the coil hanging under its own weight.",
      "His published illustration also shows a watch spring and a straight wire as examples. Hooke used the proportional rule to propose a spring balance. In a modern trial, apply several known loads, wait for the spring to settle, and record the end position each time. Subtract the reading at zero added load before estimating stiffness.",
    ],
    references: [
      {
        label: "Sachiko Kusukawa, ‘A Sincere Hand and a Faithful Eye’, figure 7 and discussion",
        url: "https://api.repository.cam.ac.uk/server/api/core/bitstreams/62c71967-db09-4da7-a290-e8d174721f51/content",
      },
    ],
  },
  {
    id: "signs",
    title: "Holding force and restoring force",
    level: "understand",
    paragraphs: [
      "Take the spring axis as the coordinate line, positive away from the fixed support. Let x = 0 at the moving end’s unloaded position. An extension has x > 0, and a compression has x < 0. A spring with positive stiffness k acts back toward its unloaded position.",
      "The force that the spring exerts on the moving end is the restoring force. The external force required to hold that end in static equilibrium has the opposite sign. On a graph of holding force against displacement, the slope is +k. On a graph of spring force against displacement, the slope is −k.",
    ],
    equations: [
      { text: "F_spring = −kx,    F_hold = +kx", description: "Signed forces in newtons. Stiffness k is measured in newtons per meter and displacement x in meters." },
      { text: "k = ΔF_hold / Δx", description: "Estimate stiffness from the slope of the linear region using two distinct displacement measurements." },
    ],
    references: [
      {
        label: "OpenStax, College Physics, §16.1: Hooke’s Law and elastic potential energy",
        url: "https://openstax.org/books/college-physics/pages/16-1-hookes-law-stress-and-strain-revisited",
      },
    ],
  },
  {
    id: "arrangements",
    title: "Springs in series and parallel",
    level: "understand",
    paragraphs: [
      "Two springs in series are connected end to end. At equilibrium, each transmits the same axial force through the ideal connector. The end travel is the sum of both spring displacements. The softer spring moves farther under that common force.",
      "Two springs in parallel share the same end displacement through an ideal rigid attachment. Their forces add. Each spring carries a share of the total force proportional to its stiffness. Both rules apply to signed extension and compression in the ideal model.",
    ],
    equations: [
      { text: "1 / k_series = 1 / k_A + 1 / k_B", description: "Series compliance is the sum of the individual compliances. The equivalent stiffness is smaller than either spring’s stiffness." },
      { text: "k_parallel = k_A + k_B", description: "Parallel stiffness is the sum of the individual spring stiffnesses." },
    ],
    references: [
      {
        label: "University of California, Santa Barbara, Mass-Springs in Series and Parallel",
        url: "https://web.physics.ucsb.edu/~lecturedemonstrations/Composer/Pages/32.33.html",
      },
    ],
  },
  {
    id: "energy",
    title: "Stored elastic energy",
    level: "understand",
    paragraphs: [
      "Move the spring end slowly from its unloaded position to displacement x. The work done by the external force is the area given by integrating holding force over displacement. For a linear spring that area gives a quadratic energy curve. Equal amounts of extension and compression store equal energies.",
      "For several ideal springs, add the energy of each spring using its own displacement. From the endpoints of the configuration, the result is the energy of one spring with the equivalent stiffness.",
    ],
    equations: [
      { text: "U = ∫₀ˣ F_hold(q) dq = ½kx²", description: "Elastic energy in joules relative to the unloaded spring. q is the displacement along the loading path." },
      { text: "U_total = ½k_A x_A² + ½k_B x_B² = ½k_eq x²", description: "Energy in a two-spring configuration, with x the displacement at its moving end and x_A and x_B the individual displacements." },
    ],
  },
  {
    id: "worked-example",
    title: "Compare three setups at 20 N",
    level: "understand",
    paragraphs: [
      "Set spring A to 200 N/m and apply a holding force of +20 N. Its displacement is +0.100 m, its restoring force is −20 N, and it stores 1.00 J.",
      "Add spring B with stiffness 300 N/m. In series, both springs transmit 20 N. A extends 0.100 m and B extends about 0.0667 m, for a total of about 0.1667 m and 1.67 J stored. The equivalent stiffness is 120 N/m.",
      "With the same two springs in parallel, the equivalent stiffness is 500 N/m. Both extend 0.040 m, A carries 8 N and B carries 12 N, and they store 0.40 J together.",
    ],
  },
  {
    id: "materials",
    title: "Stiffness, modulus, and yielding",
    level: "simulate",
    paragraphs: [
      "Spring stiffness is a property of a particular part or assembly. Young’s modulus E characterizes the material’s small-strain axial response in a specified direction. For a uniform straight specimen, the part’s axial stiffness increases with cross-sectional area and decreases with initial length. A coil has different geometry and needs its own stiffness relation.",
      "The proportional limit marks where a straight-line stress–strain approximation ceases to hold. Elastic deformation can still be reversible on a curved part of that relation. Yielding leaves a permanent change in shape after unloading. A physical spring’s limits depend on its material, construction, and loading.",
    ],
    equations: [
      { text: "σ = F / A,    ε = ΔL / L₀,    σ = Eε", description: "Nominal axial stress in pascals, dimensionless axial strain, and the linear elastic constitutive relation." },
      { text: "k_axial = EA / L₀", description: "Axial stiffness of a uniform straight specimen with cross-sectional area A and initial length L₀, under small uniaxial strain." },
    ],
    references: [
      {
        label: "OpenStax, University Physics, §12.3: Stress, Strain, and Elastic Modulus",
        url: "https://openstax.org/books/university-physics-volume-1/pages/12-3-stress-strain-and-elastic-modulus",
      },
      {
        label: "OpenStax, University Physics, §12.4: Elasticity and Plasticity",
        url: "https://openstax.org/books/university-physics-volume-1/pages/12-4-elasticity-and-plasticity",
      },
    ],
  },
  {
    id: "model",
    title: "What the equilibrium model covers",
    level: "simulate",
    paragraphs: [
      "The model solves one-dimensional static equilibrium using ideal linear springs with constant positive stiffness. Force control calculates end displacement from a prescribed holding force. Displacement control calculates the force required to maintain a prescribed end position. Both describe the same equilibrium curve.",
      "The lab treats the springs and connectors as massless and assumes their supports and attachments stay aligned. Each spring has a modeled travel of up to 0.15 m in either direction. This is a limit of the virtual setup. A real spring’s proportional or elastic limit must be established for that spring.",
      "The model excludes dynamic oscillations, hysteresis, yielding, coil contact, and buckling. All recorded readings are calculations for the chosen inputs. A physical test would also depend on load calibration, the displacement reference, alignment, and the precision of the measurements.",
    ],
  },
];
