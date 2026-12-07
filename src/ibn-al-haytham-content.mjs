export const content = [
  {
    id: "question",
    title: "Why does a small opening turn an image upside down?",
    level: "explore",
    paragraphs: [
      "Imagine three lamps at different heights shining through one small opening into a dark room. The light from the highest lamp reaches the lowest spot on the far wall. The middle lamp lights the center, and the lowest lamp lights the highest spot.",
      "A ray that passes through the middle of the opening continues straight. From a high source it must travel downward to reach the opening, and the same downward slope carries it to the far wall. The crossing of the ray paths at the opening reverses the order of the spots.",
    ],
  },
  {
    id: "history",
    title: "Light and vision in the Book of Optics",
    level: "explore",
    paragraphs: [
      "Ibn al-Haytham, also known by the Latinized name Alhazen, wrote his Book of Optics in the first half of the 11th century. The timeline uses an approximate composition range of 1028–1038. The individual dark-room trials have no securely recorded dates.",
      "Earlier thinkers proposed several explanations of sight. Some accounts described rays issuing from the eye. Ibn al-Haytham explained vision through light and colour coming from visible objects to the eye. He combined experiment and mathematical argument to investigate how light travels, reflects, and refracts.",
    ],
    references: [
      {
        label: "Cambridge University Library, Medieval Manuscripts, Peterhouse MS 209",
        url: "https://medieval.lib.cam.ac.uk/catalogue/Peterhouse/MS-PETERHOUSE-00209",
      },
      {
        label: "Mark Smith, Preface to the Critical Edition of Alhacen’s Optics",
        url: "https://dlib.biblhertz.it/perspectiva/doc01.html",
      },
      {
        label: "UNESCO, Ibn al-Haytham’s Scientific Method",
        url: "https://www.unesco.org/en/articles/ibn-al-haythams-scientific-method",
      },
    ],
  },
  {
    id: "lamps",
    title: "One opening and several lamps",
    level: "explore",
    paragraphs: [
      "In Book I, Ibn al-Haytham describes setting several lamps on one side of a small opening into a dark space and observing the wall opposite it. Separate spots appear when the opening is small enough and the lamps are spaced apart. In his account each spot lies on the straight line through the opening from its lamp.",
      "He describes screening one lamp at a time. Only the corresponding spot vanishes. Removing the screen restores it. In the proposed trial, a dark chamber with double doors gives a narrow opening, which can be reduced further by covering most of the gap.",
      "The test shows that light from each lamp maintains its own path through the common opening. In the modern ray model, each source contributes independently. On overlapping parts of the screen, illumination from ordinary independent lamps adds.",
    ],
    references: [
      {
        label: "Ibn al-Haytham, The Book of Optics, Book I, chapter 6, §§85–87, A. I. Sabra translation",
        url: "https://commons.warburg.sas.ac.uk/concern/published_works/r494vk17h?locale=en",
      },
    ],
  },
  {
    id: "eclipse",
    title: "A separate study of the eclipse image",
    level: "explore",
    paragraphs: [
      "In the separate treatise On the Shape of the Eclipse, Ibn al-Haytham studied the projected image of the Sun. He examined how image formation depended on the opening’s shape and size and on the distance to the receiving surface. A sufficiently small opening can project the crescent of a partially eclipsed Sun even if the opening itself is round.",
      "These investigations used projection to answer questions about light and images. The modern lab uses a simplified pinhole camera geometry and idealized sources to make the path of each ray easy to follow.",
    ],
    references: [
      {
        label: "Dominique Raynaud, A Critical Edition of Ibn al-Haytham’s On the Shape of the Eclipse",
        url: "https://link.springer.com/book/10.1007/978-3-319-47991-0",
      },
      {
        label: "NASA, Eclipse Viewing Safety and Pinhole Projection",
        url: "https://science.nasa.gov/eclipses/safety/",
      },
    ],
  },
  {
    id: "geometry",
    title: "Trace a ray through the aperture",
    level: "understand",
    paragraphs: [
      "Put the aperture at x = 0 on the optical axis. The three point sources are in the plane x = −p and the screen is in the plane x = q, where p and q are positive distances in meters. Height y is positive upward. Let y_source be a source’s signed height and h the height at which its ray passes through the opening.",
      "In a uniform medium, the ray follows a straight line from the source through the opening to the screen. Over the distance p to the aperture the ray changes height by h − y_source. Over the distance q beyond the aperture it continues with the same slope. For a ray through the center, h = 0, so the image height is proportional to the source height with a negative scale factor.",
    ],
    equations: [
      { text: "y_screen = h + (q/p)(h − y_source)", description: "Screen height of a ray that passes the aperture at height h." },
      { text: "y_center = −(q/p)y_source,    m = −q/p", description: "Image center and signed transverse magnification for a centered aperture. The negative sign indicates inversion." },
    ],
    references: [
      {
        label: "A. Torralba, P. Isola, and W. T. Freeman, Foundations of Computer Vision, Chapter 5, Imaging",
        url: "https://visionbook.mit.edu/imaging.html",
      },
    ],
  },
  {
    id: "blur",
    title: "A finite opening spreads each spot",
    level: "understand",
    paragraphs: [
      "Through a finite opening, rays from the same source pass at a range of heights. The rays through the upper and lower edges bound its spot on the screen. A wider opening gives a wider spot even if the source itself is a point. Spots from neighboring sources can overlap when this width exceeds the separation between their centers.",
      "Geometric blur shrinks as the opening narrows. A smaller opening in a real camera also admits less light. At sufficiently small sizes, diffraction spreads the light despite the smaller geometric blur. The lab shows geometric blur and leaves out diffraction and absolute brightness.",
    ],
    equations: [
      { text: "−w/2 ≤ h ≤ w/2,    b = (1 + q/p)w", description: "The allowed aperture heights and the resulting full geometric spot width b for an opening of width w." },
      { text: "S_image = |m| S", description: "Separation between the outer spot centers when the outer sources are separated vertically by distance S." },
    ],
    references: [
      {
        label: "MIT OpenCourseWare, Principles of Plasma Diagnostics, Equilibria and Imaging",
        url: "https://ocw.mit.edu/courses/22-67j-principles-of-plasma-diagnostics-fall-2023/14mQS8renrhlEcGCxr7rZxPR3eLIlaMbG_transcript.pdf",
      },
    ],
  },
  {
    id: "worked-example",
    title: "Predict where each lamp appears",
    level: "understand",
    paragraphs: [
      "Set the source distance to 1.00 m, the screen distance to 0.50 m, and the distance between the outer sources to 120 mm. The signed magnification is −0.50. The lamp at +60 mm gives a spot centered at −30 mm, the lamp at −60 mm gives a spot centered at +30 mm, and the center lamp remains at zero height.",
      "With a 4 mm opening, each spot has a geometric width of 6 mm. The outer spot centers are 60 mm apart, with 30 mm between adjacent centers. Blocking one source removes its spot and leaves these predicted positions for the remaining sources unchanged.",
    ],
  },
  {
    id: "applications",
    title: "Pinhole projection today",
    level: "explore",
    paragraphs: [
      "A pinhole camera forms an image by admitting a narrow range of ray directions from each point of a scene. The ideal perspective projection is a useful starting model for measuring scene geometry from camera images. A real camera can use a lens to admit more light and bring rays from an object point together near a corresponding image point.",
      "A pinhole projector also gives an indirect view of the Sun during a partial eclipse. With your back to the Sun, observe the projected image on a surface.",
    ],
    references: [
      {
        label: "A. Torralba, P. Isola, and W. T. Freeman, Foundations of Computer Vision, Chapter 6, Lenses",
        url: "https://visionbook.mit.edu/lenses.html",
      },
      {
        label: "NASA, Eclipse Viewing Safety",
        url: "https://science.nasa.gov/eclipses/safety/",
      },
    ],
  },
  {
    id: "model",
    title: "What the ray model assumes",
    level: "simulate",
    paragraphs: [
      "The simulation solves a two-dimensional cross-section in a homogeneous medium. Each lamp acts as a point source in the same source plane. A thin opaque barrier admits rays only through its centered opening, and the screen is large enough to receive the full geometric spots. The lab computes ray intersections analytically.",
      "Finite source size, aperture thickness, scattering, reflection, diffraction, detector response, and background light are outside the model. An overlap of the calculated intervals indicates geometric overlap of the spot footprints. Predicting the brightness within that overlap would require a separate radiometric or wave model.",
      "Changing the opening width changes the spot widths while the centers stay put. Moving the screen changes both the magnification and the geometric widths. The blocked-source controls isolate source contributions without changing the apparatus geometry.",
    ],
  },
];
