/* =========================================================
   Chapter list — the ONLY file to edit when a chapter is added.
   status: "live" (tab opens) or "soon" (planned)
   Set LSP_SHOW_UPCOMING = true to display planned chapters as locked tabs.
   ========================================================= */
window.LSP_SHOW_UPCOMING = false;
window.LSP_CHAPTERS = [
  {
    id: "linear-momentum",
    title: "Linear Momentum",
    status: "live",
    href: "chapters/linear-momentum/index.html",
    pdf: "chapters/linear-momentum/linear_momentum_toolkit.pdf",
    blurb: "From “who is harder to stop?” to collisions and explosions: the vector P = mv, systems and centre of mass, Newton's second law, isolated systems, projectiles, elastic collisions.",
    contents: [
      ["①", "Lesson — Part 1", "lesson", "7 steps with 6 live models"],
      ["②", "Cards 1", "cards1", "8 flip cards"],
      ["③", "Practice 1", "practice1", "3 exercises · hidden answers"],
      ["④", "Lesson — Part 2", "lesson2", "explosion and collision labs"],
      ["⑤", "Cards 2", "cards2", "6 flip cards"],
      ["⑥", "Practice 2", "practice2", "3 exercises · hidden answers"]
    ]
  },
  {
    id: "mechanical-oscillations",
    title: "Mechanical Oscillations",
    status: "live",
    href: "chapters/mechanical-oscillations/index.html",
    pdf: "chapters/mechanical-oscillations/mechanical_oscillations_toolkit.pdf",
    blurb: "From a block on a spring to car suspensions and pendulum clocks: the differential equation, x = Xm sin(ω₀t + φ), initial conditions, energy curves, damping, driven oscillations, measuring k, m and g — with two 3D labs.",
    contents: [
      ["①", "Session 1", "lesson", "9 steps · 3 3D labs (air track, two springs, vertical spring) · 4 live models"],
      ["②", "Cards 1", "cards1", "8 flip cards"],
      ["③", "Practice 1", "practice1", "3 exercises · hidden answers"],
      ["④", "Session 2", "lesson2", "6 steps · 3D car suspension · 5 live models"],
      ["⑤", "Cards 2", "cards2", "8 flip cards"],
      ["⑥", "Practice 2", "practice2", "3 exercises · hidden answers"]
    ]
  },
  {
    id: "electromagnetic-induction",
    title: "Electromagnetic Induction",
    status: "live",
    href: "chapters/electromagnetic-induction/index.html",
    pdf: "chapters/electromagnetic-induction/electromagnetic_induction_toolkit.pdf",
    blurb: "Starting from the magnetic field and Laplace's force, from Faraday's magnet and coil to wireless chargers and power stations: magnetic flux, Lenz's and Faraday's laws, the coil as a generator, the rod on rails, a frame crossing a field, the alternator and the energy balance — with three 3D labs.",
    contents: [
      ["⓪", "Before we start", "pre", "magnets, field of a current, Laplace's force · 3 3D labs"],
      ["①", "Session 1", "lesson", "6 steps · 3D Faraday lab · 5 live models and games"],
      ["②", "Cards 1", "cards1", "8 flip cards"],
      ["③", "Practice 1", "practice1", "3 exercises · hidden answers"],
      ["④", "Session 2", "lesson2", "6 steps · 3D rails and alternator labs · 3 live models"],
      ["⑤", "Cards 2", "cards2", "8 flip cards + 6 application cards"],
      ["⑥", "Practice 2", "practice2", "3 exercises · hidden answers"]
    ]
  },
  {
    id: "self-induction",
    title: "Self-induction",
    status: "live",
    href: "chapters/self-induction/index.html",
    blurb: "Why a lamp behind a coil lights late and why a 1.5 V cell can light an 80 V lamp: own flux Φ = L i, inductance of a solenoid, e = −L di/dt, the triangular-current method, magnetic energy ½ L i², growth and decay of the current in an RL circuit, the time constant τ = L/(R + r) — with four 3D labs.",
    contents: [
      ["①", "Session 1", "lesson", "4 steps · 3 3D labs (two lamps, build a coil, the neon flash) · 1 live model"],
      ["②", "Cards 1", "cards1", "8 flip cards"],
      ["③", "Practice 1", "practice1", "3 exercises · hidden answers"],
      ["④", "Session 2", "lesson2", "5 steps · 3D RL circuit and oscilloscope · 2 games"],
      ["⑤", "Cards 2", "cards2", "8 flip cards"],
      ["⑥", "Practice 2", "practice2", "3 exercises · hidden answers"]
    ]
  },
  { id: "tips", title: "💡 Tips", status: "live", type: "tips" },
  { id: "labs", title: "🧪 Labs", status: "live", type: "labs" },
  { id: "library", title: "Library", status: "live", type: "library" },
  { id: "official", title: "Official Exams", status: "live", type: "exams" }
];

