/* =========================================================
   Labs index — every lab and live model of the platform, sorted by chapter, session and lesson.
   Used by the "Labs" tab of the home page and by the lab view of each chapter (?lab=<id>).
   kind: "3D" (3D lab), "Live" (live model), "Game" (challenge / prediction), "Lab" (measurement)
   ========================================================= */
window.LSP_LABS = [
  {
    chapter: "linear-momentum", title: "Linear Momentum", href: "chapters/linear-momentum/index.html", color: "#1f7a8c",
    sessions: [
      { name: "Session 1 · Momentum, systems and Newton's second law", panel: "lesson", labs: [
        { id: "sim-feel", step: "s1", lesson: "Who is harder to stop?", title: "Truck, ball or bullet?", kind: "Live",
          goal: "Compare two moving objects and discover that mass alone or speed alone does not decide: their product does.",
          tries: ["Compare the bullet and the tennis ball served at 50 m/s: which one is harder to stop?", "Find two objects with almost the same momentum but very different masses.", "Why is the oil tanker the champion even at 1 m/s?"] },
        { id: "sim-vector", step: "s2", lesson: "P = mv, a vector", title: "Drag the velocity, watch P", kind: "Live",
          goal: "P has the direction of v and a length m·v: change the mass and the velocity and see the vector respond.",
          tries: ["Double the mass: what happens to the arrow of P?", "Point v to the left: what is the sign of Px?", "Give P a length of 6 kg·m/s with two different masses."] },
        { id: "sim-system", step: "s3", lesson: "Momentum of a system", title: "Make P(system) = 0", kind: "Game",
          goal: "Add two momentum vectors tip to tail. Challenge: make the total momentum of the system zero.",
          tries: ["Make P(sys) = 0: how must the two vectors be placed?", "Make P(sys) vertical with two non-vertical vectors.", "Can P(sys) be zero if the two masses are different?"] },
        { id: "sim-cm", step: "s4", lesson: "Centre of mass", title: "Follow the centre of mass G", kind: "Live",
          goal: "Two bodies move; G moves at v(G) and P(sys) = M·v(G). Watch the two roads give the same result.",
          tries: ["Choose values so that G stays at rest while both bodies move.", "Make the heavier body slow and the lighter one fast: where is G?", "Check P(sys) = (m₁ + m₂)·v(G) on the read-out."] },
        { id: "sim-newton", step: "s5", lesson: "Newton's second law", title: "Slope of P(t) = force", kind: "Live",
          goal: "A constant force makes P grow linearly: the slope of P(t) is ΣF.",
          tries: ["Set ΣF = 0: what does the graph of P look like?", "Read the change ΔP between t₁ and t₂ and compare it with ΣF·Δt.", "Make a negative force: what happens to an object moving forward?"] },
        { id: "sim-proj", step: "s7", lesson: "Parabolic motion", title: "Launch: Px stays, Py changes", kind: "Live",
          goal: "During a projectile motion Px is constant and Py decreases at the rate m·g.",
          tries: ["Launch at 80°, then at 10°: which one has the larger Px?", "At the top of the path, which component of P is zero?", "Double the mass: what changes on the graphs and what does not?"] }
      ] },
      { name: "Session 2 · Collisions and explosions", panel: "lesson2", labs: [
        { id: "sim-explo", step: "s8", lesson: "Explosion", title: "Explode it: P stays zero", kind: "Live",
          goal: "A system at rest explodes into two fragments: m₁v₁ + m₂v₂ = 0, the lighter fragment is faster.",
          tries: ["Make m₂ = 2 m₁: compare the two speeds.", "Can the two fragments go in the same direction?", "Like a gun and its bullet: why does the gun recoil slowly?"] },
        { id: "sim-coll", step: "s9", lesson: "Elastic and inelastic collisions", title: "Collision lab", kind: "Live",
          goal: "Play head-on collisions, elastic or sticking together, and check P and KE before and after.",
          tries: ["Equal masses, target at rest, elastic: what happens? (Newton's cradle)", "Light ball on a heavy one at rest: does it bounce back?", "Stick together: how much kinetic energy is lost?"] }
      ] }
    ]
  },
  {
    chapter: "mechanical-oscillations", title: "Mechanical Oscillations", href: "chapters/mechanical-oscillations/index.html", color: "#c2611b",
    sessions: [
      { name: "Session 1 · Free undamped oscillations", panel: "lesson", labs: [
        { id: "sim3d-lab", step: "s1", lesson: "The horizontal elastic pendulum", title: "Air-track glider and spring", kind: "3D",
          goal: "Pull the glider, let it go and watch a real oscillation with its graphs, with or without friction.",
          tries: ["Stretch to 5 cm, then to 10 cm: does the period change?", "Make the mass 4 times bigger: what happens to T₀?", "Add friction: what happens to the amplitude?"] },
        { id: "sim-xt", step: "s4", lesson: "x = Xm sin(ω₀t + φ)", title: "Match the curve", kind: "Game",
          goal: "Shape x(t) with m, k, Xm and φ, then win the challenge by matching a mystery curve.",
          tries: ["Which slider changes the period? Which ones do not?", "Find φ for a curve that starts at +Xm.", "Win three challenges in a row."] },
        { id: "sim-phase", step: "s5", lesson: "Initial conditions", title: "The rotating vector: find Xm and φ", kind: "Live",
          goal: "Set x₀ and v₀ and see where the rotating vector starts: its length is Xm, its angle at t = 0 is φ.",
          tries: ["Released from +Xm: φ = ?", "Launched from O in the negative sense: φ = ?", "x₀ = 3 cm and v₀ = 0.4 m/s: read Xm and check Xm² = x₀² + (v₀/ω₀)²."] },
        { id: "sim-xva", step: "s6", lesson: "Velocity and acceleration", title: "x, v and a together", kind: "Live",
          goal: "Watch x, v and a evolve together and see the curves a = −ω₀²x and the ellipse v(x).",
          tries: ["Where is the speed maximum? Where is |a| maximum?", "Switch to a versus x: what is the slope?", "Pause when v = 0: where is the glider?"] },
        { id: "sim-energy", step: "s7", lesson: "Energy exchange", title: "KE ⇄ EPE, ME constant", kind: "Live",
          goal: "Kinetic and elastic potential energies exchange while the mechanical energy stays constant.",
          tries: ["Where is KE = EPE?", "Double Xm: how does ME change?", "Change m without changing k and Xm: does ME change?"] },
        { id: "sim3d-two", step: "s14", lesson: "Exam case · two springs", title: "One block, two springs", kind: "3D",
          goal: "A block held by a spring on each side (or two side by side) behaves like one spring of stiffness k₁ + k₂. Compare it live with one spring alone.",
          tries: ["Take k₁ = k₂: by what factor is T₀ smaller than with (R₁) alone?", "Pull the block: in which direction does each spring push or pull?", "Switch to 'same side': does the period change?"] },
        { id: "sim3d-vert", step: "s15", lesson: "Exam case · vertical spring", title: "The vertical spring", kind: "3D",
          goal: "Hang a mass: the weight stretches the spring by Δℓ₀ = mg/k and only shifts the equilibrium; the period stays 2π√(m/k).",
          tries: ["Hang the mass from the natural length: what is the amplitude?", "Take the stand to the Moon: what changes, Δℓ₀ or T₀?", "Where is the tension maximum? Where is it equal to mg?"] }
      ] },
      { name: "Session 2 · Damping, driving and measuring", panel: "lesson2", labs: [
        { id: "sim-damp", step: "s8", lesson: "Free damped oscillations", title: "Turn up the friction", kind: "Live",
          goal: "Increase friction and watch the pseudo-periodic mode turn into the aperiodic mode.",
          tries: ["Low friction: is the pseudo-period close to T₀?", "Find the friction at which the glider no longer oscillates.", "Where does the lost mechanical energy go?"] },
        { id: "sim3d-car", step: "s9", lesson: "Car suspension", title: "A car over a speed bump", kind: "3D",
          goal: "Drive over a bump and tune the spring and the shock absorber to stop the body from bouncing.",
          tries: ["Remove the shock absorber (h small): what does the passenger feel?", "Make h very large: is the ride better?", "Find the best h for a comfortable ride."] },
        { id: "sim-drive", step: "s10", lesson: "Driven (maintained) oscillations", title: "Switch on the maintaining device", kind: "Live",
          goal: "A device gives back the energy lost by friction: the amplitude stays constant, at the period T₀.",
          tries: ["Watch the amplitude before and after switching the device on.", "What does the device give to the oscillator each period?", "Name a clock or a toy that works this way."] },
        { id: "sim-t2m", step: "s11", lesson: "Measuring k and m", title: "Mystery spring: find k", kind: "Lab",
          goal: "Hang masses, time 10 oscillations, plot T₀² versus m and get k from the slope 4π²/k.",
          tries: ["Measure at least four masses before drawing the line.", "Why time 10 oscillations instead of one?", "Enter your value of k and check it."] },
        { id: "sim-pend", step: "s12", lesson: "The simple pendulum", title: "Pendulum on four planets", kind: "Live",
          goal: "Change the length, the angle and the planet and see what really fixes the period of a pendulum.",
          tries: ["Does the mass or the angle (small) change T₀?", "Make ℓ four times bigger: T₀ = ?", "Take the pendulum to the Moon: faster or slower?"] },
        { id: "sim-hit", step: "s13", lesson: "A collision starts the oscillation", title: "Bullet in a block on a spring", kind: "Live",
          goal: "A bullet sticks in a block attached to a spring: momentum gives V₀, energy gives Xm.",
          tries: ["Fire and read V₀: check m·v = (m + M)·V₀.", "Double the bullet speed: what happens to Xm?", "Is the kinetic energy conserved during the impact?"] }
      ] }
    ]
  },
  {
    chapter: "electromagnetic-induction", title: "Electromagnetic Induction", href: "chapters/electromagnetic-induction/index.html", color: "#5b45c4",
    sessions: [
      { name: "Before we start · Magnetic field and Laplace's force", panel: "pre", labs: [
        { id: "sim3d-magnets", step: "p1", lesson: "Magnets and the magnetic needle", title: "Explore the field with a compass", kind: "3D",
          goal: "Move a compass around a bar magnet and a U-shaped magnet; switch on field lines, iron filings and many needles.",
          tries: ["Where does the N end of the needle point near each pole?", "Find the region of the U-shaped magnet where all needles are parallel.", "Switch the Earth's field on and move far away: where does the needle point?"] },
        { id: "sim3d-current", step: "p2", lesson: "Field created by a current", title: "Long wire, solenoid, flat coil", kind: "3D",
          goal: "See the field lines of a current in a long wire, a solenoid and a flat coil, and read B = 2×10⁻⁷ I/d, 4π×10⁻⁷ NI/ℓ and 2π×10⁻⁷ NI/R.",
          tries: ["Wire: move the compass twice as far: what happens to B?", "Solenoid: where is the field uniform? Which face is N?", "Reverse the current: what happens to the needles and the faces?"] },
        { id: "sim3d-laplace", step: "p3", lesson: "Laplace's force", title: "Laplace's rails", kind: "3D",
          goal: "Close the switch: a rod carrying a current between the poles of a U-shaped magnet rolls. F = I ℓ B sin α.",
          tries: ["Reverse the current, then turn the magnet over: predict the direction each time.", "Tilt the field to α = 60°: by what factor does F change?", "Double I: what happens to F?"] }
      ] },
      { name: "Session 1 · Flux, Lenz and Faraday", panel: "lesson", labs: [
        { id: "sim3d-coil", step: "s1", lesson: "Faraday's experiment", title: "Magnet, coil and galvanometer", kind: "3D",
          goal: "Push a magnet into a coil, pull it out, flip it: the needle moves only while the flux changes.",
          tries: ["Hold the magnet still inside the coil: what does the needle show?", "Move it twice as fast: what happens to the deviation?", "Flip the magnet: what changes?"] },
        { id: "sim3d-flux", step: "s2", lesson: "Magnetic flux Φ", title: "Count the field lines through the loop", kind: "3D",
          goal: "Change the area, the field, the number of turns and the angle and count the lines that cross the loop: Φ = NBS cos θ.",
          tries: ["Double the area: how many more lines cross the loop?", "Turn the loop to 90°: Φ = ?", "Find an angle where Φ is negative."] },
        { id: "sim3d-lenz", step: "s4", lesson: "Lenz's law", title: "Lenz detective", kind: "Game",
          goal: "Predict the induced face and the direction of the current, then play and check.",
          tries: ["Get the four cases right: N or S pole, approaching or moving away.", "Why is an approaching magnet always repelled?", "Look from the magnet: anticlockwise means which face?"] },
        { id: "sim3d-tube", step: "s4", lesson: "Lenz's law", title: "The magnet that refuses to fall", kind: "3D",
          goal: "Drop a magnet in a plastic tube and in a copper tube and time the two falls.",
          tries: ["Which one arrives first, and by how much?", "Copper is not magnetic: what slows the magnet down?", "Where do you meet magnetic brakes in real life?"] },
        { id: "sim-faraday", step: "s5", lesson: "Faraday's law", title: "Draw Φ(t), read e(t)", kind: "Live",
          goal: "Drag the points of Φ(t) and watch e = −dΦ/dt appear: e is minus the slope.",
          tries: ["Make a flat part: e = ?", "Make Φ decrease: what is the sign of e?", "Double a slope: what happens to e?"] },
        { id: "sim-circuit", step: "s6", lesson: "The coil is a generator", title: "The induced circuit and its powers", kind: "Live",
          goal: "The coil acts as a generator (e, r) feeding a resistor: i = e/(R + r) and ei = ri² + u·i.",
          tries: ["Make R very large: what is u(BA)?", "Make R = r: compare the two Joule powers.", "Reverse the variation of Φ: what changes?"] }
      ] },
      { name: "Session 2 · Moving conductors and the alternator", panel: "lesson2", labs: [
        { id: "sim3d-rails", step: "s7", lesson: "Rod on rails", title: "Drive, launch or drag the rod", kind: "3D",
          goal: "Move a rod on rails in a field: e = −Bℓv, the lamp glows and the Laplace force brakes the rod.",
          tries: ["Launch the rod and let go: why does it stop?", "Double B: what happens to e and to the braking?", "Drag the rod by hand faster and faster: watch the lamp."] },
        { id: "sim3d-plane", step: "s8", lesson: "e = Bℓv", title: "An e.m.f. between the wing tips", kind: "3D",
          goal: "A plane flying in the Earth's field: its wings are a moving conductor with e = Bv·ℓ·v.",
          tries: ["Which tip is positive?", "Find the speed and the wingspan for e = 0.5 V.", "Why can't this e.m.f. light a lamp on board?"] },
        { id: "sim3d-frame", step: "s9", lesson: "A frame crossing a field", title: "Entering, inside, leaving", kind: "3D",
          goal: "A frame crosses a field region: Φ increases, stays constant, then decreases; e appears only while entering and leaving.",
          tries: ["Drag the frame slowly through the region and watch Φ.", "Inside the region: why is e = 0 although the frame moves?", "Double the speed: what happens to e and to the duration?"] },
        { id: "sim3d-alt", step: "s10", lesson: "The alternator", title: "A coil spinning between two poles", kind: "3D",
          goal: "Turn a coil in a field: Φ = NBS cos ωt and e = NBSω sin ωt, an alternating voltage.",
          tries: ["Turn the crank by hand: when is e maximum?", "Double ω: what happens to Em and to the frequency?", "When the plane of the coil is perpendicular to B, e = ?"] },
        { id: "sim-energy", step: "s11", lesson: "Energy balance", title: "The energy chain of the rod", kind: "Live",
          goal: "The work of the operator becomes electric energy, then heat in the resistor: Fv = ei = Ri².",
          tries: ["Double v: by what factor does the power increase?", "Make R very large: is it easier to push the rod?", "Why is Lenz's law a form of energy conservation?"] }
      ] }
    ]
  },
  {
    chapter: "self-induction", title: "Self-induction", href: "chapters/self-induction/index.html", color: "#c2410c",
    sessions: [
      { name: "Session 1 · The coil that refuses to change", panel: "lesson", labs: [
        { id: "sim3d-lamps", step: "s1", lesson: "The phenomenon of self-induction", title: "Two lamps, one coil", kind: "3D",
          goal: "Close and open the switch: the lamp behind the coil lights late and goes off late.",
          tries: ["Close K in slow motion: how long does L₁ take to catch up?", "Remove the iron core: why does the delay seem to disappear?", "Open K: which way does the current flow in L₂ now?"] },
        { id: "sim3d-solenoid", step: "s2", lesson: "Inductance L", title: "Build your own coil", kind: "3D",
          goal: "Choose N, the length, the radius and the core and read L = 4π×10⁻⁷ N²S/ℓ and the own flux Φ = L i.",
          tries: ["Double N: by what factor does L change?", "Double the length: what happens to L?", "Insert the iron core: compare the energy stored for the same current."] },
        { id: "sim-ui", step: "s3", lesson: "e = −L di/dt", title: "Draw i(t), read u = L di/dt", kind: "Live",
          goal: "Drag the points of i(t): a triangular current gives a square voltage; u = r i + L di/dt.",
          tries: ["Make i constant: what is u when r = 0?", "Make the slope twice as steep: what happens to u?", "Add r = 20 Ω: why is u no longer flat?"] },
        { id: "sim3d-neon", step: "s4", lesson: "The spark at opening", title: "1.5 V lights an 80 V lamp", kind: "3D",
          goal: "Close, then open the switch: |e| = L I₀/Δt can reach 150 V and the neon flashes; W = ½ L I₀².",
          tries: ["Find the longest Δt that still gives a flash.", "Halve L: does it still flash?", "Add the diode: why is there no spark now?"] }
      ] },
      { name: "Session 2 · The RL circuit", panel: "lesson2", labs: [
        { id: "sim3d-rl", step: "s5", lesson: "RL circuit", title: "RL circuit and oscilloscope", kind: "3D",
          goal: "Switch on and off and watch u_R = R i grow and decay on a dual-trace oscilloscope; τ = L/(R + r).",
          tries: ["Show τ and check that u_R reaches 63 % of its final value.", "Double L: what changes on the screen?", "Increase R: what happens to the plateau and to τ?"] },
        { id: "sim-tau", step: "s7", lesson: "Reading τ", title: "Find τ on the curve", kind: "Game",
          goal: "Place your τ on a growth or decay curve, then check with the tangent and the 63 % / 37 % levels.",
          tries: ["Get 5 in a row right.", "Use the tangent method on a decay curve.", "Why is τ the same for growth and decay of the same circuit?"] },
        { id: "sim-match", step: "s8", lesson: "Influence of L and R", title: "Match the curve", kind: "Game",
          goal: "Choose L and R so that your i(t) sits on the target: the plateau gives R, the rise gives L.",
          tries: ["Match a target in fewer than 6 moves.", "Which slider must you set first, and why?", "Can two different (L, R) pairs give the same curve?"] }
      ] }
    ]
  }
];
