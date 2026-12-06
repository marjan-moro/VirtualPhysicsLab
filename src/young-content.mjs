export const content = [
  {
    id: "question",
    title: "How can two beams of light make a dark band?",
    level: "explore",
    paragraphs: [
      "Shine light of one wavelength onto two narrow openings and look at a distant screen. Each opening lets light spread into the region illuminated by the other. Where the waves reach the screen in step, they reinforce each other. Where equal waves arrive half a cycle out of step, they cancel.",
      "As you move across the screen, one path becomes longer and the other shorter. The changing phase difference produces alternating bright and dark bands. Each slit’s finite width also controls how the brightness fades away from the center.",
    ],
  },
  {
    id: "history",
    title: "Young’s studies of light and colour",
    level: "explore",
    paragraphs: [
      "Isaac Newton’s observations of colours in thin films were among the cases Thomas Young set out to explain. Young used the superposition of waves to connect bright and dark regions with differences in the distances travelled by light.",
      "Young presented his ideas in the Bakerian lecture On the Theory of Light and Colours on 12 November 1801. It appeared in the Royal Society’s Philosophical Transactions in 1802. He read a later Bakerian lecture, Experiments and Calculations Relative to Physical Optics, on 24 November 1803. That report, which describes the narrow-card experiment, appeared in print in 1804.",
    ],
    references: [
      {
        label: "Thomas Young, On the Theory of Light and Colours, Philosophical Transactions, 1802",
        url: "https://doi.org/10.1098/rstl.1802.0004",
      },
      {
        label: "Thomas Young, Experiments and Calculations Relative to Physical Optics, Philosophical Transactions, 1804",
        url: "https://upload.wikimedia.org/wikipedia/commons/9/96/Philosophical_transactions_of_the_Royal_Society_of_London._1804._%28IA_s3id13528420%29.pdf#page=15",
      },
    ],
  },
  {
    id: "apparatus",
    title: "Sunlight and the two edges of a card",
    level: "explore",
    paragraphs: [
      "In the 1803 account, Young reflected sunlight through a needle hole in paper covering an opening in a window shutter. He placed a narrow strip of card in the beam and observed coloured bands in its shadow. Light spreading past both edges could reach the same point.",
      "Young checked their origin by intercepting the light passing one edge. The fringes inside the strip’s shadow disappeared. In his published lectures of 1807 he also described two very small holes or slits as a simple way to produce the effect. The virtual lab uses two illuminated slits of finite width and monochromatic light.",
    ],
    references: [
      {
        label: "Royal Society Archives, Young’s manuscript of the 1803 Bakerian lecture",
        url: "https://makingscience.royalsociety.org/items/l-and-p_12_60",
      },
      {
        label: "Thomas Young, A Course of Lectures on Natural Philosophy and the Mechanical Arts, vol. I, pp. 463–464, 1807",
        url: "https://wellcomecollection.org/works/mrw2a6vh",
      },
      {
        label: "J. D. Mollon, The Origins of the Concept of Interference, 2002",
        url: "https://vision.psychol.cam.ac.uk/jdmollon/papers/Mollon%282002%29Interference.pdf",
      },
    ],
  },
  {
    id: "phase",
    title: "Path difference and fringe spacing",
    level: "understand",
    paragraphs: [
      "Take the screen coordinate x as positive to the right along the slit separation. Let x = 0 directly opposite the midpoint between the slits. The slit-to-screen distance is L, the slit center spacing is d, and the wavelength is λ. The observation angle θ is positive toward positive x.",
      "Define the signed path difference Δ as the distance from the left slit center minus that from the right slit center. It is positive to the right of center. In the far field, the rays from the two centers toward a given point are nearly parallel. Projecting the center spacing onto their direction gives the approximation Δ ≈ d sin θ.",
      "For in-phase illumination at the slits, a whole number of wavelengths of path difference gives constructive interference. A half-integer number gives cancellation for equal amplitudes. Near the center, sin θ ≈ x/L, so advancing one fringe order changes x by about λL/d. Farther from the center the screen spacing grows because x = L tan θ.",
    ],
    equations: [
      { text: "θ = atan2(x, L),    Δ ≈ d sin θ", description: "Signed observation angle in radians and signed difference in path length in meters." },
      { text: "φ = 2πΔ / λ", description: "Signed phase lag of the left path relative to the right path, in radians." },
      { text: "d sin θ = mλ,    d sin θ = (m + ½)λ", description: "Constructive and destructive conditions for the two slit-center waves, with integer order m. A finite forward screen position requires |sin θ| < 1." },
      { text: "Δx ≈ λL / d     (|x| ≪ L)", description: "Approximate screen fringe spacing near the optical axis." },
    ],
    references: [
      {
        label: "OpenStax, University Physics, §3.1, Young’s Double-Slit Interference",
        url: "https://openstax.org/books/university-physics-volume-3/pages/3-1-youngs-double-slit-interference",
      },
    ],
  },
  {
    id: "diffraction",
    title: "Why the bright bands fade",
    level: "understand",
    paragraphs: [
      "Two equally illuminated slits of width a each contribute light across their full opening. The relative phase varies across each slit in the direction θ. Summing these contributions gives an amplitude proportional to sinc(πa sin θ/λ) from each slit. Summing the two slit amplitudes gives a cosine factor from their separation. Intensity is proportional to the squared magnitude of the combined amplitude.",
      "The sinc-squared term is the single-slit diffraction envelope. Narrowing the slits broadens this envelope. The cosine-squared term gives the faster interference fringes. An interference order disappears if it lands on a zero of the envelope. Away from the center, the envelope’s slope can also shift the peaks of the full pattern from the constructive-interference angles.",
    ],
    equations: [
      { text: "sinc(u) = sin(u) / u,    sinc(0) = 1", description: "The zero-argument value is the continuous limit." },
      { text: "I(x) / I(0) = cos²(πd sin θ / λ) × sinc²(πa sin θ / λ)", description: "Normalized intensity for two identical slits in the scalar far-field model." },
      { text: "a sin θ = nλ,    n = ±1, ±2, …", description: "Diffraction envelope zeros when the corresponding angle lies in the screen’s forward field of view." },
    ],
    references: [
      {
        label: "OpenStax, University Physics, §4.3, Double-Slit Diffraction",
        url: "https://openstax.org/books/university-physics-volume-3/pages/4-3-double-slit-diffraction",
      },
    ],
  },
  {
    id: "worked-example",
    title: "Predict a green-light pattern",
    level: "understand",
    paragraphs: [
      "Use wavelength 550 nm, slit center spacing 0.25 mm, slit width 0.05 mm, and screen distance 2.00 m. The near-center fringe spacing is 4.40 mm. The first interference minima lie about 2.20 mm to either side of center, where the path difference is half a wavelength in magnitude.",
      "The first envelope zeros occur at about ±22.0 mm. Since the slit spacing is five times the slit width, those envelope zeros remove the fifth constructive order on both sides. At the center the normalized intensity is 1 by definition.",
      "To estimate an unknown wavelength with a known slit spacing and screen distance, measure the distance between several near-center interference fringes, divide by the number of intervals, and rearrange the fringe-spacing formula. Very dim bands near an envelope zero are poor landmarks. A physical reading is also affected by screen alignment, slit dimensions, and detector resolution.",
    ],
  },
  {
    id: "applications",
    title: "From fringes to measurements",
    level: "explore",
    paragraphs: [
      "Interferometers compare light that travels along two paths. A change in the distance or refractive index along one path changes the phase difference and shifts the interference signal. In a Michelson interferometer, light travels to a mirror and back, so a mirror movement of half a wavelength changes the round-trip path by a full wavelength. Counting these cycles is one way to measure displacement precisely.",
      "Adding many regularly spaced slits produces a diffraction grating. Its sharp principal maxima send different wavelengths in different directions, which allows a spectrometer to separate and identify them.",
    ],
    references: [
      {
        label: "NIST, The NIST Length Scale Interferometer",
        url: "https://nvlpubs.nist.gov/nistpubs/jres/104/3/html/j43bee.htm",
      },
      {
        label: "OpenStax, University Physics, §4.4, Diffraction Gratings",
        url: "https://openstax.org/books/university-physics-volume-3/pages/4-4-diffraction-gratings",
      },
    ],
  },
  {
    id: "model",
    title: "What the far-field model predicts",
    level: "simulate",
    paragraphs: [
      "The lab evaluates a one-dimensional scalar diffraction profile for coherent monochromatic illumination of two identical rectangular slits. Illumination is uniform and in phase across both openings. The model reports relative intensity, with no absolute power calibration. It excludes polarization effects, near-field structure, and angle-dependent geometric factors for irradiance on a flat screen.",
      "The Fraunhofer approximation drops the quadratic variation of propagation phase across the aperture. To flag when that variation may be significant, the lab uses a Fresnel number based on the full horizontal aperture span d + a. A value above 0.1 triggers a warning about the far-field assumption. This threshold is a modeling guide. The approximation improves as the neglected phase becomes smaller.",
      "Far-field validity and the small-angle approximation are separate. The lab maps angle to screen position with the tangent, so it can show nonuniform spacing away from the axis within the limits of the angular model. The near-axis spacing formula is an approximation even at screen distances for which the Fraunhofer model is appropriate.",
      "The screen profile uses at least 16 sample intervals per near-axis fringe period while it can resolve the pattern. When this would require more than 1,536 intervals, the display switches to local spatial averages, integrated over small bins to avoid suggesting false bands. The probe and recorded measurements still use the intensity evaluated at the specified position.",
    ],
    equations: [
      { text: "F = [(d + a) / 2]² / (λL)", description: "Dimensionless Fresnel number for the modeled horizontal aperture. The neglected on-axis phase at the outer edge is approximately πF radians." },
    ],
    references: [
      {
        label: "TU Delft, Interactive Optics, Scalar Diffraction Optics",
        url: "https://interactivetextbooks.tudelft.nl/tn2421/content/Chap6_Diffraction/DiffractiveOptics_2022_01Clean.html",
      },
    ],
  },
];