/* =========================================================
   Library — exam-preparation resources, grouped by chapter.
   Add an item here to publish a new resource in the Library tab.
   ========================================================= */
window.LSP_LIBRARY = [
  {
    group: "Chapters 1, 2 & 4 — Energy · Linear Momentum · Mechanical Oscillations · mixed practice exams",
    items: [
      {
        tag: "Practice exam · 20 pts · 2 h · Independent exercises · 🔒 opens when your teacher decides",
        title: "Mixed Practice Exam 1",
        blurb: "An ice block on a loading ramp, an astronaut and her toolbox, a tuned mass damper: one exercise per chapter — energy graphs and friction, isolated system and centre of mass, reading x(t) and damping.",
        href: "library/mx-exam-1/index.html",
        pdf: "library/mx-exam-1/index.html#pdf"
      },
      {
        tag: "Practice exam · 20 pts · 2 h · Mixed exercises · 🔒 opens when your teacher decides",
        title: "Mixed Practice Exam 2",
        blurb: "Wagons coupling in a hump yard, a toy cannon whose recoil starts an oscillation, a pinball launcher whose plunger keeps oscillating: the three chapters mixed in each context.",
        href: "library/mx-exam-2/index.html",
        pdf: "library/mx-exam-2/index.html#pdf"
      },
      {
        tag: "Practice exam · 20 pts · 2 h · Mixed exercises · 🔒 opens when your teacher decides",
        title: "Mixed Practice Exam 3",
        blurb: "A pile driver, an oscillator read through its momentum p(t), a bobsleigh start with the athletes jumping in: energy, momentum and oscillations working together.",
        href: "library/mx-exam-3/index.html",
        pdf: "library/mx-exam-3/index.html#pdf"
      },
      {
        tag: "Practice exam · 14 pts · 1 h 20 · 2 exercises · official MO exercise · 🔒 opens when your teacher decides",
        title: "Mixed Practice Exam 4",
        blurb: "A meeting in the skate park (energy, momentum, a soft collision and friction on the ramp), then the vertical spring exercise exactly as set in the official exam of 2015, 2nd session.",
        href: "library/mx-exam-4/index.html",
        pdf: "library/mx-exam-4/index.html#pdf"
      },
      {
        tag: "Practice exam · 14 pts · 1 h 20 · 2 exercises · official MO exercise · 🔒 opens when your teacher decides",
        title: "Mixed Practice Exam 5",
        blurb: "Testing a bicycle helmet (energy, change of momentum and Newton's second law), then the harmonic oscillator and its energies exactly as set in the official exam of 2016, 1st session.",
        href: "library/mx-exam-5/index.html",
        pdf: "library/mx-exam-5/index.html#pdf"
      },
      {
        tag: "Practice exam · 14 pts · 1 h 20 · 2 exercises · official MO exercise · 🔒 opens when your teacher decides",
        title: "Mixed Practice Exam 6",
        blurb: "Jumping from a boat to a pier (recoil, energy of the muscles, braking by the water, a tied boat), then the oscillator that loses part of its mass exactly as set in the official exam of 2012, 1st session.",
        href: "library/mx-exam-6/index.html",
        pdf: "library/mx-exam-6/index.html#pdf"
      },
      {
        tag: "Practice exam · 20 pts · 1 h · 3 exercises · official MO exercise · 🔒 opens when your teacher decides",
        title: "Mixed Practice Exam 7",
        blurb: "A strike at the bowling alley (elastic collision, Newton's second law, principle of interaction), testing a sports bow with an arrow stuck in a spring target (x(t), momentum, energy), then the oscillator launched backwards exactly as set in the official exam of 2019, 1st session.",
        href: "library/mx-exam-7/index.html",
        pdf: "library/mx-exam-7/index.html#pdf"
      },
      {
        tag: "Practice exam · 20 pts · 1 h · 3 exercises · official MO exercise · 🔒 opens when your teacher decides",
        title: "Mixed Practice Exam 8",
        blurb: "Bumper cars at the fair (inelastic collision, average forces, the driver), clay dropped on a shaker tray (only the horizontal momentum is conserved, new amplitude and period), then the launching speed and the amplitude exactly as set in the official exam of 2022, 2nd session.",
        href: "library/mx-exam-8/index.html",
        pdf: "library/mx-exam-8/index.html#pdf"
      },
      {
        tag: "Practice exam · 20 pts · 1 h · 3 exercises · official MO exercise · ✅ solutions open",
        title: "Mixed Practice Exam 9",
        blurb: "A collision at the robotics contest (the centre of mass G from a table of positions, its velocity before and after, Newton's second law), braking at the end of a zip-line (energy with friction, the velocity of G in a soft collision, a braking spring), then finding the mass and the time equation exactly as set in the official exam of 2022, 1st session.",
        href: "library/mx-exam-9/index.html",
        pdf: "library/mx-exam-9/mixed_practice_exam_9.pdf"
      },
      {
        tag: "Practice exam · 20 pts · 1 h · 3 exercises · official MO exercise · 🔒 opens when your teacher decides",
        title: "Mixed Practice Exam 10",
        blurb: "The wrecking ball of a toy crane (a graph of GPE against the angle, an elastic collision with two unknown velocities, the rebound angle), the spring buffer of a summer toboggan run (the graph EPE = f(x), contact as half an oscillation, the average force), then two methods to find the stiffness exactly as set in the official exam of 2017, 1st session.",
        href: "library/mx-exam-10/index.html",
        pdf: "library/mx-exam-10/index.html#pdf"
      }
    ]
  },
  {
    group: "Chapter 4 — Mechanical Oscillations · class exams",
    items: [
      {
        tag: "Class exam · 20 pts · 2 h · 🔒 opens in class",
        title: "Oscillations — Class Exam 1",
        blurb: "A block between two springs, a vertical spring, and an oscillator set in motion by a collision, then damped and maintained. We solve it together in class first; it opens here afterwards.",
        href: "library/mo-exam-1/index.html",
        pdf: "library/mo-exam-1/index.html#pdf"
      },
      {
        tag: "Class exam · 20 pts · 2 h · 🔒 opens in class",
        title: "Oscillations — Class Exam 2",
        blurb: "Reading a vertical oscillator, a glider between two identical springs with a KE = f(x²) graph and a failing air supply, and an elastic collision that starts the oscillator. Solved in class first.",
        href: "library/mo-exam-2/index.html",
        pdf: "library/mo-exam-2/index.html#pdf"
      }
    ]
  },
  {
    group: "Chapters 1 & 2 — Energy · Linear Momentum",
    items: [
      {
        tag: "Practice exam · 20 pts · 2 h",
        title: "Energy & Momentum — Practice Exam 1",
        blurb: "A spring launcher on an incline, two skaters pushing off, two carts and a bumper: ME and its conservation, friction and ΔU, ME derivative → acceleration, conservation of momentum, ΣF = dP/dt from a graph, soft collision.",
        href: "library/em-exam-1/index.html",
        pdf: "library/em-exam-1/energy_momentum_exam_1.pdf"
      },
      {
        tag: "Practice exam · 20 pts · 2 h",
        title: "Energy & Momentum — Practice Exam 2",
        blurb: "A ball thrown upwards, a collision on an air track, measuring the speed of a bullet: energy curves, air resistance, elastic collision check, principle of interaction, ballistic pendulum.",
        href: "library/em-exam-2/index.html",
        pdf: "library/em-exam-2/energy_momentum_exam_2.pdf"
      },
      {
        tag: "Practice exam · 20 pts · 2 h",
        title: "Energy & Momentum — Practice Exam 3",
        blurb: "A child on a swing (pendulum energy, friction and power), dot prints of a perfectly elastic collision (two unknown velocities, checked against the recording), a puck on an inclined air table (speeds from a recorded table, ΣF = dP/dt, friction force, ΔME = W(f)).",
        href: "library/em-exam-3/index.html",
        pdf: "library/em-exam-3/energy_momentum_exam_3.pdf"
      },
      {
        tag: "Practice exam · 20 pts · 2 h",
        title: "Energy & Momentum — Practice Exam 4",
        blurb: "A perfectly elastic collision with an unknown mass and velocity, a pendulum hitting a block of equal mass, a bouncing ball: momentum change, average force, energy lost and rebound height.",
        href: "library/em-exam-4/index.html",
        pdf: "library/em-exam-4/energy_momentum_exam_4.pdf"
      }
    ]
  },
  {
    group: "Chapter 2 — Linear Momentum",
    items: [
      {
        tag: "Practice sheet · 20 pts · 2 h",
        title: "Linear Momentum — Practice Sheet",
        blurb: "Air-track bumpers, a fireworks shell and a curling shot: conservation and centre of mass, elastic or not, ΣF = dP/dt from a graph, principle of interaction, parabolic motion and explosion.",
        href: "library/lm-practice-1/index.html",
        pdf: "library/lm-practice-1/linear_momentum_practice_1.pdf"
      }
    ]
  },
  {
    group: "Chapter 1 — Energy",
    items: [
      {
        tag: "Test preparation · 20 pts · 1 h 30",
        title: "Energy — Test Preparation 1",
        blurb: "The drop tower and a counterweight on stage: energy graphs, derivative of ME → acceleration and nature of motion, time equations, two-body system, spring bumper.",
        href: "library/energy-test-1/index.html",
        pdf: "library/energy-test-1/energy_test_preparation_1.pdf"
      },
      {
        tag: "Test preparation · 20 pts · 1 h 30",
        title: "Energy — Test Preparation 2",
        blurb: "The baggage chute and the rope swing over the river: kinetic energy theorem, incline with a spring, pendulum, positions where KE = 2 GPE, air resistance.",
        href: "library/energy-test-2/index.html",
        pdf: "library/energy-test-2/energy_test_preparation_2.pdf"
      }
    ]
  }
];

