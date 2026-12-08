# Simulations: tools, architecture and the ones we built

The brief for this pass: make the site more hands-on. Lessons explain; simulations let a student change
something and watch the idea respond. This note records what we compared, what we picked, how a simulation is put
together, and what exists today.

## What we compared

| Tool | Licence | What it is good at | Verdict |
| --- | --- | --- | --- |
| [Motion](https://motion.dev/) 15 | MIT | React springs, layout and enter/exit animation; `useReducedMotion`; small API, on-demand layout/drag code in v15 | **Used.** Drives the histogram bars and panel transitions inside the simulations |
| [GSAP](https://gsap.com/) | Free (Webflow, 2025) | Timeline choreography, ScrollTrigger, SVG morphing | Not used. A second animation runtime (~70 kB) for the same job; our sequences are state-driven, not timeline-driven |
| [anime.js](https://animejs.com/) 4 | MIT | Lightweight timelines, SVG and DOM tweens | Not used. Nice for authored sequences, but we need deterministic state (bias, n, temperature) rather than a fixed timeline |
| [Rive](https://rive.app/) | Runtime MIT, editor proprietary | State-machine vector animation, small runtime | Not used. Interactive, but the content is authored in a closed editor; our diagrams must be generated from the physics |
| [Lottie](https://airbnb.io/lottie/) | Apache-2.0 | Playing canned vector animation | Not used. Playback only; no response to sliders or data |
| [Rapier](https://rapier.rs/) | Apache-2.0 | Fast 2D/3D rigid-body physics in WASM | Not used yet. The right tool when we add mechanics/kinematics; ~1 MB WASM is too much for semiconductor and statistics concepts |
| [matter-js](https://brm.io/matter-js/) | MIT | 2D rigid bodies in pure JS | Not used yet, same reason as Rapier |
| [Three.js](https://threejs.org/) + [React Three Fiber](https://r3f.docs.pmnd.rs/) | MIT | 3D scenes | Not used. 3D would break the mobile performance budget; every current concept reads well in 2D |
| [p5.js](https://p5js.org/) | LGPL-2.1 | Creative coding, generative sketches | Not used. Canvas-first sketches fight the site's accessible SVG/HTML design system |
| [PhET](https://phet.colorado.edu/) (open HTML5 sims) | Open source, CC BY | Proven patterns for learning sims | **Design reference.** One control per idea, immediate feedback, a "what to watch" line, exaggerated schematic numbers |
| [Falstad Circuit JS](https://www.falstad.com/circuit/) | GPL-2.0 | Full analogue circuit simulation | Reference only. Embedding it would add a GPL iframe; the rectifier and diode lessons use purpose-built explorers instead |
| [ECharts](https://echarts.apache.org/) | Apache-2.0 | Charts | Already in the stack; used for the diode and rectifier curves |
| [React Flow](https://reactflow.dev/) | MIT | Node graphs | Already in the stack; used for the DC-supply and OSI diagrams |

The pattern that emerged: one animation library for UI motion (Motion), CSS for ambient motion (carriers drifting),
and **plain TypeScript for the physics**. The physics is the part students can check, so it lives in
`lib/sim/`, is pure, and is unit-tested.

## How a simulation is built

```
lib/sim/<model>.ts          pure maths, no React, unit-tested
components/sim/SimFrame     shared panel: title, "what to watch", footnote
components/sim/SimReadout   labelled live numbers
components/sim/usePlayback  repeat a tick while playing, pause in a hidden tab
components/<course>/XLab    the interactive stage (client component)
components/<course>/XSim    thin wrapper: next/dynamic + useNearViewport
```

The wrapper is the same lazy pattern as charts and graphs (D15): a lesson downloads a simulation's code and
Motion only when the reader scrolls near it. Motion is not in the shared layout bundle.

Rules we followed, learned from PhET and from this site's own audit:

- **One idea per control.** The junction sim changes bias; the doping sim changes type, doping and temperature; the
  sampler changes population and sample size. Nothing else competes for attention.
- **Numbers are live and labelled.** Every stage has a readout grid so the picture has a quantitative anchor.
- **Exaggerate honestly.** Carrier counts and lattice sizes are schematic; the caption says so.
- **Animate the concept, not the furniture.** Ambient motion uses CSS keyframes (compositor-only, no React
  renders). State changes are instant, or a short spring for the histogram.
- **Always provide a pause.** Every simulation has a "Pause motion" or "Pause" control, and
  `prefers-reduced-motion: reduce` stops ambient motion and shortens the bars.
- **Do not animate in a hidden tab.** `usePlayback` pauses its timer on `visibilitychange`.

## What exists now

| Simulation | Lesson | What a student can change | Model |
| --- | --- | --- | --- |
| p–n junction cross-section | `electronics/pn-junction/junction-formation` | Applied bias from reverse to forward; watch the depletion width, fixed ions, field arrow and current direction | `lib/sim/pnJunction.ts` |
| Doping lattice | `electronics/semiconductor-fundamentals/doping` | Intrinsic / n-type / p-type, doping from 10¹⁴ to 10¹⁸ cm⁻³, temperature from −20 to 350 °C | `lib/sim/doping.ts` |
| Central Limit Theorem sampler | `statistics/probability/normal-distribution` | Population shape (flat, skewed, bimodal), sample size 1–50, draw 1 / 25 / auto; histogram of means with the predicted Normal overlay | `lib/sim/sampling.ts` |

Shared maths worth knowing:

- `V0 = VT ln(NA ND / ni²)`, `W = sqrt(2ε(V0 − V)/q (1/NA + 1/ND))`. At the course's 10¹⁶ cm⁻³ doping this gives
  V0 ≈ 0.69 V and W ≈ 0.42 µm at equilibrium, inside the 0.6–0.8 V and 0.1–1 µm ranges in the slides.
- `ni(T) = ni(300 K)(T/300)^1.5 exp(Eg/2k (1/300 − 1/T))`, so a 60 K rise multiplies ni² by ~2300 — exactly the
  worked example in the doping lesson.
- Charge neutrality with the full square root keeps n-type/p-type silicon honest at high temperature, where
  thermal carriers start to match the dopants.
- The sampler uses a seeded PRNG (mulberry32) so a reset replays the same sequence and tests are deterministic.

## Checks

- `npm run lint`: clean.
- `npm run typecheck`: clean.
- `npm test`: 47 unit tests (19 new for the sim models: junction bias behaviour, mass action, the 60 K example,
  seeding, standard error, histogram bins).
- `npm run build`: succeeds; every simulation route is static.
- End-to-end: the new `tests/e2e/sims.spec.ts` pauses the junction, switches the doping type, draws CLT samples and
  checks that none of the three pages scrolls sideways at 360 px.

## Adding the next simulation

1. Put the maths in `lib/sim/`, export plain functions, and add a unit test in `tests/unit/sim-models.test.ts`.
2. Build the stage as a client component under `components/<course>/`. Use `SimFrame`, `SimReadout` and the
   existing `Slider`. Keep ambient motion in CSS and respect `prefers-reduced-motion`.
3. Add a wrapper that lazy-loads it:

   ```tsx
   const Lab = dynamic(() => import("./XLab"), { ssr: false, loading: () => <p>Loading…</p> });
   ```

   and gate it with `useNearViewport`, like `components/electronics/PNJunctionSim.tsx`.
4. Import the wrapper in the lesson MDX (or the lesson's `.body.tsx`) and say what to watch in one sentence.
5. Add an end-to-end check if the interaction is central to the lesson.

## Good next candidates

- **Electronics:** energy-band diagram that bends with bias; diode load-line explorer that animates the operating
  point moving as V_DD changes.
- **Networking:** packet-by-packet ARP/DHCP timeline that can be stepped forwards and backwards (the current
  simulators jump between states).
- **Statistics:** confidence-interval coverage simulator (draw samples, see whether the interval catches μ).
- **Discrete maths:** BFS/DFS frontier animation on the existing graph builder.
- **Economics:** multiplier effect as a round-by-round spending animation.

Mechanics (projectiles, collisions) is the one area where Rapier or matter-js would earn its weight; nothing in the
current courses needs it yet.