/* =========================================================
   Official exams — one bank per chapter (official/<id>/index.html).
   ========================================================= */
window.LSP_OFFICIAL = [
  {
    chapter: "Chapter 2", title: "Linear Momentum", status: "live",
    href: "official/linear-momentum/index.html",
    exercises: 16, span: "2001–2024 + CRDP sample", questions: 98,
    skills: ["Newton II", "Conservation", "Elastic or not", "Explosion", "Interaction", "Centre of mass", "Projectile", "With energy"],
    note: "2022–2024 with the official marking schemes"
  },
  {
    chapter: "Chapter 4", title: "Mechanical Oscillations", status: "live",
    href: "official/mechanical-oscillations/index.html",
    exercises: 22, span: "2005–2022", questions: 149,
    skills: ["Diff. eq.", "T₀, ω₀", "Time eq.", "Graphs", "Energy", "Find k, m", "+ Collision", "Damping"],
    note: "every question with its official mark"
  },
  { chapter: "Chapter 1", title: "Energy", status: "soon" }
];

/* ---------- Tips: one-page takeaways (page + one-page PDF each) ---------- */
window.LSP_TIPS = [
  { group: "Toolkit — use it in every chapter", items: [
    { id: "tips-trig", icon: "◔", color: "#1d3557", title: "Trigonometry & the initial phase φ", blurb: "The trigonometric circle, the special values, and every case of φ for x = Xm sin(ω₀t + φ): the height gives x₀, the side gives v₀." },
    { id: "tips-units", icon: "⚖", color: "#1d3557", title: "Units, prefixes & conversions", blurb: "Prefixes, cm² → m², km/h → m/s, rpm → rad/s, kWh → J, and the SI unit of every quantity in the four chapters." }
  ]},
  { group: "Chapters — the takeaway before a test", items: [
    { id: "tips-energy", icon: "⚡", color: "#2e7d32", title: "Energy", blurb: "KE, GPE, EPE, when ME is conserved, the friction balance, the kinetic-energy theorem and the 4-line exam method." },
    { id: "tips-momentum", icon: "➜", color: "#1f7a8c", title: "Linear Momentum", blurb: "p = mv, P = M·v(G) and the centre of mass, Newton's second law, isolated systems, collisions and explosions in one table." },
    { id: "tips-oscillations", icon: "∿", color: "#c2611b", title: "Mechanical Oscillations", blurb: "The differential equation, ω₀ and T₀, energy curves, vertical and two-spring variants, damping, resonance, reading graphs." },
    { id: "tips-induction", icon: "🧲", color: "#5b45c4", title: "Electromagnetic Induction", blurb: "Magnet, solenoid, Laplace's force, flux, Faraday and Lenz, the four classic set-ups and the energy balance." }
  ]}
];
