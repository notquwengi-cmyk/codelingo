// Mechanical kit for the mechanical engineering engine: beginner lessons for every
// mechanical role, and calculators that work the sourced formulas with your own numbers.
// Facts come from reports/Mechanical engineering roles and curriculum.md. A number the
// source prints is marked as the source's; a number worked from a sourced formula with new
// inputs says "Worked from ...". A lesson that rests on a gap in the research says so.
(() => {
  "use strict";
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const sfx = (n) => { try { window.FX?.sfx?.[n]?.(); } catch (_) {} };
  const PI = Math.PI;

  // ---------- lessons ----------
  // q kinds: mc {a:[right, ...wrong]}, num {ans, tol, unit}, order {lines in the right order}. A num question with g gets fresh
  // inputs each time (see GEN); its formula and any stated constants stay as sourced.
  const SRC = {
    rep: "Codelingo mechanical research report",
    os1: "OpenStax University Physics 1",
    os2: "OpenStax University Physics 2",
    onet: "O*NET OnLine",
    wiki: "Wikipedia",
    osha: "OSHA",
    nist: "NIST",
    et: "Engineering Toolbox",
  };
  const CORE = [
    { id: "m1", title: "Units, measuring and safety first", facts: [
      ["Engineers work in SI units. Force is in newtons (N), length in metres (m) and pressure in pascals (Pa), where 1 Pa is 1 N on 1 m². 1 MPa is 1 N/mm², which suits drawings in millimetres.", `${SRC.os1} 12.3`],
      ["Standard gravity is g = 9.80665 m/s². Many examples round it to 9.8 or 9.81.", "NIST CODATA"],
      ["A pressure gauge shows gauge pressure, the amount above the air around it. Absolute pressure = gauge pressure + atmospheric pressure. So 6 bar on a gauge is about 7.013 bar absolute.", `${SRC.os1} 14.2 (example worked from it)`],
      ["Kelvin = °C + 273.15. NASA's beginner pages use 273.16, which is the triple point of water, not the offset. Use 273.15.", `${SRC.os2} 1.2; the report flags NASA's value`],
      ["Resolution is not accuracy. A digital caliper that shows 0.01 mm is typically accurate to about ±0.02 to 0.03 mm.", "RS Online"],
      ["Reading a vernier caliper: main scale, plus the vernier line that lines up times the resolution. 12 mm plus line 7 at 0.02 mm is 12.14 mm.", "Rapid Online (example worked from it)"],
      ["NIOSH's hierarchy of controls, most effective first: elimination, substitution, engineering controls, administrative controls, PPE. The top levels work without people having to remember to do anything.", "CDC/NIOSH"],
    ], qs: [
      { k: "mc", q: "Which control does NIOSH rank as the most effective?", a: ["Elimination", "PPE", "Administrative controls", "Training posters"], why: "Elimination comes first, PPE last." },
      { k: "num", g: "gauge", q: "A gauge reads 6 bar. What is the absolute pressure in bar? (Atmosphere = 1.013 bar.)", ans: 7.013, tol: 0.002, unit: "bar", why: "6 + 1.013 = 7.013 bar absolute. Worked from absolute = gauge + atmospheric." },
      { k: "num", g: "kelvin", q: "What is 350 K in °C?", ans: 76.85, tol: 0.01, unit: "°C", why: "350 − 273.15 = 76.85 °C." },
      { k: "num", g: "vernier", q: "Vernier caliper, 0.02 mm resolution. The main scale reads 12 mm and line 7 lines up. Reading in mm?", ans: 12.14, tol: 0.001, unit: "mm", why: "12 + 7 × 0.02 = 12.14 mm. Same method as the Rapid Online example." },
      { k: "mc", q: "A caliper shows readings to 0.01 mm. What does that tell you about its accuracy?", a: ["Nothing on its own: resolution is not accuracy", "It is accurate to 0.01 mm", "It is accurate to 0.005 mm", "It is accurate to 0.1 mm"], why: "A 0.01 mm caliper is typically only good to about ±0.02 to 0.03 mm." },
      { k: "num", q: "Standard gravity, in m/s², to five decimal places?", ans: 9.80665, tol: 0.000005, unit: "m/s²", why: "NIST gives g = 9.80665 m/s²." },
    ] },
    { id: "m2", title: "Statics: forces that balance", facts: [
      ["A part that isn't moving is in equilibrium: all the forces add to zero (ΣF = 0) and all the turning effects add to zero (ΣM = 0).", `${SRC.os1} 12.2`],
      ["A moment (or torque) is force × the perpendicular distance to the pivot. 100 N on a 0.25 m wrench gives 25 N·m. Push at 30° to the handle and only half the force counts: 12.5 N·m.", `${SRC.os1} 10.7 (example worked from it)`],
      ["To find what a beam's supports push back with, take moments about one support. A 6 m beam with 12 kN at 2 m from support A: support B carries 12 × 2 / 6 = 4 kN, so A carries 8 kN.", "Worked example from ΣM = 0"],
      ["Friction can grow up to μs × N, where N is the force pressing the surfaces together and μs is the static friction coefficient. A block on a slope starts to slide when tan(angle) is larger than μs: with μs = 0.6 that is about 31°.", `${SRC.os1} 6.2 (example worked from it)`],
      ["A truss is made of straight members that are either pulled (tension) or squashed (compression). You solve it joint by joint, or by cutting through it (the method of sections).", "Engineering Statics"],
      ["Spot the mistake: Engineering Statics works out a centroid as 41.86 / 24.93 and prints 1.692 cm. Those numbers give 1.679 cm.", "Engineering Statics, flagged in the report"],
    ], qs: [
      { k: "mc", q: "A bracket is bolted to a wall and doesn't move. Which must be true?", a: ["The forces and the moments on it both add to zero", "Only the forces add to zero", "Only the moments add to zero", "The weight is zero"], why: "Equilibrium needs ΣF = 0 and ΣM = 0." },
      { k: "num", g: "wrench", q: "You push 100 N at right angles on a wrench, 0.25 m from the bolt. Torque in N·m?", ans: 25, tol: 0.01, unit: "N·m", why: "100 × 0.25 = 25 N·m. Worked from moment = force × distance." },
      { k: "num", g: "beam", q: "A 6 m beam rests on supports A and B at its ends. A 12 kN load sits 2 m from A. What does support B carry, in kN?", ans: 4, tol: 0.01, unit: "kN", why: "Moments about A: B × 6 = 12 × 2, so B = 4 kN and A = 8 kN." },
      { k: "num", g: "slip", q: "μs = 0.6. At what slope angle does a block start to slide, in degrees?", ans: 31, tol: 0.5, unit: "°", why: "tan⁻¹(0.6) = 31.0°." },
      { k: "mc", q: "Spot the mistake: a page divides 41.86 by 24.93 and prints 1.692. What is the right answer?", a: ["1.679", "1.692", "1.769", "0.596"], why: "41.86 / 24.93 = 1.679. The printed 1.692 is a source error." },
      { k: "mc", q: "You push on a wrench at 30° to the handle instead of 90°. What happens to the torque?", a: ["It halves", "It stays the same", "It doubles", "It drops to zero"], why: "Only the perpendicular part counts: sin 30° = 0.5." },
    ] },
    { id: "m3", title: "Materials", facts: [
      ["Stiffness and strength are different things. Stiffness (Young's modulus E) is how much a part stretches under load. Strength (yield, then ultimate tensile strength) is when it bends for good or breaks.", `${SRC.wiki}: Stress-strain curve`],
      ["Typical values: steel E ≈ 200 GPa, aluminium about 69 to 70 GPa. A36 structural steel yields at 250 MPa.", `${SRC.os1} 12.3; ${SRC.wiki}: A36 steel`],
      ["Steel, aluminium and titanium have almost the same stiffness per kilogram (E/ρ ≈ 25). Swapping steel for aluminium doesn't buy stiffness per kilo in tension. It wins in bending, where the index E^½/ρ is 1.81 for steel and 3.08 for aluminium.", "Worked from Wikipedia property values"],
      ["Hardness is a quick clue to strength. Brinell HB / 2 is roughly the tensile strength in ksi, so HB 229 is about 790 MPa. Vickers HV = 1.8544 × F / d², with F in kgf and d in mm.", `${SRC.wiki}: Brinell scale, Vickers hardness test`],
      ["Things grow when heated: ΔL = α × L × ΔT. A 2.0 m 6061 aluminium bar (α = 23.2 × 10⁻⁶ per °C) heated by 80 °C grows 3.7 mm. The Golden Gate Bridge changes length by about 0.84 m.", `${SRC.wiki}: 6061; ${SRC.os2} 1.3`],
      ["Galvanic corrosion needs dissimilar metals, an electrical path between them and an electrolyte. The more active metal corrodes faster. Zinc on galvanized steel corrodes first, which protects the steel.", `${SRC.wiki}: Galvanic corrosion`],
      ["Gray cast iron damps vibration well, which is one reason it is used for machine bases.", `${SRC.wiki}: Gray iron`],
    ], gap: "The research has no primary Ashby charts, no polymer property tables and nothing sourced on creep, so those are not taught yet.", qs: [
      { k: "mc", q: "Which property tells you how much a part stretches under a load?", a: ["Young's modulus (stiffness)", "Yield strength", "Hardness", "Density"], why: "E is stiffness. Strength tells you when it yields or breaks." },
      { k: "mc", q: "Per kilogram, in plain tension, which is stiffest: steel, aluminium or titanium?", a: ["About the same for all three", "Aluminium by far", "Titanium by far", "Steel by far"], why: "E/ρ is about 25 for all three." },
      { k: "num", g: "expand", q: "A 2.0 m 6061 aluminium bar (α = 23.2 × 10⁻⁶ per °C) is heated by 80 °C. How much does it grow, in mm?", ans: 3.712, tol: 0.01, unit: "mm", why: "23.2e-6 × 2000 × 80 = 3.71 mm. Worked from ΔL = αLΔT." },
      { k: "num", g: "vickers", q: "Vickers test at 30 kgf. The indent diagonal is 0.40 mm. HV?", ans: 348, tol: 1, unit: "HV", why: "1.8544 × 30 / 0.40² = 348 HV30. Worked from the Vickers formula." },
      { k: "num", g: "brinell", q: "A steel reads HB 229. Roughly what tensile strength is that in MPa? (HB/2 gives ksi; 1 ksi = 6.895 MPa.)", ans: 789, tol: 5, unit: "MPa", why: "229 / 2 = 114.5 ksi × 6.895 = 789 MPa. Worked from the Brinell rule of thumb." },
      { k: "mc", q: "Aluminium touches steel in salty water. Which metal corrodes faster?", a: ["The more active one in the pair", "The more noble one", "Neither, metals don't corrode in water", "Both exactly the same"], why: "The more active metal (the anode) corrodes faster." },
    ] },
    { id: "m4", title: "Stress, strain and safety factor", facts: [
      ["Stress σ = F / A: force spread over area. Strain ε = δ / L: how much it stretched over its length. Strain has no units.", `${SRC.os1} 12.3`],
      ["In the elastic range, stress = E × strain, so the stretch is δ = F × L / (A × E). Let go and the part springs back.", `${SRC.os1} 12.3`],
      ["20 kN on a 200 mm² bar is 100 MPa. A 1.5 m aluminium bar (E = 70 GPa) stretches 2.14 mm. A steel one (200 GPa) stretches only 0.75 mm.", "Worked from σ = F/A and δ = FL/AE"],
      ["Factor of safety = strength / working stress. Margin of safety = FoS − 1, and a negative margin fails. A36 (250 MPa yield) at 100 MPa working stress: FoS 2.5, margin 1.5.", `${SRC.wiki}: Factor of safety`],
      ["Holes and sharp corners raise stress. A small hole in a wide plate has a stress concentration factor Kt = 3, so a 40 MPa nominal stress peaks at 120 MPa next to the hole.", `${SRC.wiki}: Stress concentration`],
      ["Repeated loads cause fatigue. For steel the endurance limit is about half the tensile strength, capped at about 290 MPa.", `${SRC.wiki}: Fatigue limit`],
      ["Heat a part that can't grow and stress builds up: σ = E × α × ΔT. Steel (α = 12 × 10⁻⁶) held between walls and heated 50 °C reaches 120 MPa.", `${SRC.os2} 1.3 (example worked from it)`],
    ], qs: [
      { k: "num", g: "stress", q: "20 kN pulls on a bar with a 200 mm² cross-section. Stress in MPa?", ans: 100, tol: 0.1, unit: "MPa", why: "20,000 N / 200 mm² = 100 N/mm² = 100 MPa." },
      { k: "num", g: "stretch", q: "That 20 kN bar is aluminium (E = 70 GPa), 1.5 m long, 200 mm². How far does it stretch, in mm?", ans: 2.14, tol: 0.01, unit: "mm", why: "20,000 × 1500 / (200 × 70,000) = 2.14 mm. Worked from δ = FL/AE." },
      { k: "num", g: "fos", q: "A36 steel yields at 250 MPa. The working stress is 100 MPa. Factor of safety?", ans: 2.5, tol: 0.01, unit: "", why: "250 / 100 = 2.5." },
      { k: "num", g: "kt", q: "Nominal stress 40 MPa in a wide plate with a small hole (Kt = 3). Peak stress at the hole, in MPa?", ans: 120, tol: 0.1, unit: "MPa", why: "40 × 3 = 120 MPa." },
      { k: "mc", q: "What units does strain have?", a: ["None, it's a ratio", "MPa", "mm", "N"], why: "Strain is a length over a length." },
      { k: "num", g: "endur", q: "Steel with a tensile strength of 400 MPa. Endurance limit estimate, in MPa?", ans: 200, tol: 0.5, unit: "MPa", why: "0.5 × 400 = 200 MPa, below the 290 MPa cap." },
      { k: "mc", q: "A part has a margin of safety of −0.2. What does that mean?", a: ["It fails: the load is above what it can take", "It is 20% stronger than needed", "It is exactly at the limit", "Margins can't be negative"], why: "Margin = FoS − 1. Negative means FoS is below 1." },
    ] },
    { id: "m5", title: "Bending, twisting and buckling", facts: [
      ["Bending stress σ = M × c / I. For a rectangle b wide and h tall this is 6M / (b × h²), so the tall way up is much stronger. A 50 × 100 mm section under 5 kN·m: 60 MPa standing up, 120 MPa laid flat.", "Worked from σ = Mc/I"],
      ["A simply supported beam with a centre load deflects P × L³ / (48 × E × I). L is cubed, so doubling the span makes it sag 8 times more.", "Strength of Materials (StrengthBook), Appendix B"],
      ["Twisting a shaft gives shear stress τ = T × r / J. For a solid round shaft J = πr⁴/2, so τ = 16T / (πD³). A 50 mm shaft carrying 1000 N·m sees 40.7 MPa.", `${SRC.wiki}: Torsion (mechanics)`],
      ["Spot the mistake: one LibreTexts page prints J = πr⁴/4 for a solid shaft. That is the area moment I. The polar moment is πr⁴/2.", "LibreTexts (Cal Poly Humboldt), flagged in the report"],
      ["Slender columns fail by buckling before they crush: P = π²EI / (KL)². K is 1 with both ends pinned, 0.5 with both fixed, 0.699 fixed-pinned and 2 for a flagpole (fixed at the bottom, free at the top).", `${SRC.wiki}: Buckling`],
      ["A solid 40 mm steel rod 2 m long, pinned at both ends, buckles at about 62 kN. As a flagpole (K = 2) only 15.5 kN. With both ends fixed, 248 kN.", "Worked from Euler's formula"],
      ["With bending and twisting together, ductile metals use von Mises: √(σ² + 3τ²). 100 MPa bending with 50 MPa shear gives 132.3 MPa. Tresca is the more cautious check.", `${SRC.wiki}: Von Mises yield criterion`],
    ], gap: "The research found no sourced shear-flow formula (VQ/Ib), Mohr's circle, Goodman line or pressure-vessel formulas, so those are not taught yet.", qs: [
      { k: "num", g: "bend", q: "A 50 mm wide, 100 mm tall rectangle carries a 5 kN·m bending moment. Peak bending stress in MPa?", ans: 60, tol: 0.1, unit: "MPa", why: "6 × 5,000,000 / (50 × 100²) = 60 MPa. Worked from σ = 6M/(bh²)." },
      { k: "num", g: "torsion", q: "A solid 50 mm shaft carries 1000 N·m of torque. Shear stress in MPa?", ans: 40.7, tol: 0.1, unit: "MPa", why: "16 × 1,000,000 / (π × 50³) = 40.7 MPa. Worked from τ = Tr/J." },
      { k: "num", g: "euler", q: "A solid 40 mm steel rod (E = 200 GPa), 2 m long, pinned at both ends. Buckling load in kN?", ans: 62.0, tol: 0.3, unit: "kN", why: "I = π × 40⁴ / 64 = 125,664 mm⁴. π² × 200,000 × 125,664 / 2000² = 62.0 kN." },
      { k: "num", g: "defl", q: "Simply supported beam, 10 kN at the centre, span 4 m, E = 200 GPa, I = 8 × 10⁻⁶ m⁴. Deflection in mm?", ans: 8.33, tol: 0.02, unit: "mm", why: "10,000 × 4³ / (48 × 200e9 × 8e-6) = 0.00833 m = 8.33 mm." },
      { k: "mc", q: "You double a beam's span and keep the load. Its centre deflection becomes...", a: ["8 times bigger", "2 times bigger", "4 times bigger", "The same"], why: "Deflection goes with L³." },
      { k: "mc", q: "Which column end condition has K = 2?", a: ["Fixed at the bottom, free at the top", "Pinned at both ends", "Fixed at both ends", "Fixed at one end, pinned at the other"], why: "The flagpole case, the weakest." },
      { k: "mc", q: "Spot the mistake: a page says the polar moment of a solid shaft is J = πr⁴/4. What's wrong?", a: ["That's the area moment I; J = πr⁴/2", "Nothing, it's right", "It should be πr³/2", "It should be πd⁴/4"], why: "J is twice I for a circle." },
      { k: "num", g: "vm", q: "A shaft surface sees 100 MPa bending and 50 MPa shear. Von Mises stress, √(σ² + 3τ²), in MPa?", ans: 132.3, tol: 0.1, unit: "MPa", why: "√(10,000 + 7,500) = 132.3 MPa." },
    ] },
    { id: "m6", title: "Motion, energy and vibration", facts: [
      ["With constant acceleration a: v = u + at, and distance s = ut + ½at². A car from 0 to 27 m/s in 9 s covers 121.5 m.", `${SRC.os1} 3.4 (example worked from it)`],
      ["Kinetic energy is ½mv². A 1000 kg car at 20 m/s carries 200 kJ. Work = force × distance, so an 8000 N braking force stops it in 25 m.", `${SRC.os1} 7.3 (example worked from it)`],
      ["Power is work per second, in watts. Lifting 150 kg by 2 m in 3 s takes 980 W, about 1.3 hp.", `${SRC.os1} 7.4 (example worked from it)`],
      ["Spot the mistake: OpenStax Example 7.11 works out 529 W, which is about 0.71 hp, and then calls it more than one horsepower.", `${SRC.os1} 7.4, flagged in the report`],
      ["Spinning things follow τ = Iα: torque = moment of inertia × angular acceleration. A 30 kg·m² flywheel going from 0 to 20 rev/s in 10 s needs α = 12.57 rad/s², so 377 N·m.", `${SRC.os1} 10.7 (example worked from it)`],
      ["A mass on a spring vibrates at ωn = √(k/m). 5 kg on 2000 N/m gives 20 rad/s, which is 3.18 Hz. Critical damping is bc = 2√(mk) = 200 kg/s here.", `${SRC.os1} 15.1 and 15.5 (example worked from them)`],
      ["Spot the mistake: OpenStax prints the critical damping condition as b = 4mk. It should be b² = 4mk.", `${SRC.os1} 15.5, flagged in the report`],
    ], gap: "Belts and chains, the damping ratio ζ as a named quantity and a moment-of-inertia table are not sourced, so they are not taught yet.", qs: [
      { k: "num", g: "dist", q: "A car speeds up evenly from rest to 27 m/s in 9 s. Distance covered in m?", ans: 121.5, tol: 0.1, unit: "m", why: "a = 27/9 = 3 m/s². s = ½ × 3 × 9² = 121.5 m." },
      { k: "num", g: "ke", q: "A 1000 kg car moves at 20 m/s. Kinetic energy in kJ?", ans: 200, tol: 0.1, unit: "kJ", why: "½ × 1000 × 20² = 200,000 J." },
      { k: "num", g: "power", q: "Lift 150 kg by 2 m in 3 s. Power in watts? (g = 9.8)", ans: 980, tol: 2, unit: "W", why: "150 × 9.8 × 2 / 3 = 980 W." },
      { k: "num", g: "wn", q: "5 kg on a 2000 N/m spring. Natural frequency ωn in rad/s?", ans: 20, tol: 0.05, unit: "rad/s", why: "√(2000/5) = 20 rad/s." },
      { k: "num", g: "bc", q: "Same 5 kg on 2000 N/m. Critical damping bc = 2√(mk), in kg/s?", ans: 200, tol: 0.5, unit: "kg/s", why: "2 × √(5 × 2000) = 200 kg/s." },
      { k: "mc", q: "Spot the mistake: a book works out 529 W (0.71 hp) and calls it more than one horsepower. Which is right?", a: ["It's less than one horsepower", "It's more than one horsepower", "529 W is exactly 1 hp", "Watts and horsepower can't be compared"], why: "1 hp is about 746 W, so 529 W is 0.71 hp." },
      { k: "mc", q: "Spot the mistake: the critical damping condition is printed as b = 4mk. What should it be?", a: ["b² = 4mk", "b = 2mk", "b = √(k/m)", "b = 4m/k"], why: "b² = 4mk, so bc = 2√(mk)." },
    ] },
    { id: "m7", title: "Machine elements", facts: [
      ["Gear ratio = driven teeth / driver teeth. A 20-tooth gear driving a 60-tooth gear is 3:1: one third the speed, three times the torque. An idler gear in between doesn't change the ratio.", "Firgelli; Wikipedia: Gear train"],
      ["Metric gears use the module m = d / z (pitch diameter over teeth). m = 2 with 30 teeth gives a 60 mm pitch diameter. A worm drive's ratio is wheel teeth / worm starts.", "Firgelli"],
      ["Bearing life L10 = (C/P)³ million revolutions for ball bearings, (C/P)^(10/3) for roller bearings. C is the catalogue rating, P the load. L10 is the life 90% of bearings reach. Halve the load and a ball bearing lasts 8 times longer.", "NSK; Schaeffler"],
      ["A coil spring's rate is k = G × d⁴ / (8 × D³ × Na): wire diameter d, coil diameter D, active coils Na. The wire is to the fourth power, so 10% thicker wire is about 46% stiffer.", "AmesWeb; EngineerExcel"],
      ["Bolt tightening torque T = K × F × d, with K ≈ 0.2 for a dry bolt. An M10 bolt to 20 kN preload needs 40 N·m. Torque only sets preload to within about ±25%. Dry-torque figures on an oiled bolt overload it.", SRC.et],
      ["Bolt class 8.8 means 800 MPa tensile strength and 80% of that (640 MPa) as yield. The tap drill for a metric thread is about major diameter − pitch: M10 × 1.5 takes an 8.5 mm drill.", "TR Fastenings; Wikipedia: ISO metric screw thread"],
      ["Ball screw torque T = F × L / (2π × η), with lead L and efficiency η of about 0.9 to 0.95. 1000 N with a 10 mm lead at η = 0.9 needs 1.77 N·m. A common mistake is putting η on top.", "Firgelli; THK"],
    ], gap: "Belts, chains, couplings, clutches, brakes, welds and linear guides are not sourced, so they are not taught yet.", qs: [
      { k: "num", g: "gear", q: "A 20-tooth gear at 1200 rpm drives a 60-tooth gear. Output speed in rpm?", ans: 400, tol: 0.5, unit: "rpm", why: "1200 × 20 / 60 = 400 rpm." },
      { k: "mc", q: "You add an idler gear between a 20T driver and a 60T driven gear. The ratio becomes...", a: ["Still 3:1, only the direction changes", "1:1", "6:1", "1.5:1"], why: "Idlers don't change the ratio." },
      { k: "num", g: "l10", q: "Ball bearing, C = 30 kN, load P = 3 kN. L10 life in millions of revolutions?", ans: 1000, tol: 1, unit: "million rev", why: "(30/3)³ = 1000 million revolutions." },
      { k: "num", g: "spring", q: "Spring: G = 79,300 MPa, wire d = 3 mm, coil D = 24 mm, 8 active coils. Rate in N/mm?", ans: 7.26, tol: 0.02, unit: "N/mm", why: "79,300 × 3⁴ / (8 × 24³ × 8) = 7.26 N/mm. The source's own example." },
      { k: "num", g: "bolt", q: "Dry bolt (K = 0.2), M10 (d = 10 mm), preload 20 kN. Tightening torque in N·m?", ans: 40, tol: 0.1, unit: "N·m", why: "0.2 × 20,000 × 0.010 = 40 N·m." },
      { k: "num", g: "tapdrill", q: "Tap drill for M10 × 1.5, in mm (major diameter − pitch)?", ans: 8.5, tol: 0.01, unit: "mm", why: "10 − 1.5 = 8.5 mm." },
      { k: "num", g: "screw", q: "Ball screw: 1000 N load, 10 mm lead, efficiency 0.9. Drive torque in N·m?", ans: 1.77, tol: 0.01, unit: "N·m", why: "1000 × 0.010 / (2π × 0.9) = 1.77 N·m." },
      { k: "mc", q: "What does the 8.8 on a bolt head mean?", a: ["800 MPa tensile, 640 MPa yield", "8.8 mm diameter", "88 N·m torque", "8.8 mm thread pitch"], why: "First number × 100 = tensile; second × 10 = yield as a percentage." },
    ] },
    { id: "m8", title: "Reading drawings and GD&T", facts: [
      ["Two ways to lay out views. First-angle (Europe, most of Asia) draws the right-side view to the left of the front view. Third-angle (US under ASME Y14.3, Japan, Canada) draws it on the right. A small truncated-cone symbol tells you which.", `${SRC.wiki}: Multiview orthographic projection`],
      ["ISO 286 fits pair a capital letter for the hole with a small one for the shaft. Fits are clearance (always a gap), transition or interference (always a press). At Ø50 mm, H8/f7 is a clearance fit and H7/p6 an interference fit.", `${SRC.wiki}: Engineering fit`],
      ["Surface roughness Ra is the average distance of the surface from its mean line. Ra 3.2 µm is the standard machined finish. Going from 0.8 to 0.4 µm can mean a different process.", `${SRC.wiki}: Surface roughness; Geomiq`],
      ["GD&T Basics lists 14 geometric characteristics in five groups: form (4), orientation (3), location (3), profile (2) and runout (2).", "GD&T Basics"],
      ["Maximum material condition (MMC) is the size with the most material: the smallest hole or the largest shaft. Bonus tolerance exists only when the frame says MMC or LMC.", "Quality Magazine; eFunda"],
      ["A Ø0.500 ±0.010 hole with Ø0.010 position at MMC: MMC is 0.490. Measured at 0.496, the hole gets 0.006 bonus, so 0.016 total. At LMC (0.510) the total is 0.030. Its virtual condition is 0.480.", "Quality Magazine"],
      ["Tolerance stack-up: worst case adds every tolerance; RSS takes √(sum of squares). Four parts at ±0.15 mm stack to ±0.60 worst case, ±0.30 RSS.", `${SRC.wiki}: Tolerance analysis`],
    ], gap: "The research found a conflict in the published H7 limit at 50 mm, and couldn't confirm which symbols ASME Y14.5-2018 removed. Fit limit numbers and the removed symbols are not quizzed.", qs: [
      { k: "mc", q: "A US drawing to ASME has no projection note. Which projection should you expect?", a: ["Third-angle", "First-angle", "Isometric", "Oblique"], why: "The US default is third-angle." },
      { k: "mc", q: "Which size is a shaft's maximum material condition?", a: ["Its largest size", "Its smallest size", "Its nominal size", "Its average size"], why: "MMC is the most material: the largest shaft, the smallest hole." },
      { k: "num", g: "bonus", q: "Hole Ø0.500 ±0.010, position Ø0.010 at MMC. The hole measures 0.496. Total position tolerance?", ans: 0.016, tol: 0.0002, unit: "in", why: "MMC = 0.490. Bonus 0.496 − 0.490 = 0.006. Total 0.010 + 0.006 = 0.016." },
      { k: "num", g: "stackwc", q: "Four parts, each ±0.15 mm, stack in a row. Worst-case total, ± in mm?", ans: 0.6, tol: 0.001, unit: "mm", why: "0.15 × 4 = 0.60 mm." },
      { k: "num", g: "stackrss", q: "The same four parts at ±0.15 mm. RSS total, ± in mm?", ans: 0.3, tol: 0.001, unit: "mm", why: "√(4 × 0.15²) = √0.09 = 0.30 mm." },
      { k: "mc", q: "At Ø50 mm, which of these is a clearance fit?", a: ["H8/f7", "H7/p6", "H7/k6", "H7/u6"], why: "f is a clearance shaft; p and u are interference; k is transition." },
      { k: "num", q: "How many geometric characteristics does GD&T Basics list?", ans: 14, tol: 0, unit: "", why: "14, in five groups." },
    ] },
    { id: "m9", title: "How parts are made", facts: [
      ["Sheet-metal bend allowance BA = π × (R + K × T) × A / 180, with bend radius R, thickness T, angle A in degrees and K-factor K. A 90° bend with R 2 mm, T 1.5 mm and K 0.44 uses 4.18 mm. Flat length = flange + flange + BA.", "SolidWorks Help; BricsCAD (example worked from them)"],
      ["K is usually about 0.44 to 0.5, but BricsCAD's default is 0.27324. Check what your software assumes.", "The Fabricator; BricsCAD"],
      ["Injection-moulded parts want even walls (about 0.040 to 0.140 in), ribs 40 to 60% of the wall, and draft of about 1° per inch of depth: 1 to 2° polished, 3 to 5° textured.", "Protolabs"],
      ["Common arc welding is SMAW (stick), GMAW (MIG) and GTAW (TIG). Resistance spot welding has no arc: current flows for about 0.06 to 3 seconds to fuse sheets.", "UF EML2322L; TWI"],
      ["ISO/ASTM 52900 sorts 3D printing into seven process categories.", "Wohlers Associates; ISO/ASTM 52900"],
      ["Design for assembly (Boothroyd-Dewhurst) keeps a separate part only if it moves, must be a different material, or must be separate for assembly or access. Merging parts can backfire, so it is a question, not a rule.", "HKUST DFM notes; Boothroyd Dewhurst Inc."],
    ], gap: "Machining mechanics, casting, forging, per-process tolerances and batch costs are not sourced in this research, so they are not taught yet. The CNC kit covers machining.", qs: [
      { k: "num", g: "ba", q: "90° bend, R = 2 mm, T = 1.5 mm, K = 0.44. Bend allowance in mm?", ans: 4.18, tol: 0.01, unit: "mm", why: "π × (2 + 0.44 × 1.5) × 90 / 180 = 4.18 mm." },
      { k: "mc", q: "A moulded part has 2.5 mm walls. Which rib thickness follows Protolabs' rule?", a: ["1.25 mm (50%)", "2.5 mm (100%)", "3 mm", "0.25 mm"], why: "Ribs 40 to 60% of the wall avoid sink marks." },
      { k: "num", q: "How many additive process categories does ISO/ASTM 52900 define?", ans: 7, tol: 0, unit: "", why: "Seven." },
      { k: "mc", q: "Which joining process has no arc?", a: ["Resistance spot welding", "MIG (GMAW)", "TIG (GTAW)", "Stick (SMAW)"], why: "Spot welding passes current through the sheets." },
      { k: "mc", q: "Under DFA, a part can stay separate when it...", a: ["Moves relative to the others", "Is cheap", "Is easy to draw", "Has a part number"], why: "It moves, must be a different material, or must be separate for assembly or access." },
      { k: "mc", q: "Your flat pattern is 1 mm off after a software change. What's the first thing to check?", a: ["The K-factor the software assumes", "The bend angle on the drawing", "The material colour", "The printer scale"], why: "Defaults vary, from 0.27 to 0.5." },
    ] },
    { id: "m10", title: "Heat and energy (thermodynamics)", facts: [
      ["Heat to warm something: Q = m × c × ΔT. Water's c is 4186 J/(kg·°C), steel's about 452. Heating 2 kg of water from 15 to 85 °C takes 586 kJ.", `${SRC.os2} 1.4`],
      ["Gases follow p = ρRT, with R = 287 J/(kg·K) for air and T in kelvin. Air at 20 °C and 1 atm is about 1.204 kg/m³. Put in 20 instead of 293.15 and you get about 15 times too much.", "NASA Glenn; Wikipedia: Gas constant"],
      ["No engine beats the Carnot limit: efficiency = 1 − Tcold / Thot, in kelvin. Between 673 K and 303 K that is 55.0%.", `${SRC.os2} 4.5 (example worked from it)`],
      ["An ideal petrol (Otto) engine reaches 1 − 1/r^(γ−1), with compression ratio r and γ = 1.4 for air. r = 8 gives 56.5%. Real engines manage about 30 to 35%.", "MIT 16.unified; Purdue ME 200"],
      ["For a steady flow of gas, compressor power ≈ mass flow × cp × temperature rise. 1 kg/s warmed 200 K with cp = 1015 J/(kg·K) needs 203 kW.", "MIT OCW 16.unified (example worked from it)"],
    ], gap: "Steam tables, isentropic relations and US-unit gas constants are not sourced, so they are not taught yet.", qs: [
      { k: "num", g: "heat", q: "Heat 2 kg of water from 15 °C to 85 °C (c = 4186 J/kg·°C). Energy in kJ?", ans: 586, tol: 0.5, unit: "kJ", why: "2 × 4186 × 70 = 586,040 J ≈ 586 kJ." },
      { k: "num", g: "rho", q: "Air at 20 °C and 101,325 Pa, R = 287 J/(kg·K). Density in kg/m³?", ans: 1.204, tol: 0.002, unit: "kg/m³", why: "101,325 / (287 × 293.15) = 1.204 kg/m³." },
      { k: "num", g: "carnot", q: "An engine runs between 673 K and 303 K. Carnot efficiency in %?", ans: 55.0, tol: 0.1, unit: "%", why: "1 − 303/673 = 0.550." },
      { k: "num", g: "otto", q: "Ideal Otto cycle, compression ratio 8, γ = 1.4. Efficiency in %?", ans: 56.5, tol: 0.1, unit: "%", why: "1 − 1/8^0.4 = 0.565." },
      { k: "num", g: "comp", q: "A compressor warms 1 kg/s of air by 200 K (cp = 1015 J/kg·K). Power in kW?", ans: 203, tol: 0.5, unit: "kW", why: "1 × 1015 × 200 = 203,000 W." },
      { k: "mc", q: "In gas and efficiency formulas, temperature must be in...", a: ["Kelvin", "Celsius", "Fahrenheit", "Any unit, it cancels"], why: "Using °C gives wildly wrong answers." },
    ] },
    { id: "m11", title: "Fluids: pressure, flow and pumps", facts: [
      ["Pressure under a liquid is p = ρgh. 10 m of water gives about 98.1 kPa, which is 14.2 psi.", `${SRC.os1} 14.2`],
      ["What flows in must flow out: A₁v₁ = A₂v₂. Halve a pipe's diameter and the area drops to a quarter, so the speed goes up 4 times.", `${SRC.os1} 14.6`],
      ["Reynolds number Re = ρvD / μ says whether flow is smooth (laminar) or churning (turbulent). Sources put the laminar limit at about 2000 to 2300, so treat that band as uncertain.", `${SRC.os1} 14.7; Purdue ME 308`],
      ["Pipe friction loss (Darcy-Weisbach): head loss = λ × (L/D) × v² / 2g. λ = 0.02 in 50 m of 50 mm pipe at 2 m/s loses 4.08 m of head. For laminar flow λ = 64/Re.", "Engineering Toolbox; Purdue ME 308"],
      ["Pump power = ρ × g × Q × H / η. Moving 0.01 m³/s up 20 m takes 1962 W of fluid power, and 2.80 kW at the shaft with 70% efficiency.", "Engineering Toolbox (example worked from it)"],
    ], gap: "Minor-loss K values, pump curves, the affinity laws and the Colebrook equation are not sourced in a quotable form, so they are not taught yet.", qs: [
      { k: "num", g: "hydro", q: "Pressure at 10 m under fresh water (ρ = 1000, g = 9.81), in kPa?", ans: 98.1, tol: 0.1, unit: "kPa", why: "1000 × 9.81 × 10 = 98,100 Pa." },
      { k: "num", g: "cont", q: "Water at 2 m/s goes from a 100 mm pipe into a 50 mm pipe. New speed in m/s?", ans: 8, tol: 0.01, unit: "m/s", why: "Area drops 4 times, so the speed rises 4 times." },
      { k: "num", g: "darcy", q: "λ = 0.02, 50 m of 0.05 m pipe, 2 m/s. Head loss in m? (g = 9.81)", ans: 4.08, tol: 0.01, unit: "m", why: "0.02 × (50/0.05) × 2² / (2 × 9.81) = 4.08 m." },
      { k: "num", g: "pump", q: "Pump: Q = 0.01 m³/s, H = 20 m, η = 0.7, water. Shaft power in kW?", ans: 2.80, tol: 0.01, unit: "kW", why: "1000 × 9.81 × 0.01 × 20 / 0.7 = 2803 W." },
      { k: "mc", g: "reyn", q: "Water (ρ = 1000, μ = 0.001 Pa·s) at 1 m/s in a 25 mm pipe. The flow is...", a: ["Turbulent (Re = 25,000)", "Laminar (Re = 25,000)", "Laminar (Re = 250)", "Turbulent (Re = 250)"], why: "1000 × 1 × 0.025 / 0.001 = 25,000, far above about 2000 to 2300." },
      { k: "num", g: "lam", q: "Laminar flow at Re = 800. Darcy friction factor λ = 64/Re?", ans: 0.08, tol: 0.0005, unit: "", why: "64 / 800 = 0.08." },
    ] },
    { id: "m12", title: "Hydraulics and pneumatics", facts: [
      ["Pascal's principle: pressure on a trapped liquid spreads undiminished. F₂ = F₁ × A₂ / A₁. Force is multiplied but work is not: the big piston moves less. OpenStax's brakes turn 500 N into 12,500 N with a 25 times area ratio.", `${SRC.os1} 14.3`],
      ["A hydraulic system has five basic parts: pump, valves, actuators, conductors (pipes and hoses) and the fluid itself.", "LibreTexts NWTC Fluids 2"],
      ["Cylinder force F = p × A. On the way back the rod takes up area, so a cylinder retracts weaker but faster. 100 bar on a 50 mm bore pushes 19.6 kN.", "LibreTexts NWTC; Flodraulic"],
      ["In US units, hydraulic horsepower = gpm × psi / 1714. 15 gpm at 2500 psi is 21.9 hp.", "Engineering Toolbox; LibreTexts NWTC"],
      ["Hydraulic oil cleanliness uses ISO 4406 codes like 19/17/14, counting particles at 4, 6 and 14 µm. Each step up doubles the count.", "Donaldson; Noria"],
      ["Pneumatic force uses gauge pressure: a 63 mm bore at 6 bar pushes about 1870 N before friction. Air use uses absolute pressure, through the compression ratio (gauge + 14.7) / 14.7. A 3/2 valve drives a single-acting cylinder and a 5/2 a double-acting one.", "ORNL MEASUR; Festo"],
      ["Danger: pressurised fluid can inject through skin. Serious injuries are reported above 100 bar and the wounds look small. Accumulators stay charged when the gauge reads zero, and are pre-charged with dry nitrogen only, never oxygen or shop air.", "HSENI; HSE; Freudenberg; Parker"],
      ["OSHA 1910.242(b): compressed air for cleaning must be under 30 psi, with chip guarding and PPE.", SRC.osha],
    ], gap: "Pump and valve types beyond the five basics, and ISO 1219 symbol rules, are not sourced well enough to quiz.", qs: [
      { k: "num", g: "pascal", q: "100 N pushes a 1 cm² piston. The output piston is 50 cm². Output force in N?", ans: 5000, tol: 1, unit: "N", why: "100 × 50 / 1 = 5000 N. Worked from Pascal's principle." },
      { k: "num", g: "cyl", q: "100 bar on a 50 mm bore cylinder. Extend force in kN?", ans: 19.6, tol: 0.05, unit: "kN", why: "10,000,000 Pa × π × 0.025² = 19,635 N." },
      { k: "num", g: "hhp", q: "15 gpm at 2500 psi. Hydraulic horsepower?", ans: 21.9, tol: 0.1, unit: "hp", why: "15 × 2500 / 1714 = 21.9 hp." },
      { k: "num", g: "pneu", q: "Pneumatic cylinder, 63 mm bore, 6 bar gauge. Force before friction, in N?", ans: 1870, tol: 3, unit: "N", why: "600,000 × π × 0.0315² = 1870 N." },
      { k: "num", g: "cr", q: "Compression ratio at 90 psig, (p + 14.7)/14.7?", ans: 7.12, tol: 0.01, unit: "", why: "104.7 / 14.7 = 7.12." },
      { k: "mc", q: "A cylinder retracts compared with extending. It is...", a: ["Weaker and faster", "Stronger and slower", "The same both ways", "Weaker and slower"], why: "The rod takes up area: less force, less volume to fill." },
      { k: "mc", q: "An accumulator gauge reads zero. What do you assume?", a: ["The gas side may still be charged; unload both sides", "It's safe to open", "Only the fluid side matters", "Bleed it with shop air"], why: "Onboard gauges must not be trusted." },
      { k: "mc", q: "Which valve drives a double-acting pneumatic cylinder?", a: ["5/2", "3/2", "2/2", "A check valve"], why: "3/2 for single-acting, 5/2 for double-acting." },
      { k: "num", q: "OSHA 1910.242(b): cleaning air must be below how many psi?", ans: 30, tol: 0, unit: "psi", why: "Below 30 psi, with chip guarding and PPE." },
    ] },
    { id: "m13", title: "Heat transfer", facts: [
      ["Conduction through a wall: Q = k × A × ΔT / thickness. A 1 m² pane of 4 mm glass (k = 0.84) with 20 K across it passes 4200 W. A still-air layer of the same thickness passes only 115 W.", `${SRC.os2} 1.6 (example worked from it)`],
      ["Convection from a surface: Q = h × A × ΔT. h = 10 W/m²K over 0.5 m² at 40 K difference is 200 W.", SRC.et],
      ["Radiation: P = σ × ε × A × T⁴, with σ = 5.670374419 × 10⁻⁸ W/m²K⁴ and T in kelvin. A 1 m² black body at 400 K gives off 1452 W. Use 127 (°C) by mistake and you get 15 W.", `NIST CODATA; ${SRC.os2} 1.6`],
      ["Heat exchangers use the log-mean temperature difference: LMTD = (ΔT₁ − ΔT₂) / ln(ΔT₁/ΔT₂). Counterflow 90→50 °C against 10→40 °C gives 44.8 °C.", "Engineering Toolbox"],
      ["Thermal resistances in a chain add, like electrical ones. A chip with 1.52 + 0.5 + 2.0 = 4.02 °C/W rises 80.4 °C above the air at 20 W.", "Wikipedia: Heat sink (the 0.5 °C/W interface value is assumed, not sourced)"],
    ], gap: "The research found no source for Q = U × A × LMTD on the fetched page, so heat exchanger duty is not quizzed.", qs: [
      { k: "num", g: "cond", q: "1 m² of 4 mm glass, k = 0.84 W/mK, 20 K across it. Heat flow in W?", ans: 4200, tol: 1, unit: "W", why: "0.84 × 1 × 20 / 0.004 = 4200 W." },
      { k: "num", g: "conv", q: "h = 10 W/m²K, A = 0.5 m², ΔT = 40 K. Convection in W?", ans: 200, tol: 0.5, unit: "W", why: "10 × 0.5 × 40 = 200 W." },
      { k: "num", g: "rad", q: "A 1 m² black body at 400 K. Radiated power in W?", ans: 1452, tol: 2, unit: "W", why: "5.670374419e-8 × 400⁴ = 1452 W." },
      { k: "num", g: "lmtd", q: "Counterflow: ΔT at one end 50 °C, at the other 40 °C. LMTD in °C?", ans: 44.8, tol: 0.1, unit: "°C", why: "(50 − 40) / ln(50/40) = 44.8 °C." },
      { k: "num", g: "sink", q: "A 20 W chip sits on resistances of 1.52, 0.5 and 2.0 °C/W in series. Temperature rise above the air, in °C?", ans: 80.4, tol: 0.1, unit: "°C", why: "20 × (1.52 + 0.5 + 2.0) = 80.4 °C." },
      { k: "mc", q: "Radiation is worked out with T⁴. What happens if you put in °C instead of kelvin?", a: ["The answer is far too small", "Nothing, it cancels", "The answer is slightly too big", "It gives a negative answer"], why: "400 K gives 1452 W; 127 gives 15 W." },
    ] },
    { id: "m14", title: "The design process", facts: [
      ["NASA's design processes run from stakeholder expectations, through technical requirements and logical decomposition, to a design solution. NASA calls them highly iterative: you loop back.", "NASA Systems Engineering Handbook"],
      ["A Pugh matrix rates each concept better (+), same (S) or worse (−) than a strong datum design. The ranking can change with the datum you pick.", "University of Arkansas; iSixSigma"],
      ["Classic FMEA scores each failure for severity (S), occurrence (O) and detection (D), 1 to 10 each. RPN = S × O × D, from 1 to 1000. S10, O4, D2 gives 80.", "PTC; HBK"],
      ["Watch the detection scale: a failure that is hard to detect gets a high D score, not a low one.", "PTC; HBK"],
      ["The 2019 AIAG-VDA handbook replaced RPN with Action Priority, which weighs severity first. S10/O2/D5 and S2/O10/D5 both score RPN 100, though the first is far more dangerous.", "Quality Magazine; Rockwell/Plex (example worked from them)"],
    ], gap: "The Action Priority table is in the paid handbook, so its cut-offs are not taught. Design reviews and engineering change orders aren't sourced yet.", qs: [
      { k: "num", g: "rpn", q: "FMEA: severity 10, occurrence 4, detection 2. RPN?", ans: 80, tol: 0, unit: "", why: "10 × 4 × 2 = 80." },
      { k: "mc", q: "A failure is very hard to detect before it reaches the customer. Its D score is...", a: ["High", "Low", "Zero", "Not scored"], why: "Hard to detect means high D." },
      { k: "mc", q: "Why did AIAG-VDA move from RPN to Action Priority?", a: ["Very different risks could share the same RPN", "RPN was too hard to multiply", "Severity was dropped", "To score 1 to 100 instead"], why: "S10/O2/D5 and S2/O10/D5 both give 100." },
      { k: "mc", q: "In a Pugh matrix, concepts are compared against...", a: ["A datum design", "The cheapest concept", "The customer's budget", "Each other in pairs only"], why: "+, S or − against a datum." },
      { k: "mc", q: "NASA describes its design processes as...", a: ["Highly iterative and recursive", "Strictly one pass", "Optional", "Only for software"], why: "You loop back as you learn." },
    ] },
    { id: "m15", title: "Safety and quality", facts: [
      ["OSHA 1910.212 requires guards on points of operation, nip points, rotating parts and flying chips.", SRC.osha],
      ["OSHA 1910.147 lockout/tagout has six steps: prepare, shut down, isolate, apply lockout devices, relieve stored energy, verify. Push buttons are not energy-isolating devices. Tags are warnings only, and must withstand 50 lb.", SRC.osha],
      ["ISO 12100 risk assessment goes: set the machine's limits, identify hazards, estimate the risk, then evaluate it.", "Keyence; ISO 12100 sample"],
      ["ISO 13849-1 rates safety functions as performance levels PLa to PLe. PLe is the highest, with the lowest dangerous failure rate.", "SICK; Keyence"],
      ["Process capability: Cp = (USL − LSL) / 6s and Cpk = the smaller of (USL − mean) and (mean − LSL), over 3s. NIST's example, USL 20, LSL 8, s 2, mean 16, gives Cp 1.0 and Cpk 0.667: not a good process.", "NIST e-Handbook 6.1.6"],
      ["Control charts: X̄ chart limits are the grand mean ± A₂ × R̄ (A₂ = 0.577 for samples of 5). Control limits come from the process, not the drawing: they are not specification limits.", "NIST e-Handbook 6.3.2"],
      ["Gauge R&R: under 10% is acceptable, 10 to 30% conditional, over 30% not acceptable.", "Minitab; Quality Magazine"],
    ], gap: "The ISO 12100 three-step risk reduction method and the ISO 13849 risk graph are not sourced, and the current ISO 9001 edition couldn't be confirmed, so none of them is quizzed.", qs: [
      { k: "mc", q: "In OSHA lockout/tagout, what comes right after applying the lockout devices?", a: ["Relieve or restrain stored energy", "Verify isolation", "Prepare for shutdown", "Remove the tags"], why: "Apply devices, relieve stored energy, then verify." },
      { k: "mc", q: "A machine's stop button is pressed. Is it locked out?", a: ["No, push buttons are not energy-isolating devices", "Yes, if the button is red", "Yes, if a tag is hung on it", "Yes, after 5 minutes"], why: "OSHA says push buttons don't isolate energy." },
      { k: "num", g: "cpk", q: "USL 20, LSL 8, s = 2, mean 16. Cpk?", ans: 0.667, tol: 0.002, unit: "", why: "min(20 − 16, 16 − 8) / (3 × 2) = 4/6 = 0.667. NIST's own example." },
      { k: "num", g: "ucl", q: "X̄ chart, samples of 5 (A₂ = 0.577), grand mean 10, R̄ = 2.4. Upper control limit?", ans: 11.385, tol: 0.002, unit: "", why: "10 + 0.577 × 2.4 = 11.385." },
      { k: "mc", q: "A point lies outside the control limits but inside the drawing tolerance. What does it tell you?", a: ["The process has changed; look for a cause", "Nothing, the part is in tolerance", "The tolerance is wrong", "The chart is broken"], why: "Control limits aren't specification limits." },
      { k: "mc", q: "Which ISO 13849 performance level is the highest?", a: ["PLe", "PLa", "PLc", "PL1"], why: "PLa to PLe; e is the highest." },
      { k: "mc", q: "A lockout tag says DO NOT OPERATE. What is it legally?", a: ["A warning only", "An energy-isolating device", "A lock", "A permit"], why: "Tags are warnings; they don't isolate energy." },
    ] },
  ];

  // Branches add what a group of roles needs on top of the core. core lists the core units
  // the branch leans on, for the role track.
  const BR = {
    design: { title: "Designing machines and products", core: ["m4", "m7"], facts: [
      ["The O*NET mechanical engineer cycle: analyse the problem, design or redesign in CAD, build and test prototypes, then oversee manufacturing.", "BLS; O*NET 17-2141.00"],
      ["O*NET's software list for mechanical engineers runs from SolidWorks, Unigraphics and AutoCAD to Minitab, Weibull++, MATLAB, LabVIEW, SAP and Python.", "O*NET 17-2141.00"],
      ["The EU Machinery Regulation 2023/1230 replaces Directive 2006/42/EC and applies from 20 January 2027. A Parliament summary says 14 January, so check EUR-Lex. Manufacturers keep a technical file, assess conformity, sign a declaration and CE-mark.", "EU-OSHA; flagged in the report"],
      ["PPAP (production part approval) has 18 elements, a Part Submission Warrant and 5 submission levels. Aerospace first article inspection follows AS9102.", "Kaizen; Ideagen (search summaries)"],
      ["Mechanical Designer appears at three levels in O*NET: drafter (17-3013, Job Zone 3), technologist (17-3027, Job Zone 3) and engineer (17-2141, Job Zone 4).", "O*NET; the ladder is the report's inference"],
    ], qs: [
      { k: "mc", q: "Which EU law replaces the Machinery Directive 2006/42/EC?", a: ["Machinery Regulation 2023/1230", "PED 2014/68/EU", "ISO 12100", "The Low Voltage Directive"], why: "It applies from January 2027." },
      { k: "num", q: "How many elements does PPAP have?", ans: 18, tol: 0, unit: "", why: "18 elements, with 5 submission levels." },
      { k: "mc", q: "Which O*NET code is the mechanical drafter?", a: ["17-3013", "17-2141", "17-3027", "17-2112"], why: "17-3013 Mechanical Drafters." },
    ] },
    cad: { title: "CAD and drawings at work", core: ["m8", "m9"], facts: [
      ["A CAD engineer turns a spec into a 3D model, then orthographic views, notes and a bill of materials, then checks and revises it.", "National Careers Service: CAD technician"],
      ["UK routes in include an HND, a T Level or a Level 3 apprenticeship. Prospects lists CAD engineer and product design engineer as other names for a design engineer.", "National Careers Service; Prospects"],
      ["Drafters (O*NET 17-3013) also use 3D scanning, document management and tools such as Rhino.", "O*NET 17-3013.00"],
    ], gap: "No source names a PDM or PLM product, so revision-control tools are not taught.", qs: [
      { k: "mc", q: "In the NCS profile, what comes after the 3D model?", a: ["Orthographic views, notes and a bill of materials", "Shipping the part", "A pay review", "Machining it yourself"], why: "Model, drawings and BOM, then check and revise." },
      { k: "mc", q: "Prospects lists product design engineer as another name for...", a: ["A design engineer", "A maintenance engineer", "A structural engineer", "A millwright"], why: "Also known as CAD engineers or product design engineers." },
    ] },
    tool: { title: "Tooling, fixtures and moulds", core: ["m8", "m9"], facts: [
      ["Carr Lane: locating and clamping are a fixture's critical jobs. Location can be plane, concentric or radial. Avoid redundant locators, and add foolproofing pins so a part can't go in wrong.", "Carr Lane"],
      ["3-2-1 location (three points on the first face, two on the second, one on the third) comes from lecture slides, not Carr Lane. The slides also say to clamp in the direction of the cut.", "Lecture slides (search summary)"],
      ["Mould basics: the sprue carries plastic from the nozzle, runners spread it, the gate lets it into the cavity, and the core and cavity shape the part.", "Wikipedia: Injection mold construction; Xometry"],
      ["Tooling engineers design, build and qualify moulds, quote and budget them, and manage outside mould and die makers.", "Job postings (search summaries)"],
    ], qs: [
      { k: "mc", q: "What does a foolproofing pin do in a fixture?", a: ["Stops the part going in the wrong way", "Clamps the part", "Measures the part", "Cools the part"], why: "Carr Lane recommends them." },
      { k: "num", q: "How many locating points does 3-2-1 use in total?", ans: 6, tol: 0, unit: "", why: "3 + 2 + 1 = 6." },
      { k: "mc", q: "Which part of a mould lets plastic into the cavity?", a: ["The gate", "The sprue", "The ejector pin", "The core"], why: "The gate is the cavity's entry." },
    ] },
    struct: { title: "Stress analysis and structures", core: ["m4", "m5"], facts: [
      ["Stress engineers combine hand calculations with FEA and write a stress report for each drawing, with margins of safety. References named in postings include Bruhn, Niu and Roark.", "Eclipse Aerospace posting"],
      ["Tools named in postings: NASTRAN, FEMAP and Patran.", "Job postings"],
      ["Structural engineering in the UK is a branch of civil engineering: buildings and bridges. Its route is AMIStructE, then MIStructE after 3 to 4 years.", "Prospects"],
    ], gap: "The research found no source for structural engineering of machines, so it reuses stress analysis.", qs: [
      { k: "num", g: "mos", q: "Failure load 250 kN, design load 100 kN. Margin of safety (FoS − 1)?", ans: 1.5, tol: 0.01, unit: "", why: "250 / 100 − 1 = 1.5." },
      { k: "mc", q: "Prospects places structural engineering under...", a: ["Civil engineering", "Mechanical engineering", "Electrical engineering", "Chemistry"], why: "A branch of civil engineering." },
    ] },
    fea: { title: "Simulation: FEA and CFD", core: ["m5", "m11"], facts: [
      ["FEA check: a plate with a small hole should show Kt ≈ 3. The TAMU tutorial gets a peak of 3.0 × 10⁶ against a theoretical 3.02 × 10⁶, and 0.34 against 0.35 for displacement.", "TAMU HPRC FEA tutorial"],
      ["Mesh convergence: refine until the answer stops changing. About 4 elements through a thin wall is a good start; 2 is the minimum.", "SimScale"],
      ["CFD follows NASA NPARC's 12 steps. Keep grid stretching to about 15 to 20%. Resolved walls need y+ below 1; wall functions want y+ of 30 to 300.", "NASA NPARC; Engineering Downloads"],
      ["Blogs advise three meshes, with results changing under 5% between them.", "Simutecra; Experiqs"],
      ["Credibility standards: ASME V&V 10 (solid mechanics) and V&V 20 (fluids and heat). Sources give different editions for V&V 20.", "ASME; flagged in the report"],
    ], qs: [
      { k: "num", q: "In a wide plate with a small hole, what Kt should your FEA show?", ans: 3, tol: 0.05, unit: "", why: "Theory gives 3; the TAMU model gets close." },
      { k: "mc", q: "Your stress keeps rising each time you refine the mesh. What's happening?", a: ["It hasn't converged yet", "The part is getting weaker", "The load is wrong", "It's converged"], why: "Converged means the answer stops changing." },
      { k: "num", q: "Minimum number of elements through a thin wall, per SimScale?", ans: 2, tol: 0, unit: "", why: "About 4 to start, 2 at least." },
      { k: "mc", q: "A resolved-wall CFD mesh wants y+...", a: ["Below 1", "Between 30 and 300", "Above 1000", "Exactly 100"], why: "30 to 300 is for wall functions." },
    ] },
    therm: { title: "Thermal engineering", core: ["m13", "m10"], facts: [
      ["Thermal engineers in electronics carry a design through EVT, DVT and PVT builds, use 8D and FMEA, and test in wind tunnels and with infrared cameras.", "Xsight Labs posting"],
      ["Tools named in postings: FloTHERM, Icepak, 6SigmaET and STAR-CCM+. Test standards include ASTM D5470 and JESD51.", "Job postings"],
    ], gap: "No role-level worked examples exist for thermal work, and spacecraft and HVAC thermal roles weren't found. The lessons reuse the core heat transfer unit.", qs: [
      { k: "mc", q: "Which tool is named in thermal engineer postings?", a: ["FloTHERM", "Mastercam", "TIA Portal", "Weibull++"], why: "Also Icepak, 6SigmaET and STAR-CCM+." },
    ] },
    hyd: { title: "Hydraulic systems", core: ["m12", "m11"], facts: [
      ["ISO 4406 targets: servo systems 16/14/11, cylinders 19/17/14, systems under 2000 psi 20/18/15. New oil often arrives at 23/21/18. The most sensitive component sets the target.", "Fluid Power World; Hydroline"],
      ["NSW MDG 3007 sequence: isolate, lock, depressurise, lock the bleed open, then verify. It records an accumulator fatality.", "NSW Resources MDG 3007"],
      ["Pressure equipment above 0.5 bar falls under the EU PED 2014/68/EU. ASME VIII Division 1 starts above 15 psig.", "European Commission; CSA Group"],
      ["Hydraulic pressure bands: low up to about 100 bar, medium 100 to 200 bar, high up to 500 to 600 bar.", "HAWE Fluid Lexicon"],
      ["IFPS runs hydraulic specialist certification; the route needs more than 2 years of post-secondary study.", "IFPS; My Next Move"],
    ], gap: "No numeric hydraulic design example exists at role level, and the research found no source for Automation Studio.", qs: [
      { k: "mc", q: "Which ISO 4406 target is cleanest?", a: ["16/14/11 (servo)", "19/17/14 (cylinders)", "20/18/15", "23/21/18 (new oil)"], why: "Lower codes mean fewer particles." },
      { k: "mc", q: "Oil goes from 18/16/13 to 17/15/12. The particle counts...", a: ["Halve", "Double", "Stay the same", "Drop by 10%"], why: "Each code step is a factor of two." },
      { k: "num", q: "Above how many bar does the EU PED apply?", ans: 0.5, tol: 0, unit: "bar", why: "Above 0.5 bar." },
    ] },
    pneu: { title: "Pneumatic systems", core: ["m12", "m1"], facts: [
      ["Air tools are rated at 90 psig. Compressors typically discharge about 100 psig (7 bar) and unload at about 110 psig. End use should set the system pressure.", "CAGI; Natural Resources Canada; DOE"],
      ["Air consumption (scfm) ≈ piston area × 2 × stroke × cycles per minute ÷ 1728 × compression ratio, for a double-acting cylinder in inches.", "Basic Fluid Power Formulas (unknown author); AutomationDirect"],
      ["An FRL unit filters, regulates and lubricates the air before it reaches the valves.", "McMaster-Carr"],
      ["A rule of thumb: size for about 25% extra force at 6.5 to 7 bar.", "PDH Online"],
    ], gap: "Pneumatic Systems Engineer has the thinnest evidence of any role: one job posting and no education source.", qs: [
      { k: "num", q: "Air tools are rated at what pressure, in psig?", ans: 90, tol: 0, unit: "psig", why: "90 psig." },
      { k: "mc", q: "What does the R in FRL stand for?", a: ["Regulator", "Relief", "Reservoir", "Return"], why: "Filter, regulator, lubricator." },
    ] },
    robot: { title: "Robots and automation", core: ["m6", "m15"], facts: [
      ["Robot teach pendants use a three-position enabling device: let go or squeeze hard and motion stops.", "OSHA Technical Manual"],
      ["ISO 10218:2025 lists more than 20 safety functions and takes in TS 15066 on collaborative robots. The old edition is withdrawn in spring 2027. The US equivalent is ANSI/A3 R15.06-2025.", "Universal Robots; A3"],
      ["Robot repeatability under ISO 9283 is RP = l̄ + 3S over 30 cycles: the mean distance from the average point plus 3 standard deviations. Typical figures are 0.010 to 0.100 mm.", "ETS Montreal; Hexagon"],
      ["PLC tools: Siemens TIA Portal and Rockwell Studio 5000. Their networks are PROFINET and EtherNet/IP.", "Siemens; plcprogramming.io"],
      ["Mechatronics engineers (O*NET 17-2199.05) name tools such as Dymola, Adams, dSPACE and MPLAB.", "O*NET 17-2199.05"],
    ], gap: "The research found no sourced PLC programming workflow, and no source for ROBOGUIDE or RobotStudio.", qs: [
      { k: "num", g: "rp", q: "ISO 9283: mean distance l̄ = 0.020 mm, S = 0.005 mm. Repeatability RP in mm?", ans: 0.035, tol: 0.0005, unit: "mm", why: "0.020 + 3 × 0.005 = 0.035 mm." },
      { k: "mc", q: "On a teach pendant's three-position enabling device, the robot can move when...", a: ["It's held in the middle position", "It's released", "It's squeezed fully", "Any time"], why: "Released or squeezed hard both stop motion." },
      { k: "mc", q: "Which revised standard covers industrial robot safety in 2025?", a: ["ISO 10218", "ISO 286", "ISO 4406", "ISO 9283"], why: "ISO 9283 is performance testing, not safety." },
    ] },
    lean: { title: "Production and lean", core: ["m15", "m9"], facts: [
      ["OEE = availability × performance × quality. A 480 min shift with 90 min down, a 1.5 min ideal cycle, 242 parts and 21 defects gives 81.25% × 93.1% × 91.3% = 69.1%.", "Worked from Wikipedia: OEE"],
      ["Takt time = available time ÷ customer demand: the pace you have to make parts at.", "Lean Enterprise Institute (search summary)"],
      ["Little's law: work in progress = throughput × cycle time, for long-run averages.", "Columbia IEOR; Masaryk University"],
      ["SMED (Shingo) aims for changeovers under 10 minutes. Kaizen events run 2 to 5 days. DMAIC is define, measure, analyse, improve, control.", "LEI; EPA; ASQ"],
    ], qs: [
      { k: "num", g: "oee", q: "Availability 81.25%, performance 93.1%, quality 91.3%. OEE in %?", ans: 69.1, tol: 0.1, unit: "%", why: "0.8125 × 0.931 × 0.913 = 0.691." },
      { k: "num", g: "takt", q: "450 minutes available a day, customers want 900 parts. Takt time in seconds?", ans: 30, tol: 0.1, unit: "s", why: "450 × 60 / 900 = 30 s." },
      { k: "num", g: "little", q: "Throughput 20 parts/hour, cycle time 3 hours. Work in progress?", ans: 60, tol: 0.1, unit: "parts", why: "20 × 3 = 60." },
      { k: "mc", q: "What does the C in DMAIC stand for?", a: ["Control", "Check", "Change", "Cost"], why: "Define, measure, analyse, improve, control." },
    ] },
    rel: { title: "Reliability and maintenance", core: ["m15", "m7"], facts: [
      ["With a constant failure rate λ, reliability R(t) = e^(−λt) and the mean time to failure MTTF = 1/λ.", "NIST e-Handbook 8.1.6.1"],
      ["Spot the mistake: NIST prints F(t) = 1 − e^{H(t)}. It should be 1 − e^(−H(t)).", "NIST 8.1.2.3, flagged in the report"],
      ["The bathtub curve: early failures fall, a flat middle of random failures, then wear-out rises.", "NIST 8.1.2.4"],
      ["Inherent availability = MTBF / (MTBF + MTTR). 50 h between failures and 10 h to repair gives 0.833.", "NASA KSC; PTC"],
      ["PNNL: preventive maintenance saves 12 to 18% over reactive, and predictive saves 8 to 12% over preventive. RCM has seven analysis steps, anchored in SAE JA1011.", "PNNL"],
      ["Credentials: ASQ CRE (Certified Reliability Engineer) and SMRP CMRP (five pillars).", "ASQ; SMRP"],
    ], qs: [
      { k: "num", g: "rel", q: "λ = 0.001 failures per hour. Reliability at 500 h?", ans: 0.607, tol: 0.002, unit: "", why: "e^(−0.5) = 0.607." },
      { k: "num", g: "avail", q: "MTBF 50 h, MTTR 10 h. Inherent availability?", ans: 0.833, tol: 0.002, unit: "", why: "50 / 60 = 0.833." },
      { k: "mc", q: "Spot the mistake: F(t) = 1 − e^{H(t)}. What's the right form?", a: ["1 − e^(−H(t))", "1 + e^(H(t))", "e^(H(t))", "1 − H(t)"], why: "R = e^(−H), so F = 1 − e^(−H)." },
      { k: "mc", q: "According to PNNL, preventive maintenance saves how much over reactive?", a: ["12 to 18%", "8 to 12%", "50 to 60%", "Nothing"], why: "Predictive saves a further 8 to 12%." },
    ] },
    install: { title: "Installing and commissioning machines", core: ["m15", "m2"], facts: [
      ["Installation sets, levels, grouts and aligns machines. Soft foot (a foot not sitting flat) should be under 0.05 mm, checked with tools such as SKF TKSA.", "SKF via RS"],
      ["Epoxy grout needs a 25 mm minimum (Sika). Sources conflict on cure: 60 to 80 °F for 48 h per API 686, or above 16 °C per another Sika document.", "Sika; flagged in the report"],
      ["Rigging slings follow OSHA 1910.184.", SRC.osha],
      ["Commissioning: factory acceptance test (FAT) at the builder, install, site acceptance test (SAT) on site, then handover. Regulated plants add IQ, OQ and PQ.", "Control.com; Paul Mueller; the order is the report's synthesis"],
    ], qs: [
      { k: "mc", q: "Which test happens at the machine builder's factory, before shipping?", a: ["FAT", "SAT", "PQ", "OQ"], why: "Factory acceptance test; SAT is on site." },
      { k: "mc", q: "Soft foot should be under...", a: ["0.05 mm", "5 mm", "0.5 mm", "1 mm"], why: "Under 0.05 mm." },
      { k: "mc", q: "Which OSHA standard covers slings?", a: ["1910.184", "1910.147", "1910.212", "1910.242"], why: "1910.184 slings." },
    ] },
    valid: { title: "Validation in regulated industries", core: ["m15", "m14"], facts: [
      ["The FDA's Quality Management System Regulation (QMSR) took effect on 2 February 2026 and aligns with ISO 13485. The old 820.75 rule shouldn't be taught as current.", "FDA; Federal Register"],
      ["FDA process validation guidance (2011) has three stages; stage 3 is continued process verification during routine production.", "FDA; PharmTech"],
      ["IQ checks it is installed right, OQ that it operates across its range, and PQ that it performs in real production.", "The FDA Group; Taylor & Francis"],
      ["GAMP 5's second edition came out in 2022.", "ISPE"],
    ], gap: "EU GMP Annex 15 and the full PQ glossary text were not found.", qs: [
      { k: "mc", q: "When did the FDA QMSR take effect?", a: ["2 February 2026", "1 January 2024", "20 January 2027", "2011"], why: "2 February 2026." },
      { k: "num", q: "How many stages does FDA process validation have?", ans: 3, tol: 0, unit: "", why: "Three; the last is continued process verification." },
      { k: "mc", q: "Which qualification shows the equipment works across its operating range?", a: ["OQ", "IQ", "PQ", "FAT"], why: "IQ installed, OQ operates, PQ performs." },
    ] },
    machtool: { title: "Machine tool engineering", core: ["m7", "m5"], facts: [
      ["A senior machine tool engineer posting covers vertical turning lathes and turn-mills from concept to runoff: structure, kinematics, drivetrain and spindle.", "Top Echelon posting"],
      ["The same role specifies guideways, spindles, motors, castings, the tool changer and hydraulics, directs FEA for cutting forces, modes, chatter and thermal drift, and integrates Siemens and FANUC controls.", "Top Echelon posting"],
      ["Spindle rebuilds are listed as technician work.", "100hires posting (search summary)"],
    ], gap: "The research found no entry path for machine tool engineers, only a senior posting asking for 10+ years.", qs: [
      { k: "mc", q: "Which analysis does a machine tool engineer direct FEA at?", a: ["Cutting forces, modes, chatter and thermal drift", "Customer surveys", "Tax returns", "Paint colour"], why: "Straight from the posting." },
    ] },
  };

  const OCC = {
    "17-2141": "Mechanical Engineers", "17-2112": "Industrial Engineers", "17-2112.03": "Manufacturing Engineers", "17-2112.02": "Validation Engineers",
    "17-2199.08": "Robotics Engineers", "17-2199.05": "Mechatronics Engineers", "49-9041": "Industrial Machinery Mechanics", "49-9044": "Millwrights",
    "17-3013": "Mechanical Drafters", "17-3027": "Mechanical Engineering Technologists and Technicians",
  };
  const EDU = {
    "17-2141": "Job Zone 4; 52% of workers hold a bachelor's", "17-2112": "59% hold a bachelor's", "17-2112.03": "76% hold a bachelor's",
    "17-2112.02": "90% hold a bachelor's", "17-2199.08": "50% hold a bachelor's", "17-2199.05": "66% hold a bachelor's",
    "49-9044": "Job Zone 1 to 2", "17-3013": "Job Zone 3; 44% high school", "17-3027": "Job Zone 3; 37% hold a bachelor's",
  };
  const CRED = {
    me: "US entry needs a bachelor's in mechanical engineering or engineering technology. A PE licence isn't needed at entry: it takes the FE exam, about 4 years of work, then the PE exam. In the UK a BEng or MEng leads to CEng, and an HNC to EngTech.",
    ifps: "IFPS certifies hydraulic specialists; the route needs more than 2 years of post-secondary study.",
    struct: "UK route: AMIStructE, then MIStructE after 3 to 4 years.",
    cad: "UK routes in: an HND, a T Level or a Level 3 apprenticeship.",
    cre: "ASQ's Certified Reliability Engineer exam has a 2025 body of knowledge.",
    cmrp: "SMRP's CMRP certification is built on five pillars.",
    comm: "TARGETjobs describes a degree route (often a 2.1); Hays describes a technician route.",
    nafems: "NAFEMS is the international community for engineering simulation.",
  };
  const DSRC = { F: "fetched page", S: "job postings (search summaries)", P: "a proxy role, no profile of its own" };
  // name, O*NET code (or null), day to day, tools, safety and quality, evidence (F/S/P),
  // branches, credential, own question, gap
  const ROLES = [
    ["Mechanical Engineer", "17-2141", "The whole cycle: analyse the problem, design in CAD, build and test prototypes, oversee manufacturing", "SolidWorks, AutoCAD, MATLAB, Minitab, LabVIEW", "FMEA, design reviews and written safety procedures", "F", ["design", "struct", "rel"], "me",
      { k: "mc", q: "Do you need a PE licence to start as a mechanical engineer in the US?", a: ["No, it comes later: FE exam, about 4 years of work, then the PE exam", "Yes, before any job", "Only in the UK", "Only for CAD work"], why: "BLS: not needed at entry." }],
    ["Machine Design Engineer", "17-2141", "Designing whole machines", "The 17-2141 CAD set", "The EU Machinery Regulation and ISO 12100 risk assessment", "P", ["design", "tool", "machtool"], "me",
      { k: "mc", q: "From 2027, which EU law will a machine designer selling in the EU work to?", a: ["Machinery Regulation 2023/1230", "PED 2014/68/EU", "ISO 9283", "FDA QMSR"], why: "It replaces the Machinery Directive." },
      "The research found no source-backed profile for Machine Design Engineer. This lesson uses the closest O*NET task: designing integrated mechanical systems."],
    ["Mechanical Design Engineer", "17-2141", "3D models, drawings, bills of materials and design changes", "SolidWorks, Creo, NX", "Drawing checks and tolerance stacks", "F", ["cad", "design"], "me",
      { k: "num", q: "Five parts at ±0.1 mm each stack up. Worst-case total, ± in mm?", ans: 0.5, tol: 0.001, unit: "mm", why: "0.1 × 5 = 0.5 mm. Worked from the worst-case rule." }],
    ["Manufacturing Design Engineer", "17-2141", "Designing parts and lines so they can be made (DFM and DFA)", "CAD and CAM", "DFM and DFA reviews, PPAP", "P", ["design", "lean", "tool"], "me",
      { k: "mc", q: "Under Boothroyd-Dewhurst DFA, which part should you try to merge into its neighbour?", a: ["One that doesn't move, isn't a different material and isn't needed for access", "One that moves", "One that must be rubber against steel", "One you need to remove for service"], why: "Those are the three reasons to keep a part separate." },
      "The research found no profile for Manufacturing Design Engineer, and DFM wasn't named in any role source. This lesson teaches the closest sourced skills."],
    ["Industrial Engineer", "17-2112", "Designing workflows, layouts and staffing; time and throughput studies", "Minitab, ProModel, workcell simulation, SCADA", "DMAIC, OEE and lean", "F", ["lean", "rel"], null,
      { k: "num", g: "takt", q: "480 minutes available, customers want 960 parts. Takt time in seconds?", ans: 30, tol: 0.1, unit: "s", why: "480 × 60 / 960 = 30 s." }],
    ["Production Engineer", null, "Designing production systems, buying and installing equipment, scheduling maintenance, plant start-up and shut-down", "As a process engineer", "Lockout/tagout and OEE", "P", ["lean", "install"], null,
      { k: "mc", q: "OEE multiplies which three things?", a: ["Availability, performance and quality", "Speed, cost and time", "Uptime, downtime and overtime", "Parts, people and plant"], why: "A × P × Q." },
      "The Prospects production engineer page returned 404, so this role uses the manufacturing engineer profile as a proxy."],
    ["Process Engineer", "17-2112.03", "Troubleshooting lines, removing bottlenecks, lean projects, DFM reviews and root cause analysis", "Creo, Mastercam, NX, PLCs, PLM", "SPC, Cpk and FMEA", "F", ["lean", "design"], null,
      { k: "num", g: "cpk", q: "USL 20, LSL 8, s = 2, mean 14. Cpk?", ans: 1, tol: 0.002, unit: "", why: "min(6, 6) / 6 = 1.0. Centred, so Cpk = Cp." }],
    ["Mechanical Systems Engineer", "17-2141", "Integrating subsystems against requirements", "CAD and MATLAB", "Requirements and FMEA", "P", ["design", "rel"], "me",
      { k: "mc", q: "NASA's design processes start from...", a: ["Stakeholder expectations", "The CAD model", "The bill of materials", "The FMEA"], why: "Then requirements, decomposition and the design solution." },
      "The research found no profile for Mechanical Systems Engineer. This lesson uses the O*NET task on integrated mechanical systems and NASA's design processes."],
    ["Machine Development Engineer", "17-2141", "Developing and iterating new machines", "As machine design", "As machine design", "P", ["design", "machtool"], "me",
      { k: "mc", q: "Your new machine's FMEA has two failures with RPN 100. Which do you act on first?", a: ["The one with severity 10", "The one with severity 2", "Either, they score the same", "Neither, 100 is low"], why: "Action Priority weighs severity first." },
      "The research found no profile for Machine Development Engineer. This lesson teaches the closest sourced skills."],
    ["Machine Tool Engineer", "17-2141", "Machine tools from concept to runoff: structure, spindle, drives, controls, chatter and thermal drift", "Inventor or SolidWorks, FEA", "Runoff acceptance and guarding", "S", ["machtool", "fea"], "me",
      { k: "mc", q: "Why are machine tool bases often gray cast iron?", a: ["It damps vibration well", "It is the lightest metal", "It never corrodes", "It is the stiffest per kilo"], why: "Gray iron's damping capacity." }],
    ["Robotics Engineer", "17-2199.08", "Debugging robot programs, designing end-of-arm tooling and keeping backups", "Gazebo, Simulink, RSLogix, Git", "Teach pendant enabling devices, ISO 10218 and R15.06", "F", ["robot", "tool"], null,
      { k: "num", g: "rp", q: "ISO 9283: l̄ = 0.015 mm, S = 0.004 mm. RP in mm?", ans: 0.027, tol: 0.0005, unit: "mm", why: "0.015 + 3 × 0.004 = 0.027 mm." }],
    ["Mechatronics Engineer", "17-2199.05", "Mechanics, electronics and control together", "Dymola, Adams, CANape, dSPACE, MPLAB", "ISO 13849 safety functions", "F", ["robot", "pneu"], null,
      { k: "mc", q: "A safety function must be rated to ISO 13849-1. What scale does it use?", a: ["Performance levels PLa to PLe", "Grades 8.8 to 12.9", "ISO 4406 codes", "Classes f, m, c and v"], why: "PLa to PLe." }],
    ["Automation Engineer", "17-2199.08", "Programming PLCs and HMIs and integrating cells", "Siemens TIA Portal, Rockwell Studio 5000", "ISO 13849 and IEC 62061", "F", ["robot", "pneu"], null,
      { k: "mc", q: "Which network goes with Rockwell Studio 5000?", a: ["EtherNet/IP", "PROFINET", "CAN only", "USB"], why: "PROFINET goes with Siemens." },
      "The research found no sourced PLC programming workflow, so PLC code isn't taught yet."],
    ["Industrial Automation Engineer", "17-2199.08", "Same work as an automation engineer: PLCs, HMIs and cells", "TIA Portal, Studio 5000; O*NET also names KEYENCE ladder tools", "ISO 13849 and IEC 62061", "P", ["robot", "pneu"], null,
      { k: "mc", q: "A cell's light curtain is a safety function. Which standard rates it?", a: ["ISO 13849-1", "ISO 286", "ISO 9283", "ISO 4406"], why: "Performance levels for safety functions." },
      "The research found no profile of its own for Industrial Automation Engineer. It treats the title as a synonym of Automation Engineer."],
    ["Equipment Design Engineer", "17-2141", "Designing production equipment", "The 17-2141 and 17-2199.05 tools", "Machinery safety", "P", ["design", "tool"], "me",
      { k: "mc", q: "Under OSHA 1910.212, which of these must be guarded?", a: ["Nip points", "Paint finish", "Name plates", "Cable colours"], why: "Points of operation, nip points, rotating parts, flying chips." },
      "The research found no profile for Equipment Design Engineer; the closest is the reported title Equipment Engineer."],
    ["Product Development Engineer", "17-2141", "Taking products from concept to launch, with prototypes and tests", "The 17-2141 software set", "Design validation and FMEA", "F", ["design", "cad"], "me",
      { k: "mc", q: "In a Pugh matrix, what does S mean?", a: ["Same as the datum", "Superior", "Score", "Safety"], why: "Better (+), same (S) or worse (−)." }],
    ["Product Design Engineer", "17-2141", "Design engineering; in the UK the same job as a design or CAD engineer", "CAD", "Drawing standards and tolerance stacks", "F", ["cad", "design"], "me",
      { k: "mc", q: "A moulded box needs draft on a textured face. About how much?", a: ["3 to 5°", "0°", "0.1°", "45°"], why: "Protolabs: 1 to 2° polished, 3 to 5° textured." }],
    ["Prototype Development Engineer", "17-2141", "Building and testing prototypes and getting approvals", "CAD, shop tools and 3D printing", "OSHA and EPA compliance in one posting", "S", ["design", "cad"], "me",
      { k: "num", q: "How many additive process categories does ISO/ASTM 52900 define?", ans: 7, tol: 0, unit: "", why: "Seven." } ],
    ["Tooling Engineer", "17-2141", "Moulds and dies: design, build, qualification, quotes and outside vendors", "CAD and mould-flow software", "Tool qualification and PPAP", "S", ["tool", "design"], "me",
      { k: "mc", q: "A moulded part shows sink marks behind its ribs. What's the likely cause?", a: ["Ribs thicker than about 60% of the wall", "Too much draft", "The gate is too small", "The part is too cold"], why: "Protolabs: no more than 60% of the wall." }],
    ["Fixture Design Engineer", "17-2141", "Fixtures that locate and clamp parts for machining, welding and inspection", "SolidWorks, Creo, NX, CATIA; GD&T; tolerance analysis", "Foolproofing pins and clamping without damage", "S", ["tool", "cad"], "me",
      { k: "mc", q: "Carr Lane warns against which fixture mistake?", a: ["Redundant locators", "Using clamps", "Foolproofing pins", "Plane location"], why: "Locate once, clamp against the locators." }],
    ["Hydraulic Systems Engineer", "17-2141", "Sizing cylinders, pumps, valves and accumulators; drawing circuits; specifying filtration", "Circuit CAD", "MDG 3007, ISO 4406 and PED", "S", ["hyd", "pneu"], "ifps",
      { k: "num", g: "cyl", q: "160 bar on an 80 mm bore. Extend force in kN?", ans: 80.4, tol: 0.1, unit: "kN", why: "16,000,000 × π × 0.04² = 80.4 kN." }],
    ["Pneumatic Systems Engineer", "17-2141", "Pneumatic circuits for automation cells", "Festo FluidSIM and FluidDraw", "OSHA 1910.242(b) and lockout/tagout", "S", ["pneu", "robot"], null,
      { k: "mc", q: "You need 1500 N from a cylinder at 6 bar. With the 25% rule of thumb, size it for about...", a: ["1875 N", "1500 N", "1200 N", "3000 N"], why: "1500 × 1.25 = 1875 N. Worked from the PDH Online rule of thumb." },
      "Pneumatic Systems Engineer has the thinnest evidence of any role: one job posting and no education source."],
    ["Thermal Engineer", "17-2141", "Thermal design and testing through EVT, DVT and PVT builds", "FloTHERM, Icepak, 6SigmaET, STAR-CCM+", "ASTM D5470, JESD51, 8D and FMEA", "S", ["therm", "fea"], null,
      { k: "num", g: "sink", q: "A 10 W part sits on 1.5, 0.5 and 2.0 °C/W in series. Rise above the air, in °C?", ans: 40, tol: 0.1, unit: "°C", why: "10 × 4.0 = 40 °C." }],
    ["Fluid Mechanics Engineer", "17-2141", "In practice CFD: meshing, solving and validating flows", "OpenFOAM, STAR-CCM+", "The NASA NPARC process and ASME V&V 20", "S", ["fea", "therm"], null,
      { k: "mc", q: "Your CFD drag changes 12% from the medium to the fine mesh. What next?", a: ["Refine again; it hasn't converged", "Publish it", "Use the coarse mesh", "Change the fluid"], why: "Blogs advise changes under 5% between three meshes." },
      "Fluid Mechanics Engineer isn't a literal job title in any source; the market title is CFD engineer."],
    ["Structural Engineer", null, "In the UK a civil profession: buildings and bridges. Machine structures overlap stress analysis", "Civil design codes", "Chartership", "F", ["struct", "fea"], "struct",
      { k: "num", g: "euler", q: "A solid 40 mm steel strut (E = 200 GPa), 2 m long, both ends fixed (K = 0.5). Buckling load in kN?", ans: 248, tol: 1, unit: "kN", why: "π² × 200,000 × 125,664 / 1000² = 248 kN." },
      "Structural engineering of machines had no source; Prospects profiles the civil profession."],
    ["Stress Analysis Engineer", "17-2141", "Hand calculations and FEA, a stress report per drawing, margins of safety", "NASTRAN, FEMAP, Patran; Bruhn, Niu, Roark", "Margins of safety", "S", ["struct", "fea"], null,
      { k: "num", g: "mos", q: "A bracket fails at 180 kN; the design load is 120 kN. Margin of safety?", ans: 0.5, tol: 0.01, unit: "", why: "180 / 120 − 1 = 0.5." }],
    ["Finite Element Analysis (FEA) Engineer", "17-2141", "Building models, running convergence studies and correlating with strain gauges", "ANSYS, Abaqus", "ASME V&V 10 and mesh convergence", "F", ["fea", "struct"], "nafems",
      { k: "mc", q: "A plate-with-a-hole check model shows Kt = 1.4. What do you suspect?", a: ["The mesh or set-up is wrong; theory gives about 3", "The plate is too strong", "Nothing, 1.4 is right", "The material is wrong"], why: "A small hole in a wide plate gives Kt ≈ 3." }],
    ["Computational Mechanics Engineer", "17-2141", "Nonlinear and impact codes and user material models", "LS-DYNA, IMPETUS, UMAT", "ASME V&V 40 in medical work", "S", ["fea", "struct"], null,
      { k: "mc", q: "Which code is named for impact and nonlinear work?", a: ["LS-DYNA", "Minitab", "TIA Portal", "FloTHERM"], why: "From the JHU APL posting." }],
    ["CAD Engineer", "17-3013", "From a spec to a 3D model, drawings and BOM, then checking and revising", "CAD, 3D scanning, document management, Rhino", "Drawing standards and revision control", "F", ["cad", "design"], "cad",
      { k: "mc", q: "A European drawing shows the right-side view to the LEFT of the front view. Which projection is it?", a: ["First-angle", "Third-angle", "Isometric", "Perspective"], why: "First-angle puts it on the left." }],
    ["Mechanical Simulation Engineer", "17-2141", "FEA and CAE work under another name", "As an FEA engineer", "As an FEA engineer", "S", ["fea", "therm"], null,
      { k: "mc", q: "How many elements through a thin wall should you start with?", a: ["About 4", "1", "100", "It doesn't matter"], why: "SimScale: about 4, at least 2." },
      "Mechanical Simulation Engineer is treated as a synonym of FEA engineer; no profile of its own was found."],
    ["Reliability Engineer", "17-2112.02", "Weibull analysis, RCM and failure reviews", "Weibull++ and a CMMS", "RCM to SAE JA1011", "F", ["rel", "lean"], "cre",
      { k: "num", g: "avail", q: "MTBF 90 h, MTTR 10 h. Inherent availability?", ans: 0.9, tol: 0.002, unit: "", why: "90 / 100 = 0.9." }],
    ["Maintenance Engineer", "49-9041", "Planning preventive and predictive maintenance, repairs under lockout, running the CMMS", "CMMS, PLCs, vibration and infrared tools", "Lockout/tagout and hydraulic stored energy", "F", ["rel", "hyd"], "cmrp",
      { k: "mc", q: "Before opening a hydraulic line, you have isolated and locked the pump. What next, per MDG 3007?", a: ["Depressurise and lock the bleed open", "Open the line", "Remove the lock", "Top up the oil"], why: "Isolate, lock, depressurise, lock the bleed open, verify." }],
    ["Machine Commissioning Engineer", null, "Running the FAT, installing, running the SAT and handing over", "Test protocols and PLC laptops", "FAT, SAT and IQ/OQ/PQ", "F", ["install", "valid"], "comm",
      { k: "mc", q: "Which comes first?", a: ["FAT at the builder", "SAT on site", "Handover", "PQ"], why: "FAT, install, SAT, handover." }],
    ["Machine Installation Engineer", "49-9044", "Setting, levelling, grouting and aligning machines; rigging loads", "Laser alignment (SKF TKSA) and slings", "OSHA 1910.184 and soft foot", "F", ["install", "rel"], null,
      { k: "mc", q: "A pump foot rocks 0.2 mm when you loosen its bolt. What is it?", a: ["Soft foot, above the 0.05 mm limit", "Normal settling", "Thermal growth", "Fine under 1 mm"], why: "Soft foot should be under 0.05 mm." },
      "The research found no engineer profile for installation; O*NET has it as a millwright trade (49-9044)."],
    ["Machine Validation Engineer", "17-2112.02", "Validation master plans, test cases, SOPs and change notices; running IQ, OQ and PQ", "TrackWise, IndySoft, Power BI, SQL", "FDA QMSR, process validation and GAMP 5", "F", ["valid", "install"], null,
      { k: "mc", q: "Which qualification proves the machine performs in real production?", a: ["PQ", "IQ", "OQ", "FAT"], why: "IQ installed, OQ operates, PQ performs." }],
  ];
  const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const cap = (s) => s[0].toUpperCase() + s.slice(1);
  function roleUnit(name) {
    const r = ROLES.find((x) => x[0] === name);
    if (!r) return null;
    const [, code, focus, tools, safety, ev, br, cred, own, gap] = r;
    const src = ev === "F" ? (code ? `${SRC.onet} ${code}` : SRC.rep) : ev === "S" ? DSRC.S : `${SRC.rep} (${DSRC.P})`;
    const facts = [];
    if (code) facts.push([`Closest O*NET occupation: ${code} ${OCC[code]}.${EDU[code] ? ` ${cap(EDU[code])}.` : ""}`, SRC.onet]);
    else facts.push(["This title has no US O*NET occupation of its own.", SRC.rep]);
    facts.push([`Day to day: ${focus}.`, src]);
    facts.push([`Tools named in the sources: ${tools}. Safety and quality: ${safety}.`, src]);
    if (cred) facts.push([CRED[cred], SRC.rep]);
    const others = ROLES.filter((x) => x[0] !== name && x[2] !== focus).map((x) => x[2]);
    const qs = [
      code
        ? { k: "mc", q: `Which O*NET occupation is the closest match for ${name}?`, a: [`${code} ${OCC[code]}`, ...shuffle(Object.keys(OCC).filter((c) => c !== code)).slice(0, 3).map((c) => `${c} ${OCC[c]}`)], why: `The report places ${name} under ${code}.` }
        : { k: "mc", q: `Does ${name} have a US O*NET occupation of its own?`, a: ["No", "Yes, 17-2141", "Yes, 17-2112", "Yes, 49-9041"], why: "The report found no O*NET code for it." },
      { k: "mc", q: `Which of these is the day-to-day work of a ${name}?`, a: [focus, ...shuffle(others).slice(0, 3)], why: focus + "." },
      own,
    ];
    return { id: "r-" + slug(name), title: name, facts, qs, gap: gap || null, branches: br };
  }
  function unitsFor(role) {
    const ru = roleUnit(role);
    const list = [];
    if (ru) list.push(ru);
    list.push(...CORE);
    for (const b of ru ? ru.branches : []) list.push({ id: "b-" + b, ...BR[b] });
    return list;
  }

  // ---------- fresh numbers ----------
  // Only the inputs change. Formulas and stated constants (E, α, c, R, σ, K = 0.2, A₂...)
  // stay as the source gives them.
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const fx = (n, dp = 3) => String(+(+n).toFixed(dp));
  const rel = (a, p = 0.005) => +Math.max(Math.abs(a) * p, 1e-4).toPrecision(2);
  const W = "Worked from the formula.";
  const GEN = {
    tomm() { const m = pick([0.05, 0.12, 0.25, 0.4, 0.75, 1.2, 2.5]), a = m * 1000; return { q: `How many millimetres is ${m} m?`, ans: +a.toFixed(3), tol: 0.01, why: `There are 1000 mm in 1 m, so ${m} × 1000 = ${fx(a)} mm.` }; },
    tonewton() { const k = pick([0.5, 1.5, 2, 3, 4.5, 12]), a = k * 1000; return { q: `How many newtons is ${k} kN?`, ans: +a.toFixed(3), tol: 0.01, why: `Kilo is 1000, so ${k} kN = ${k} × 1000 = ${fx(a)} N.` }; },
    weight() { const m = pick([2.0, 5.0, 8.0, 12, 20, 25]), a = m * 9.8; return { q: `What does a ${m} kg toolbox weigh, in newtons? (g = 9.80 m/s²)`, ans: +a.toFixed(2), tol: 0.05, why: `w = m × g = ${m} × 9.80 = ${fx(a, 2)} N.` }; },
    fma() { const m = pick([10, 20, 40, 60, 150]), ac = pick([0.5, 1.5, 2, 3]), a = m * ac; return { q: `A net force accelerates a ${m} kg cart at ${ac} m/s². What is the force, in N?`, ans: +a.toFixed(2), tol: 0.01, why: `F = m × a = ${m} × ${ac} = ${fx(a, 2)} N.` }; },
    wrenchf() { const d = pick([0.2, 0.25, 0.3, 0.4, 0.5]), f = pick([40, 60, 80, 100, 120]), t = +(f * d).toFixed(2); return { q: `A bolt needs ${t} N·m. Your wrench is ${d} m long. How much force at right angles, in N?`, ans: f, tol: 0.01, why: `Force = moment / distance = ${t} / ${d} = ${f} N.` }; },
    gauge() { const g = pick([2, 4, 5, 6, 7, 8, 10]), a = g + 1.013; return { q: `A gauge reads ${g} bar. What is the absolute pressure in bar? (Atmosphere = 1.013 bar.)`, ans: +a.toFixed(3), tol: 0.002, why: `${g} + 1.013 = ${fx(a)} bar absolute.` }; },
    kelvin() { const k = pick([250, 300, 320, 350, 373.15, 400, 500]), a = k - 273.15; return { q: `What is ${k} K in °C?`, ans: +a.toFixed(2), tol: 0.01, why: `${k} − 273.15 = ${fx(a, 2)} °C.` }; },
    vernier() { const m = pick([8, 12, 17, 23, 31, 46]), l = pick([3, 7, 11, 18, 24, 36]), a = m + l * 0.02; return { q: `Vernier caliper, 0.02 mm resolution. The main scale reads ${m} mm and line ${l} lines up. Reading in mm?`, ans: +a.toFixed(2), tol: 0.001, why: `${m} + ${l} × 0.02 = ${fx(a, 2)} mm.` }; },
    wrench() { const f = pick([50, 80, 100, 150, 200]), d = pick([0.2, 0.25, 0.3, 0.4, 0.5]), a = f * d; return { q: `You push ${f} N at right angles on a wrench, ${d} m from the bolt. Torque in N·m?`, ans: +a.toFixed(2), tol: 0.01, why: `${f} × ${d} = ${fx(a, 2)} N·m. ${W}` }; },
    beam() { const L = pick([4, 5, 6, 8, 10]), P = pick([6, 10, 12, 15, 20]), x = pick([1, 2, 3].filter((v) => v < L)), b = P * x / L;
      return { q: `A ${L} m beam rests on supports A and B at its ends. A ${P} kN load sits ${x} m from A. What does support B carry, in kN?`, ans: +b.toFixed(3), tol: 0.01, why: `Moments about A: B × ${L} = ${P} × ${x}, so B = ${fx(b)} kN and A = ${fx(P - b)} kN.` }; },
    slip() { const m = pick([0.2, 0.3, 0.4, 0.5, 0.6, 0.8]), a = Math.atan(m) * 180 / PI; return { q: `μs = ${m}. At what slope angle does a block start to slide, in degrees?`, ans: +a.toFixed(1), tol: 0.5, why: `tan⁻¹(${m}) = ${fx(a, 1)}°.` }; },
    expand() { const L = pick([0.5, 1, 1.5, 2, 3]), t = pick([20, 40, 60, 80, 100]), a = 23.2e-6 * L * 1000 * t;
      return { q: `A ${L} m 6061 aluminium bar (α = 23.2 × 10⁻⁶ per °C) is heated by ${t} °C. How much does it grow, in mm?`, ans: +a.toFixed(3), tol: 0.01, why: `23.2e-6 × ${L * 1000} × ${t} = ${fx(a)} mm. Worked from ΔL = αLΔT.` }; },
    vickers() { const F = pick([10, 20, 30, 50]), d = pick([0.2, 0.3, 0.4, 0.5]), a = 1.8544 * F / (d * d);
      return { q: `Vickers test at ${F} kgf. The indent diagonal is ${d} mm. HV?`, ans: Math.round(a), tol: 1, why: `1.8544 × ${F} / ${d}² = ${Math.round(a)} HV. Worked from the Vickers formula.` }; },
    brinell() { const h = pick([150, 180, 200, 229, 250, 300]), a = (h / 2) * 6.895;
      return { q: `A steel reads HB ${h}. Roughly what tensile strength is that in MPa? (HB/2 gives ksi; 1 ksi = 6.895 MPa.)`, ans: Math.round(a), tol: 5, why: `${h} / 2 = ${h / 2} ksi × 6.895 = ${Math.round(a)} MPa. Worked from the Brinell rule of thumb.` }; },
    stress() { const F = pick([5, 10, 20, 30, 50]), A = pick([50, 100, 200, 250, 500]), a = F * 1000 / A;
      return { q: `${F} kN pulls on a bar with a ${A} mm² cross-section. Stress in MPa?`, ans: +a.toFixed(2), tol: 0.1, why: `${F * 1000} N / ${A} mm² = ${fx(a, 2)} MPa.` }; },
    stretch() { const F = pick([10, 20, 30]), L = pick([1, 1.5, 2]), A = pick([100, 200, 400]), [m, E] = pick([["aluminium", 70], ["steel", 200]]), a = F * 1000 * L * 1000 / (A * E * 1000);
      return { q: `A ${m} bar (E = ${E} GPa), ${L} m long, ${A} mm², carries ${F} kN. How far does it stretch, in mm?`, ans: +a.toFixed(3), tol: rel(a), why: `${F * 1000} × ${L * 1000} / (${A} × ${E * 1000}) = ${fx(a)} mm. Worked from δ = FL/AE.` }; },
    fos() { const s = pick([80, 100, 125, 150, 200]), a = 250 / s; return { q: `A36 steel yields at 250 MPa. The working stress is ${s} MPa. Factor of safety?`, ans: +a.toFixed(2), tol: 0.01, why: `250 / ${s} = ${fx(a, 2)}.` }; },
    kt() { const s = pick([20, 30, 40, 50, 60]); return { q: `Nominal stress ${s} MPa in a wide plate with a small hole (Kt = 3). Peak stress at the hole, in MPa?`, ans: s * 3, tol: 0.1, why: `${s} × 3 = ${s * 3} MPa.` }; },
    endur() { const u = pick([300, 400, 500, 600, 700, 800]), a = Math.min(0.5 * u, 290);
      return { q: `Steel with a tensile strength of ${u} MPa. Endurance limit estimate, in MPa?`, ans: a, tol: 0.5, why: a === 290 ? `0.5 × ${u} = ${0.5 * u}, above the cap, so 290 MPa.` : `0.5 × ${u} = ${a} MPa, below the 290 MPa cap.` }; },
    bend() { const b = pick([20, 30, 50]), h = pick([60, 80, 100]), M = pick([1, 2, 5]), up = Math.random() < 0.5, [B, H] = up ? [b, h] : [h, b], a = 6 * M * 1e6 / (B * H * H);
      return { q: `A rectangle ${B} mm wide and ${H} mm tall carries a ${M} kN·m bending moment. Peak bending stress in MPa?`, ans: +a.toFixed(2), tol: rel(a), why: `6 × ${M * 1e6} / (${B} × ${H}²) = ${fx(a, 2)} MPa. Worked from σ = 6M/(bh²).` }; },
    torsion() { const D = pick([20, 30, 40, 50, 60]), T = pick([200, 500, 1000, 1500]), a = 16 * T * 1000 / (PI * D ** 3);
      return { q: `A solid ${D} mm shaft carries ${T} N·m of torque. Shear stress in MPa?`, ans: +a.toFixed(1), tol: Math.max(0.1, rel(a)), why: `16 × ${T * 1000} / (π × ${D}³) = ${fx(a, 1)} MPa. Worked from τ = Tr/J.` }; },
    euler(q) { const fixd = /both ends fixed/.test(q.q), K = fixd ? 0.5 : 1, d = pick([30, 40, 50]), L = pick([1.5, 2, 3]), I = PI * d ** 4 / 64, a = PI * PI * 200000 * I / (K * L * 1000) ** 2 / 1000;
      return { q: fixd ? `A solid ${d} mm steel strut (E = 200 GPa), ${L} m long, both ends fixed (K = 0.5). Buckling load in kN?` : `A solid ${d} mm steel rod (E = 200 GPa), ${L} m long, pinned at both ends. Buckling load in kN?`,
        ans: +a.toFixed(1), tol: Math.max(0.3, rel(a)), why: `I = π × ${d}⁴ / 64 = ${Math.round(I)} mm⁴. π² × 200,000 × ${Math.round(I)} / (${K} × ${L * 1000})² = ${fx(a, 1)} kN.` }; },
    defl() { const P = pick([5, 10, 20]), L = pick([2, 3, 4, 5]), a = P * 1000 * L ** 3 / (48 * 200e9 * 8e-6) * 1000;
      return { q: `Simply supported beam, ${P} kN at the centre, span ${L} m, E = 200 GPa, I = 8 × 10⁻⁶ m⁴. Deflection in mm?`, ans: +a.toFixed(2), tol: Math.max(0.02, rel(a)), why: `${P * 1000} × ${L}³ / (48 × 200e9 × 8e-6) = ${fx(a, 2)} mm.` }; },
    vm() { const s = pick([60, 80, 100, 120]), t = pick([30, 40, 50, 60]), a = Math.sqrt(s * s + 3 * t * t);
      return { q: `A shaft surface sees ${s} MPa bending and ${t} MPa shear. Von Mises stress, √(σ² + 3τ²), in MPa?`, ans: +a.toFixed(1), tol: 0.1, why: `√(${s * s} + ${3 * t * t}) = ${fx(a, 1)} MPa.` }; },
    dist() { const v = pick([10, 15, 20, 27, 30]), t = pick([4, 5, 6, 8, 9, 10]), a = v * t / 2;
      return { q: `A car speeds up evenly from rest to ${v} m/s in ${t} s. Distance covered in m?`, ans: a, tol: 0.1, why: `a = ${v}/${t} m/s². s = ½ × a × ${t}² = ${fx(a, 1)} m.` }; },
    ke() { const m = pick([500, 800, 1000, 1200, 1500]), v = pick([10, 15, 20, 25, 30]), a = 0.5 * m * v * v / 1000;
      return { q: `A ${m} kg car moves at ${v} m/s. Kinetic energy in kJ?`, ans: a, tol: 0.1, why: `½ × ${m} × ${v}² = ${fx(a * 1000, 0)} J.` }; },
    power() { const m = pick([50, 100, 150, 200]), h = pick([1, 2, 3]), t = pick([2, 3, 4, 5]), a = m * 9.8 * h / t;
      return { q: `Lift ${m} kg by ${h} m in ${t} s. Power in watts? (g = 9.8)`, ans: +a.toFixed(1), tol: Math.max(1, rel(a)), why: `${m} × 9.8 × ${h} / ${t} = ${fx(a, 1)} W.` }; },
    wn() { const m = pick([2, 4, 5, 10]), k = pick([500, 1000, 2000, 4000]), a = Math.sqrt(k / m);
      return { q: `${m} kg on a ${k} N/m spring. Natural frequency ωn in rad/s?`, ans: +a.toFixed(2), tol: 0.05, why: `√(${k}/${m}) = ${fx(a, 2)} rad/s.` }; },
    bc() { const m = pick([2, 4, 5, 10]), k = pick([500, 1000, 2000, 4000]), a = 2 * Math.sqrt(m * k);
      return { q: `${m} kg on a ${k} N/m spring. Critical damping bc = 2√(mk), in kg/s?`, ans: +a.toFixed(1), tol: 0.5, why: `2 × √(${m} × ${k}) = ${fx(a, 1)} kg/s.` }; },
    gear() { const z1 = pick([12, 15, 20, 24]), z2 = pick([36, 40, 48, 60]), n = pick([900, 1200, 1500, 1800]), a = n * z1 / z2;
      return { q: `A ${z1}-tooth gear at ${n} rpm drives a ${z2}-tooth gear. Output speed in rpm?`, ans: +a.toFixed(1), tol: 0.5, why: `${n} × ${z1} / ${z2} = ${fx(a, 1)} rpm.` }; },
    l10() { const C = pick([20, 30, 40, 50]), P = pick([2, 4, 5, 10]), a = (C / P) ** 3;
      return { q: `Ball bearing, C = ${C} kN, load P = ${P} kN. L10 life in millions of revolutions?`, ans: +a.toFixed(1), tol: Math.max(1, rel(a)), why: `(${C}/${P})³ = ${fx(a, 1)} million revolutions.` }; },
    spring() { const d = pick([2, 2.5, 3, 4]), D = pick([16, 20, 24, 30]), n = pick([6, 8, 10]), a = 79300 * d ** 4 / (8 * D ** 3 * n);
      return { q: `Spring: G = 79,300 MPa, wire d = ${d} mm, coil D = ${D} mm, ${n} active coils. Rate in N/mm?`, ans: +a.toFixed(2), tol: Math.max(0.02, rel(a)), why: `79,300 × ${d}⁴ / (8 × ${D}³ × ${n}) = ${fx(a, 2)} N/mm. ${W}` }; },
    bolt() { const [m, d] = pick([[6, 6], [8, 8], [10, 10], [12, 12], [16, 16]]), F = pick([5, 10, 15, 20, 30]), a = 0.2 * F * 1000 * d / 1000;
      return { q: `Dry bolt (K = 0.2), M${m} (d = ${d} mm), preload ${F} kN. Tightening torque in N·m?`, ans: +a.toFixed(2), tol: 0.1, why: `0.2 × ${F * 1000} × ${d / 1000} = ${fx(a, 2)} N·m.` }; },
    tapdrill() { const [m, p] = pick([[3, 0.5], [4, 0.7], [5, 0.8], [6, 1], [8, 1.25], [10, 1.5], [12, 1.75]]), a = +(m - p).toFixed(2);
      return { q: `Tap drill for M${m} × ${p}, in mm (major diameter − pitch)?`, ans: a, tol: 0.01, why: `${m} − ${p} = ${a} mm.` }; },
    screw() { const F = pick([500, 1000, 2000]), L = pick([5, 10, 20]), e = pick([0.9, 0.95]), a = F * L / 1000 / (2 * PI * e);
      return { q: `Ball screw: ${F} N load, ${L} mm lead, efficiency ${e}. Drive torque in N·m?`, ans: +a.toFixed(3), tol: 0.01, why: `${F} × ${L / 1000} / (2π × ${e}) = ${fx(a)} N·m.` }; },
    bonus() { const m = pick([1, 2, 4, 6, 8]), meas = 0.49 + m / 1000, a = 0.01 + m / 1000;
      return { q: `Hole Ø0.500 ±0.010, position Ø0.010 at MMC. The hole measures ${meas.toFixed(3)}. Total position tolerance?`, ans: +a.toFixed(3), tol: 0.0002, why: `MMC = 0.490. Bonus ${meas.toFixed(3)} − 0.490 = ${(m / 1000).toFixed(3)}. Total 0.010 + ${(m / 1000).toFixed(3)} = ${a.toFixed(3)}.` }; },
    stackwc() { const n = pick([3, 4, 5, 6]), t = pick([0.05, 0.1, 0.15, 0.2]), a = n * t;
      return { q: `${n} parts, each ±${t} mm, stack in a row. Worst-case total, ± in mm?`, ans: +a.toFixed(3), tol: 0.001, why: `${t} × ${n} = ${fx(a)} mm.` }; },
    stackrss() { const n = pick([3, 4, 5, 6]), t = pick([0.05, 0.1, 0.15, 0.2]), a = Math.sqrt(n) * t;
      return { q: `${n} parts, each ±${t} mm. RSS total, ± in mm?`, ans: +a.toFixed(3), tol: 0.001, why: `√(${n} × ${t}²) = ${fx(a)} mm.` }; },
    ba() { const R = pick([1, 2, 3]), T = pick([1, 1.5, 2]), A = pick([45, 90, 120]), a = PI * (R + 0.44 * T) * A / 180;
      return { q: `${A}° bend, R = ${R} mm, T = ${T} mm, K = 0.44. Bend allowance in mm?`, ans: +a.toFixed(2), tol: 0.01, why: `π × (${R} + 0.44 × ${T}) × ${A} / 180 = ${fx(a, 2)} mm.` }; },
    heat() { const m = pick([1, 2, 3, 5]), t1 = pick([10, 15, 20]), t2 = pick([60, 80, 85, 95]), a = m * 4186 * (t2 - t1) / 1000;
      return { q: `Heat ${m} kg of water from ${t1} °C to ${t2} °C (c = 4186 J/kg·°C). Energy in kJ?`, ans: +a.toFixed(1), tol: 0.5, why: `${m} × 4186 × ${t2 - t1} = ${Math.round(a * 1000)} J.` }; },
    rho() { const t = pick([0, 10, 20, 30, 40]), a = 101325 / (287 * (t + 273.15));
      return { q: `Air at ${t} °C and 101,325 Pa, R = 287 J/(kg·K). Density in kg/m³?`, ans: +a.toFixed(3), tol: 0.002, why: `101,325 / (287 × ${fx(t + 273.15, 2)}) = ${fx(a)} kg/m³.` }; },
    carnot() { const h = pick([573, 673, 773, 873]), c = pick([288, 293, 303]), a = (1 - c / h) * 100;
      return { q: `An engine runs between ${h} K and ${c} K. Carnot efficiency in %?`, ans: +a.toFixed(1), tol: 0.1, why: `1 − ${c}/${h} = ${fx(a / 100, 3)}.` }; },
    otto() { const r = pick([6, 8, 9, 10, 12]), a = (1 - 1 / r ** 0.4) * 100;
      return { q: `Ideal Otto cycle, compression ratio ${r}, γ = 1.4. Efficiency in %?`, ans: +a.toFixed(1), tol: 0.1, why: `1 − 1/${r}^0.4 = ${fx(a / 100, 3)}.` }; },
    comp() { const m = pick([0.5, 1, 2]), dt = pick([100, 150, 200, 250]), a = m * 1015 * dt / 1000;
      return { q: `A compressor warms ${m} kg/s of air by ${dt} K (cp = 1015 J/kg·K). Power in kW?`, ans: +a.toFixed(1), tol: 0.5, why: `${m} × 1015 × ${dt} = ${Math.round(a * 1000)} W.` }; },
    hydro() { const h = pick([2, 5, 10, 20, 30]), a = 1000 * 9.81 * h / 1000;
      return { q: `Pressure at ${h} m under fresh water (ρ = 1000, g = 9.81), in kPa?`, ans: +a.toFixed(2), tol: 0.1, why: `1000 × 9.81 × ${h} = ${Math.round(a * 1000)} Pa.` }; },
    cont() { const [d1, d2] = pick([[100, 50], [80, 40], [60, 30], [100, 25], [50, 25]]), v = pick([0.5, 1, 1.5, 2]), a = v * (d1 / d2) ** 2;
      return { q: `Water at ${v} m/s goes from a ${d1} mm pipe into a ${d2} mm pipe. New speed in m/s?`, ans: +a.toFixed(2), tol: 0.01, why: `Speed × (${d1}/${d2})² = ${fx(a, 2)} m/s.` }; },
    darcy() { const L = pick([20, 50, 100]), D = pick([0.025, 0.05, 0.1]), v = pick([1, 1.5, 2]), a = 0.02 * (L / D) * v * v / (2 * 9.81);
      return { q: `λ = 0.02, ${L} m of ${D} m pipe, ${v} m/s. Head loss in m? (g = 9.81)`, ans: +a.toFixed(2), tol: Math.max(0.01, rel(a)), why: `0.02 × (${L}/${D}) × ${v}² / (2 × 9.81) = ${fx(a, 2)} m.` }; },
    pump() { const Q = pick([0.005, 0.01, 0.02]), H = pick([10, 20, 30, 50]), e = pick([0.6, 0.7, 0.8]), a = 1000 * 9.81 * Q * H / e / 1000;
      return { q: `Pump: Q = ${Q} m³/s, H = ${H} m, η = ${e}, water. Shaft power in kW?`, ans: +a.toFixed(2), tol: Math.max(0.01, rel(a)), why: `1000 × 9.81 × ${Q} × ${H} / ${e} = ${Math.round(a * 1000)} W.` }; },
    reyn() { const v = pick([0.02, 0.03, 0.5, 1, 2]), D = pick([0.01, 0.02, 0.025, 0.05]), re = 1000 * v * D / 0.001, lam = re < 2000;
      if (re >= 1500 && re <= 4000) return {}; // stay away from the contested band
      const R = Math.round(re).toLocaleString("en-US"), wrongRe = Math.round(lam ? re * 100 : re / 100).toLocaleString("en-US");
      return { q: `Water (ρ = 1000, μ = 0.001 Pa·s) at ${v} m/s in a ${D * 1000} mm pipe. The flow is...`,
        a: lam ? [`Laminar (Re = ${R})`, `Turbulent (Re = ${R})`, `Turbulent (Re = ${wrongRe})`, `Laminar (Re = ${wrongRe})`] : [`Turbulent (Re = ${R})`, `Laminar (Re = ${R})`, `Laminar (Re = ${wrongRe})`, `Turbulent (Re = ${wrongRe})`],
        why: `1000 × ${v} × ${D} / 0.001 = ${R}, ${lam ? "well below" : "far above"} about 2000 to 2300.` }; },
    lam() { const re = pick([400, 500, 800, 1000, 1280]), a = 64 / re; return { q: `Laminar flow at Re = ${re}. Darcy friction factor λ = 64/Re?`, ans: +a.toFixed(4), tol: 0.0005, why: `64 / ${re} = ${fx(a, 4)}.` }; },
    pascal() { const F = pick([50, 100, 200]), A1 = pick([1, 2, 5]), A2 = pick([25, 50, 100]), a = F * A2 / A1;
      return { q: `${F} N pushes a ${A1} cm² piston. The output piston is ${A2} cm². Output force in N?`, ans: a, tol: 1, why: `${F} × ${A2} / ${A1} = ${a} N. Worked from Pascal's principle.` }; },
    cyl(q) { const p = pick([50, 100, 160, 200]), d = pick([40, 50, 63, 80, 100]), a = p * 1e5 * PI * (d / 2000) ** 2 / 1000;
      return { q: `${p} bar on a ${d} mm bore cylinder. Extend force in kN?`, ans: +a.toFixed(2), tol: Math.max(0.05, rel(a)), why: `${p * 1e5} Pa × π × ${d / 2000}² = ${Math.round(a * 1000)} N.` }; },
    hhp() { const g = pick([5, 10, 15, 20, 30]), p = pick([1000, 1500, 2000, 2500, 3000]), a = g * p / 1714;
      return { q: `${g} gpm at ${p} psi. Hydraulic horsepower?`, ans: +a.toFixed(2), tol: 0.1, why: `${g} × ${p} / 1714 = ${fx(a, 2)} hp.` }; },
    pneu() { const d = pick([32, 40, 50, 63, 80]), p = pick([4, 5, 6, 7]), a = p * 1e5 * PI * (d / 2000) ** 2;
      return { q: `Pneumatic cylinder, ${d} mm bore, ${p} bar gauge. Force before friction, in N?`, ans: Math.round(a), tol: Math.max(3, rel(a)), why: `${p * 1e5} × π × ${d / 2000}² = ${Math.round(a)} N.` }; },
    cr() { const p = pick([60, 80, 90, 100, 110]), a = (p + 14.7) / 14.7; return { q: `Compression ratio at ${p} psig, (p + 14.7)/14.7?`, ans: +a.toFixed(2), tol: 0.01, why: `${fx(p + 14.7, 1)} / 14.7 = ${fx(a, 2)}.` }; },
    cond() { const k = pick([0.84, 0.04, 50, 205]), A = pick([0.5, 1, 2]), t = pick([4, 10, 20]), dT = pick([10, 20, 30]), a = k * A * dT / (t / 1000);
      return { q: `${A} m² of a ${t} mm layer, k = ${k} W/mK, ${dT} K across it. Heat flow in W?`, ans: +a.toFixed(1), tol: Math.max(1, rel(a)), why: `${k} × ${A} × ${dT} / ${t / 1000} = ${fx(a, 1)} W.` }; },
    conv() { const h = pick([5, 10, 25, 50]), A = pick([0.2, 0.5, 1]), dT = pick([20, 40, 60]), a = h * A * dT;
      return { q: `h = ${h} W/m²K, A = ${A} m², ΔT = ${dT} K. Convection in W?`, ans: +a.toFixed(1), tol: 0.5, why: `${h} × ${A} × ${dT} = ${fx(a, 1)} W.` }; },
    rad() { const T = pick([300, 350, 400, 500, 600]), A = pick([0.5, 1, 2]), a = 5.670374419e-8 * A * T ** 4;
      return { q: `A ${A} m² black body at ${T} K. Radiated power in W?`, ans: Math.round(a), tol: Math.max(2, rel(a)), why: `5.670374419e-8 × ${A} × ${T}⁴ = ${Math.round(a)} W.` }; },
    lmtd() { const [a1, a2] = pick([[50, 40], [60, 30], [80, 20], [45, 25], [70, 35]]), a = (a1 - a2) / Math.log(a1 / a2);
      return { q: `Counterflow: ΔT at one end ${a1} °C, at the other ${a2} °C. LMTD in °C?`, ans: +a.toFixed(1), tol: 0.1, why: `(${a1} − ${a2}) / ln(${a1}/${a2}) = ${fx(a, 1)} °C.` }; },
    sink() { const P = pick([5, 10, 15, 20, 30]), rs = pick([[1.5, 0.5, 2.0], [1.52, 0.5, 2.0], [0.8, 0.3, 1.5], [2.0, 0.4, 3.0]]), s = rs.reduce((x, y) => x + y, 0), a = P * s;
      return { q: `A ${P} W chip sits on resistances of ${rs.join(", ")} °C/W in series. Temperature rise above the air, in °C?`, ans: +a.toFixed(2), tol: 0.1, why: `${P} × ${fx(s, 2)} = ${fx(a, 2)} °C.` }; },
    rpn() { const s = pick([2, 5, 7, 8, 10]), o = pick([2, 3, 4, 6]), d = pick([2, 3, 5, 7]);
      return { q: `FMEA: severity ${s}, occurrence ${o}, detection ${d}. RPN?`, ans: s * o * d, tol: 0, why: `${s} × ${o} × ${d} = ${s * o * d}.` }; },
    cpk(q) { const m = pick([12, 13, 14, 15, 16, 17]), s = pick([1, 1.5, 2]), a = Math.min(20 - m, m - 8) / (3 * s);
      return { q: `USL 20, LSL 8, s = ${s}, mean ${m}. Cpk?`, ans: +a.toFixed(3), tol: 0.002, why: `min(20 − ${m}, ${m} − 8) / (3 × ${s}) = ${fx(a)}.` }; },
    ucl() { const x = pick([5, 10, 20, 50]), r = pick([1, 1.6, 2.4, 3]), a = x + 0.577 * r;
      return { q: `X̄ chart, samples of 5 (A₂ = 0.577), grand mean ${x}, R̄ = ${r}. Upper control limit?`, ans: +a.toFixed(3), tol: 0.002, why: `${x} + 0.577 × ${r} = ${fx(a)}.` }; },
    mos() { const f = pick([150, 180, 200, 250, 300]), d = pick([100, 120]), a = f / d - 1;
      return { q: `Failure load ${f} kN, design load ${d} kN. Margin of safety (FoS − 1)?`, ans: +a.toFixed(2), tol: 0.01, why: `${f} / ${d} − 1 = ${fx(a, 2)}.` }; },
    rp() { const l = pick([0.01, 0.015, 0.02, 0.03]), s = pick([0.002, 0.004, 0.005, 0.01]), a = l + 3 * s;
      return { q: `ISO 9283: mean distance l̄ = ${l} mm, S = ${s} mm. Repeatability RP in mm?`, ans: +a.toFixed(3), tol: 0.0005, why: `${l} + 3 × ${s} = ${fx(a)} mm.` }; },
    oee() { const av = pick([0.75, 0.8125, 0.85, 0.9]), pf = pick([0.85, 0.9, 0.931, 0.95]), ql = pick([0.9, 0.913, 0.95, 0.99]), a = av * pf * ql * 100;
      return { q: `Availability ${fx(av * 100, 2)}%, performance ${fx(pf * 100, 1)}%, quality ${fx(ql * 100, 1)}%. OEE in %?`, ans: +a.toFixed(1), tol: 0.1, why: `${av} × ${pf} × ${ql} = ${fx(a / 100, 3)}.` }; },
    takt() { const t = pick([420, 450, 480]), d = pick([420, 600, 840, 900, 960]), a = t * 60 / d;
      return { q: `${t} minutes available a day, customers want ${d} parts. Takt time in seconds?`, ans: +a.toFixed(1), tol: 0.1, why: `${t} × 60 / ${d} = ${fx(a, 1)} s.` }; },
    little() { const th = pick([10, 15, 20, 30]), ct = pick([2, 3, 4, 0.5]), a = th * ct;
      return { q: `Throughput ${th} parts/hour, cycle time ${ct} hours. Work in progress?`, ans: a, tol: 0.1, why: `${th} × ${ct} = ${a}.` }; },
    rel() { const l = pick([0.0005, 0.001, 0.002]), t = pick([100, 200, 500, 1000]), a = Math.exp(-l * t);
      return { q: `λ = ${l} failures per hour. Reliability at ${t} h?`, ans: +a.toFixed(3), tol: 0.002, why: `e^(−${fx(l * t, 2)}) = ${fx(a)}.` }; },
    avail() { const b = pick([40, 50, 90, 100, 200]), r = pick([2, 5, 10, 20]), a = b / (b + r);
      return { q: `MTBF ${b} h, MTTR ${r} h. Inherent availability?`, ans: +a.toFixed(3), tol: 0.002, why: `${b} / ${b + r} = ${fx(a)}.` }; },
    tometre() { const mm = pick([45, 120, 250, 380, 1250, 2400]), a = mm / 1000; return { q: `A drawing says ${mm} mm. How many metres is that?`, ans: a, tol: 0.001, why: `Divide by 1000: ${mm} / 1000 = ${fx(a)} m.` }; },
    mass() { const m = pick([5, 10, 15, 30, 50]), w = +(m * 9.8).toFixed(1); return { q: `A crate weighs ${w} N. What is its mass, in kg? (g = 9.80 m/s²)`, ans: m, tol: 0.05, why: `m = w / g = ${w} / 9.80 = ${m} kg.` }; },
    wrenchmm() { const f = pick([40, 60, 80, 120, 150]), mm = pick([150, 200, 250, 300, 400]), a = f * mm / 1000;
      return { q: `You push ${f} N at right angles, ${mm} mm from the bolt. Torque in N·m?`, ans: +a.toFixed(3), tol: 0.01, why: `${mm} mm = ${fx(mm / 1000)} m first. ${f} × ${fx(mm / 1000)} = ${fx(a, 2)} N·m. ${f} × ${mm} would be a thousand times too big.` }; },
    angle() { const f = pick([60, 80, 100, 120, 200]), d = pick([0.2, 0.25, 0.3, 0.4]), at = pick([30, 90]), a = f * d * (at === 30 ? 0.5 : 1);
      return { q: `You push ${f} N on a wrench ${d} m from the bolt, at ${at}° to the handle. Torque in N·m? (sin ${at}° = ${at === 30 ? "0.5" : "1"})`, ans: +a.toFixed(3), tol: 0.01,
        why: at === 30 ? `Only the part at right angles counts: ${f} × sin 30° = ${f / 2} N. ${f / 2} × ${d} = ${fx(a, 2)} N·m.` : `At 90° all of it counts: ${f} × ${d} = ${fx(a, 2)} N·m.` }; },
    seesaw() { const w1 = pick([200, 250, 300]), d1 = pick([1, 1.5, 2]), w2 = pick([500, 600, 750, 800]), a = w1 * d1 / w2;
      return { q: `A ${w1} N child sits ${d1} m from a seesaw's pivot. How far from the pivot, on the other side, must a ${w2} N adult sit to balance it, in m?`, ans: +a.toFixed(3), tol: 0.01, why: `The turning effects cancel: ${w2} × d = ${w1} × ${d1} = ${fx(w1 * d1, 1)}, so d = ${fx(w1 * d1, 1)} / ${w2} = ${fx(a, 2)} m.` }; },
    rodstress() { const d = pick([8, 10, 12, 16, 20]), F = pick([2, 5, 10, 20]), A = PI * d * d / 4, a = F * 1000 / A;
      return { q: `A round rod ${d} mm across carries ${F} kN. Stress in MPa?`, ans: +a.toFixed(1), tol: Math.max(0.3, rel(a)), why: `r = ${d / 2} mm, so A = π × ${d / 2} × ${d / 2} = ${fx(A, 1)} mm². ${F} kN = ${F * 1000} N. ${F * 1000} / ${fx(A, 1)} = ${fx(a, 1)} MPa.` }; },
  };
  const fresh = (q) => {
    if (!q.g || !GEN[q.g]) return q;
    const n = GEN[q.g](q);
    return n && n.q ? { ...q, ...n } : q;
  };
  const hash = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };


  // ---------- formulas as code ----------
  // Each unit gets one or two "write it as code" questions, using only formulas the unit
  // already teaches. Graded by working the learner's formula out at random inputs, so any
  // correct arrangement passes: F / A, (F)/(A) and F * (1/A) are all right.
  const C = (lhs, expr, vars, q, hint, why) => ({ k: "code", lhs, expr, vars, q, hint, why });
  const CODE = {
    m1: [C("celsius", "kelvin - 273.15", { kelvin: [250, 600] }, "Write the kelvin-to-°C rule as code. The temperature is in a variable called `kelvin`.", "Take away 273.15.", "celsius = kelvin - 273.15, the rule behind the 350 K question."),
      C("absolute", "gauge + atm", { gauge: [0.5, 10], atm: [0.95, 1.05] }, "Write absolute pressure as code, from `gauge` and `atm`.", "Absolute = gauge + atmospheric.", "absolute = gauge + atm, the rule this unit teaches.")],
    m2: [C("M", "F * d", { F: [10, 500], d: [0.05, 2] }, "Write the moment of a force as code. The force is `F` (N) and its distance from the pivot is `d` (m).", "Moment = force × distance. Code writes × as *.", "M = F * d, in N·m.")],
    m3: [C("growth", "alpha * L * dT", { alpha: [1e-5, 3e-5], L: [100, 5000], dT: [10, 200] }, "Write ΔL = αLΔT as code, using `alpha`, `L` and `dT`.", "Multiply all three with *.", "growth = alpha * L * dT.")],
    m4: [C("stress", "F / A", { F: [1000, 50000], A: [10, 1000] }, "Write the stress formula as code. Force `F` is in N and area `A` in mm².", "Stress = force ÷ area. Code writes ÷ as /.", "stress = F / A, which gives MPa when F is in N and A in mm²."),
      C("delta", "F * L / (A * E)", { F: [1000, 50000], L: [100, 3000], A: [10, 1000], E: [50000, 210000] }, "Write the stretch δ = FL/(AE) as code, using `F`, `L`, `A` and `E`.", "Put A * E in brackets, so you divide by both.", "delta = F * L / (A * E). Without the brackets, F * L / A * E would multiply by E."),
      C("fos", "yield_strength / stress", { yield_strength: [100, 600], stress: [10, 300] }, "Write the factor of safety as code, from `yield_strength` and `stress`.", "Strength over working stress.", "fos = yield_strength / stress.")],
    m5: [C("sigma", "6 * M / (b * h^2)", { M: [1e5, 1e7], b: [10, 100], h: [20, 200] }, "Write the bending stress of a rectangle, σ = 6M/(bh²), as code. Use `M`, `b` and `h`; write powers with ^ or **.", "6 * M, divided by (b * h^2).", "sigma = 6 * M / (b * h^2). Python and JavaScript write h**2."),
      C("P", "pi^2 * E * I / (K * L)^2", { E: [70000, 210000], I: [1e3, 1e6], K: [0.5, 2], L: [500, 5000] }, "Write Euler's buckling load P = π²EI/(KL)² as code. Use `pi`, `E`, `I`, `K` and `L`.", "Square (K * L) as a whole: (K * L)^2.", "P = pi^2 * E * I / (K * L)^2.")],
    m6: [C("ke", "0.5 * m * v^2", { m: [1, 2000], v: [0.5, 40] }, "Write kinetic energy, ½mv², as code using `m` and `v`.", "½ is 0.5, or 1/2 in brackets.", "ke = 0.5 * m * v^2."),
      C("wn", "sqrt(k / m)", { k: [100, 10000], m: [0.5, 50] }, "Write the natural frequency ωn = √(k/m) as code. Use `sqrt()`.", "sqrt(k / m).", "wn = sqrt(k / m), in rad/s.")],
    m7: [C("n2", "n1 * z1 / z2", { n1: [100, 3000], z1: [10, 40], z2: [20, 100] }, "Write the output speed of a gear pair as code. The driver turns at `n1` with `z1` teeth; the driven gear has `z2`.", "Speed goes down by the tooth ratio: n1 × z1 ÷ z2.", "n2 = n1 * z1 / z2."),
      C("T", "K * F * d", { K: [0.1, 0.3], F: [1000, 50000], d: [0.004, 0.03] }, "Write the bolt torque rule T = KFd as code.", "Multiply the three.", "T = K * F * d, with d in metres for N·m."),
      C("L10", "(C / P)^3", { C: [5, 100], P: [0.5, 20] }, "Write ball bearing life, L10 = (C/P)³, as code.", "Bracket C / P, then cube it.", "L10 = (C / P)^3, in millions of revolutions.")],
    m9: [C("BA", "pi * (R + K * T) * angle / 180", { R: [0.5, 10], K: [0.3, 0.5], T: [0.5, 5], angle: [30, 150] }, "Write the bend allowance as code: π × (R + K × T) × angle ÷ 180.", "Keep R + K * T in brackets.", "BA = pi * (R + K * T) * angle / 180.")],
    m10: [C("Q", "m * c * dT", { m: [0.1, 10], c: [400, 4200], dT: [1, 100] }, "Write the heat to warm something, Q = mcΔT, as code using `m`, `c` and `dT`.", "Multiply the three.", "Q = m * c * dT, in joules."),
      C("eff", "1 - Tc / Th", { Tc: [250, 350], Th: [400, 900] }, "Write Carnot efficiency as code, from the cold and hot temperatures `Tc` and `Th` in kelvin.", "1 minus the ratio.", "eff = 1 - Tc / Th. Division happens before the minus.")],
    m11: [C("p", "rho * g * h", { rho: [700, 1200], g: [9.7, 9.9], h: [0.5, 50] }, "Write the pressure under a liquid, p = ρgh, as code using `rho`, `g` and `h`.", "Multiply the three.", "p = rho * g * h, in pascals."),
      C("Re", "rho * v * D / mu", { rho: [700, 1200], v: [0.1, 5], D: [0.01, 0.5], mu: [0.0005, 0.01] }, "Write the Reynolds number Re = ρvD/μ as code.", "rho * v * D, then divide by mu.", "Re = rho * v * D / mu.")],
    m12: [C("F", "p * A", { p: [1e5, 2e7], A: [1e-4, 0.05] }, "Write the force from a cylinder as code, from pressure `p` and piston area `A`.", "Force = pressure × area.", "F = p * A, in N when p is in Pa and A in m²."),
      C("F2", "F1 * A2 / A1", { F1: [10, 1000], A1: [1, 10], A2: [10, 200] }, "Pascal's principle: write the output force `F2` as code from `F1`, `A1` and `A2`.", "The force grows by the area ratio A2 ÷ A1.", "F2 = F1 * A2 / A1.")],
    m13: [C("q", "k * A * dT / t", { k: [0.02, 400], A: [0.1, 10], dT: [1, 100], t: [0.001, 0.5] }, "Write heat flow through a wall, q = kAΔT/t, as code.", "k * A * dT, divided by the thickness t.", "q = k * A * dT / t, in watts."),
      C("q", "h * A * dT", { h: [2, 200], A: [0.1, 10], dT: [1, 100] }, "Write convection, q = hAΔT, as code.", "Multiply the three.", "q = h * A * dT, in watts.")],
    m14: [C("RPN", "S * O * D", { S: [1, 10], O: [1, 10], D: [1, 10] }, "Write the FMEA risk priority number as code, from `S`, `O` and `D`.", "Severity × occurrence × detection.", "RPN = S * O * D.")],
    m15: [C("cpk", "min(USL - mean, mean - LSL) / (3 * s)", { USL: [18, 30], LSL: [0, 10], mean: [11, 17], s: [0.5, 3] }, "Write Cpk as code using `min()`, `USL`, `LSL`, `mean` and `s`.", "The smaller gap to a limit, over 3 * s.", "cpk = min(USL - mean, mean - LSL) / (3 * s), as in the NIST example.")],
  };
  const CODE_BR = {
    rel: [C("R", "exp(-lambda * t)", { lambda: [1e-4, 5e-3], t: [10, 2000] }, "Write reliability R = e^(−λt) as code. Use `exp()`, `lambda` and `t`.", "exp(-lambda * t).", "R = exp(-lambda * t), the chance of running t hours without a failure."),
      C("A", "MTBF / (MTBF + MTTR)", { MTBF: [10, 500], MTTR: [1, 50] }, "Write inherent availability as code from `MTBF` and `MTTR`.", "Bracket the bottom: (MTBF + MTTR).", "A = MTBF / (MTBF + MTTR).")],
    lean: [C("oee", "avail * perf * qual", { avail: [0.5, 1], perf: [0.5, 1], qual: [0.5, 1] }, "Write OEE as code from `avail`, `perf` and `qual` (each a fraction).", "Multiply the three.", "oee = avail * perf * qual.")],
  };
  for (const u of CORE) if (CODE[u.id]) u.qs.push(...CODE[u.id]);
  for (const [b, qs] of Object.entries(CODE_BR)) if (BR[b]) BR[b].qs.push(...qs);

  // ---------- role track ----------
  // The five units on the lessons screen reuse the kit's facts and questions, so nothing new
  // is claimed. Field basics, then the role's tools and drawings, its everyday core physics,
  // safety and quality, and one job in order.
  const TRACK_KEY = (role) => "track:mech:" + slug(role);
  function trackUnits(role) {
    const ru = roleUnit(role);
    if (!ru) return null;
    const core = Object.fromEntries(CORE.map((u) => [u.id, u]));
    const br = ru.branches.map((b) => BR[b]).filter(Boolean);
    const key = TRACK_KEY(role);
    const build = (u, parts, extra = []) => {
      const out = [];
      let n = 0;
      const id = () => `${key}:${u}:${n++}`;
      for (const p of parts) {
        for (let i = 0; i < p.facts.length; i += 2) {
          const two = p.facts.slice(i, i + 2);
          out.push({ id: id(), kind: "learn", prompt: p.title, points: two.map(([t, s]) => ({ t, s })), explain: "" });
        }
        if (p.gap) out.push({ id: id(), kind: "learn", gap: true, prompt: `Not taught yet: ${p.title.toLowerCase()}`, explain: p.gap });
        const qs = [];
        for (const q of p.qs) { const e = convert(q, id); if (e) qs.push(e); }
        out.push(...shuffle(qs));
      }
      for (const q of extra) { const e = convert(q, id, q.step); if (e) out.push(e); }
      return out;
    };
    const roleFacts = { title: role, facts: ru.facts, qs: ru.qs.slice(0, 2), gap: ru.gap };
    // Everyday tasks: the core units the role's branches lean on, minus the ones other units use.
    const used = new Set(["m1", "m2", "m8", "m14", "m15"]);
    const daily = [...new Set(br.flatMap((b) => b.core || []))].filter((c) => !used.has(c)).slice(0, 2).map((c) => core[c]);
    if (!daily.length) daily.push(core.m4);
    const firstQ = (u) => { const c = core[u].qs; return c[hash(role + u) % c.length]; };
    const steps = [["m8", "Read the drawing"], ["m4", "Check the loads"], ["m7", "Pick the parts"], ["m9", "Plan how it's made"], ["m15", "Run it safely"]]
      .map(([u, s]) => ({ ...firstQ(u), step: s }));
    const job = { title: "One job, start to finish", facts: [
      ["This unit takes one machine part through the work in order: read the drawing, check the loads, pick the parts, plan how it's made and run it safely. Each step asks a question from the earlier units.", SRC.rep],
      [`It ends with the work a ${role} does day to day: ${ru.facts[1][0].replace(/^Day to day: /, "").replace(/\.$/, "")}.`, SRC.rep],
    ], qs: [] };
    return { key, units: [
      build(0, [roleFacts, core.m1, core.m2]),
      build(1, [br[0], core.m8].filter(Boolean)),
      build(2, [...daily, ...br.slice(1, 2)]),
      build(3, [core.m15, core.m14]),
      build(4, [job, ...br.slice(2)], [...steps, { ...ru.qs[2], step: `What a ${role} adds` }]),
    ] };
  }
  function convert(q, id, step) {
    if (!q) return null;
    q = fresh(q);
    const prompt = step ? `${step}. ${q.q}` : q.q;
    if (q.k === "mc" && Math.random() < 0.35) {
      const shown = Math.random() < 0.5 ? q.a[0] : pick(q.a.slice(1));
      const right = shown === q.a[0];
      return { id: id(), kind: "choice", fixed: true, prompt, claim: shown, options: ["Right", "Wrong"], answer: right ? 0 : 1,
        explain: right ? q.why : `The answer is "${q.a[0]}". ${q.why}` };
    }
    if (q.k === "mc") {
      const options = shuffle(q.a);
      return { id: id(), kind: "choice", prompt, options, answer: options.indexOf(q.a[0]), explain: q.why };
    }
    if (q.k === "code") {
      return { id: id(), kind: "write", prompt, formula: { vars: q.vars, expr: q.expr }, answers: [`${q.lhs} = ${q.expr}`],
        label: "One way to write it", hint: q.hint, explain: q.why, mono: true, before: [], after: [] };
    }
    if (q.k === "order") return { id: id(), kind: "parsons", order: true, prompt, lines: q.lines, explain: q.why };
    if (q.k === "num") {
      return { id: id(), kind: "type", prompt, num: q.ans, tol: q.tol, unit: q.unit, answers: [`${q.ans}${q.unit ? " " + q.unit : ""}`],
        label: "Answer", term: q.unit ? `answer (${q.unit})` : "answer", explain: q.why };
    }
    return null;
  }

  // ---------- before you start ----------
  // For learners who picked "I'm new to it": six short units that explain the basics from
  // scratch, plus the intro video. Each unit gives the idea, then a worked example to follow
  // step by step, then questions that make you use it, including the usual beginner traps
  // (mm left in a formula, a push at an angle, mass mixed up with weight). Facts come from
  // sources the core units already use, plus O*NET's task list for 17-2141.00 (read 2026-11-28).
  const OSHA_LOTO = `${SRC.osha} 29 CFR 1910.147`;
  const ONET_T = `${SRC.onet} 17-2141.00, Tasks`;
  const BEGIN = [
    { title: "What mechanical engineers do", sub: "The job, in O*NET's words", facts: [
      ["O*NET is a free US government database that describes what people do in each job. These lessons quote it, so you see the job as it is written down, not as someone imagines it.", `${SRC.onet} (US Department of Labor)`],
      ["Mechanical engineers plan and design tools, engines, machines and other mechanical equipment. They also oversee how it is installed, run, looked after and repaired.", `${SRC.onet} 17-2141.00`],
      ["Much of the work happens before anything is built: reading drawings, writing down what a product must be able to do, and testing models of different designs.", ONET_T],
      ["When a machine keeps failing, they investigate the failure, find the faulty part of the design and recommend a change that removes it. They also design the procedures for testing products.", ONET_T],
      ["Every role in this course builds on the same ideas: units, forces, turning effects, stress and safety. These six lessons teach them from scratch. The role track comes after.", SRC.rep],
    ], qs: [
      { k: "mc", q: "A conveyor gearbox fails every few weeks. What does O*NET say a mechanical engineer does about it?", a: ["Investigates the failure and recommends a design change", "Fits the same part again and moves on", "Waits for a few more failures first", "Asks the supplier for a discount"], why: "O*NET lists investigating equipment failures and recommending design changes that remove the fault." },
      { k: "mc", q: "Before a new pump is designed, someone writes down how much it must move and how long it must last. What is that list called in O*NET's tasks?", a: ["Performance requirements", "A service schedule", "A cost bid", "A blueprint"], why: "O*NET: \"Write performance requirements for product development or engineering projects.\"" },
      { k: "mc", q: "Which of these is on O*NET's task list for mechanical engineers?", a: ["Designing procedures for testing products", "Designing circuit boards for phones", "Surveying land for new roads", "Writing payroll software"], why: "O*NET lists designing test equipment and developing procedures for testing products." },
      { k: "mc", q: "Where does much of a mechanical engineer's work on a new product happen?", a: ["Before it is built: drawings, requirements and testing models", "Only after it has been sold", "Mostly running machines on the factory floor", "In the accounts office"], why: "O*NET's tasks start with reading drawings, writing requirements and testing models of designs." },
    ] },
    { title: "Numbers, units and formulas", sub: "Powers of ten, prefixes and how to read a formula", facts: [
      ["A measurement is a number with a unit: 3 m, 20 kg. Without the unit, 3 means nothing. Engineers use SI, the metric system: length in metres (m), mass in kilograms (kg) and force in newtons (N).", `${SRC.os1} 12.3`],
      ["Powers of ten are a short way to write big and small numbers. 10³ means 10 × 10 × 10 = 1000, and 10⁶ is a million. A minus sign means divide instead: 10⁻³ = 1 / 1000 = 0.001.", `Worked from the ${SRC.nist} SI prefixes`],
      ["A prefix in front of a unit multiplies it. Kilo (k) is 1000, so 1 kN = 1000 N. Milli (m) is one thousandth, so 1 mm = 0.001 m and 1000 mm make 1 m. Mega (M) is a million. You'll also see giga (G) 10⁹, centi (c) 10⁻² and micro (μ) 10⁻⁶. Case matters: m is milli, M is mega.", `${SRC.nist} SI prefixes`],
      ["Worked example: a drawing says 1250 mm. There are 1000 mm in a metre, so divide by 1000: 1250 / 1000 = 1.25 m. The other way, 3 kN = 3 × 1000 = 3000 N.", `Worked from the ${SRC.nist} prefixes`],
      ["A formula is a rule written with letters. Each letter stands for an amount, and two letters written side by side are multiplied: mg means m × g. F = m × a reads \"force equals mass times acceleration\". To use it, put a number in place of each letter, then work it out.", ""],
      ["Before you put numbers into a formula, change them to base units: lengths to metres, forces to newtons, masses to kilograms. Drawings are in millimetres, so this is the step people forget.", `Worked from the ${SRC.nist} prefixes`],
    ], qs: [
      { k: "mc", q: "What does 10⁻³ mean?", a: ["One thousandth, 0.001", "Minus a thousand", "10 × 3 = 30", "A million"], why: "The minus sign means divide: 10⁻³ = 1 / 1000 = 0.001." },
      { k: "num", g: "tomm", q: "How many millimetres is 0.25 m?", ans: 250, tol: 0.01, unit: "mm", why: "There are 1000 mm in 1 m, so 0.25 × 1000 = 250 mm." },
      { k: "num", g: "tometre", q: "A drawing says 1250 mm. How many metres is that?", ans: 1.25, tol: 0.001, unit: "m", why: "Divide by 1000: 1250 / 1000 = 1.25 m." },
      { k: "num", g: "tonewton", q: "How many newtons is 3 kN?", ans: 3000, tol: 0.01, unit: "N", why: "Kilo is 1000, so 3 kN = 3 × 1000 = 3000 N." },
      { k: "mc", q: "In the formula w = mg, what do you do with m and g?", a: ["Multiply them", "Add them", "Write them next to each other as one number", "Take g away from m"], why: "Two letters side by side are multiplied: mg means m × g." },
      { k: "mc", q: "Which is bigger: 5 mN or 5 MN?", a: ["5 MN, a billion times bigger", "5 mN", "They are the same", "5 MN, a thousand times bigger"], why: "mN is a thousandth of a newton and MN is a million newtons. A million divided by a thousandth is a billion (10⁹)." },
    ] },
    { title: "Force, mass and weight", sub: "Newtons, F = ma and w = mg", facts: [
      ["A force is a push or a pull, measured in newtons (N). Acceleration is how fast speed changes. 2 m/s² (metres per second, per second) means the speed goes up by 2 m/s every second.", `${SRC.os1} 3.3, 5.1`],
      ["When the forces on something don't cancel out, what is left over is the net force. It makes the object speed up, slow down or change direction: F = m × a. The heavier the object, the more force it takes to give it the same acceleration.", `${SRC.os1} 5.3`],
      ["One newton is the force that speeds 1 kg up by 1 m/s every second: 1 N = 1 kg × 1 m/s².", `${SRC.os1} 5.4`],
      ["Mass (kg) is how much stuff there is. Weight (N) is the force of gravity pulling on it: w = m × g, where g is about 9.8 m/s² on Earth. The standard value is 9.80665; examples round it to 9.80.", `${SRC.os1} 5.4; ${SRC.nist}`],
      ["Worked example: a 12 kg motor weighs 12 × 9.80 = 117.6 N. Backwards, a crate that weighs 294 N has a mass of 294 / 9.80 = 30 kg.", "Worked from w = mg"],
      ["On the Moon, g is about 1.62 m/s², so 1.0 kg weighs about 1.6 N there. Its mass is still 1.0 kg.", `${SRC.os1} 5.4`],
    ], qs: [
      { k: "num", g: "weight", q: "What does a 5.0 kg toolbox weigh, in newtons? (g = 9.80 m/s²)", ans: 49, tol: 0.05, unit: "N", why: "w = m × g = 5.0 × 9.80 = 49 N." },
      { k: "num", g: "mass", q: "A crate weighs 294 N. What is its mass, in kg? (g = 9.80 m/s²)", ans: 30, tol: 0.05, unit: "kg", why: "m = w / g = 294 / 9.80 = 30 kg." },
      { k: "num", g: "fma", q: "A net force accelerates a 20 kg cart at 2 m/s². What is the force, in N?", ans: 40, tol: 0.01, unit: "N", why: "F = m × a = 20 × 2 = 40 N." },
      { k: "mc", q: "You take a 1.0 kg part to the Moon. What changes?", a: ["Its weight, not its mass", "Its mass, not its weight", "Both its mass and its weight", "Neither"], why: "Mass stays 1.0 kg. Weight drops because g on the Moon is smaller." },
      { k: "mc", q: "A hoist's plate says 500 kg. Is that a mass or a force?", a: ["A mass; its weight is about 4900 N", "A force of 500 N", "A force of 500 kN", "Neither, it's a pressure"], why: "kg is mass. Its weight is 500 × 9.80 = 4900 N." },
    ] },
    { title: "Turning and balance", sub: "Moments, and why long wrenches help", facts: [
      ["A moment, also called torque, is a turning effect. The pivot is the point it turns around, like the bolt a wrench turns. Moment = force × distance from the pivot, with the force pushing at right angles (straight across) to the handle. The unit is the newton-metre, N·m.", `${SRC.os1} 10.7`],
      ["100 N on a 0.25 m wrench gives 100 × 0.25 = 25 N·m. A longer handle needs less force: 50 N × 0.50 m is also 25 N·m.", `${SRC.os1} 10.7 (example worked from it)`],
      ["Worked example: 80 N on a wrench, 250 mm from the bolt. Step 1: 250 mm = 0.25 m. Step 2: 80 × 0.25 = 20 N·m. Skip step 1 and you get 20,000, a thousand times too big.", "Worked from moment = force × distance"],
      ["Push at an angle and only part of the push turns the bolt. The sin button on a calculator gives that part: at 30° to the handle, sin 30° = 0.5, so half the push counts. Straight across, at 90°, sin 90° = 1 and all of it counts. Sine comes properly in trigonometry; here you only read it off a calculator.", `${SRC.os1} 10.7 (example worked from it)`],
      ["A part that isn't moving is in equilibrium, or balanced: all the forces add up to zero (ΣF = 0) and all the turning effects add up to zero (ΣM = 0). Σ is the Greek capital letter sigma. It means \"add them all up\".", `${SRC.os1} 12.2`],
      ["Worked example: a 300 N child sits 2 m from a seesaw's pivot: 300 × 2 = 600 N·m. A 750 N adult balances it when 750 × d = 600, so d = 600 / 750 = 0.8 m on the other side.", "Worked from ΣM = 0"],
    ], qs: [
      { k: "num", g: "wrench", q: "You push 100 N at right angles on a wrench, 0.25 m from the bolt. Torque in N·m?", ans: 25, tol: 0.01, unit: "N·m", why: "100 × 0.25 = 25 N·m. Worked from moment = force × distance." },
      { k: "num", g: "wrenchmm", q: "You push 80 N at right angles, 250 mm from the bolt. Torque in N·m?", ans: 20, tol: 0.01, unit: "N·m", why: "250 mm = 0.25 m first. 80 × 0.25 = 20 N·m." },
      { k: "num", g: "wrenchf", q: "A bolt needs 30 N·m. Your wrench is 0.3 m long. How much force at right angles, in N?", ans: 100, tol: 0.01, unit: "N", why: "Force = moment / distance = 30 / 0.3 = 100 N." },
      { k: "num", g: "angle", q: "You push 100 N on a wrench 0.25 m from the bolt, at 30° to the handle. Torque in N·m? (sin 30° = 0.5)", ans: 12.5, tol: 0.01, unit: "N·m", why: "Only the part at right angles counts: 100 × sin 30° = 50 N. 50 × 0.25 = 12.5 N·m." },
      { k: "num", g: "seesaw", q: "A 300 N child sits 2 m from a seesaw's pivot. How far from the pivot, on the other side, must a 600 N adult sit to balance it, in m?", ans: 1, tol: 0.01, unit: "m", why: "The turning effects cancel: 600 × d = 300 × 2 = 600, so d = 1 m." },
      { k: "mc", q: "You swap to a wrench twice as long. For the same torque, the push you need…", a: ["Halves", "Doubles", "Stays the same", "Quadruples"], why: "Torque = force × distance, so twice the distance needs half the force." },
      { k: "mc", q: "A bracket is bolted to a wall and doesn't move. Which must be true?", a: ["The forces and the turning effects on it both add up to zero", "Only the forces add up to zero", "Only the turning effects add up to zero", "Its weight is zero"], why: "Balanced means ΣF = 0 and ΣM = 0." },
    ] },
    { title: "Stress: force on an area", sub: "Area, MPa, strength and the factor of safety", facts: [
      ["Area is the size of a flat surface. Saw straight through a bar and the face you see is its cross-section. A bar 10 mm by 20 mm has a cross-section of 10 × 20 = 200 mm² (square millimetres).", "Worked from area = width × height"],
      ["Stress is force divided by the area that carries it: σ = F / A. σ is the Greek small letter sigma, the usual symbol for stress. With F in newtons and A in mm², stress comes out in N/mm², which is called a megapascal (MPa).", `${SRC.os1} 12.3`],
      ["Pressure is the same idea in a liquid or a gas: force on an area. 1 pascal (Pa) is 1 N on 1 m². 1 MPa is a million pascals, the same as 1 N/mm².", `${SRC.os1} 12.3`],
      ["Same force, smaller area, more stress: 20 kN = 20,000 N on 200 mm² is 20,000 / 200 = 100 MPa. On 100 mm² it is 200 MPa.", "Worked from σ = F/A"],
      ["Worked example: a round rod 10 mm across carries 5 kN = 5000 N. A circle's area is π × r × r, where π is about 3.14 and r, the radius, is half the width: 3.14 × 5 × 5 = 78.5 mm². Stress = 5000 / 78.5 = 63.7 MPa.", "Worked from σ = F/A and the area of a circle"],
      ["Strength is the stress a material can take. Below its yield strength, steel springs back when the load comes off; above it, the steel stays bent. A36 structural steel yields at 250 MPa.", `${SRC.wiki}: A36 steel`],
      ["The working stress is the stress a part really carries in use. Factor of safety = strength / working stress: how many times stronger the part is than it needs to be. A36 at 100 MPa: 250 / 100 = 2.5. Below 1, the part fails.", `${SRC.wiki}: Factor of safety`],
    ], qs: [
      { k: "num", g: "stress", q: "20 kN pulls on a bar with a 200 mm² cross-section. Stress in MPa?", ans: 100, tol: 0.1, unit: "MPa", why: "20 kN = 20,000 N. 20,000 / 200 = 100 N/mm² = 100 MPa." },
      { k: "num", g: "rodstress", q: "A round rod 10 mm across carries 5 kN. Stress in MPa?", ans: 63.7, tol: 0.3, unit: "MPa", why: "r = 5 mm, so A = π × 5 × 5 = 78.5 mm². 5000 / 78.5 = 63.7 MPa." },
      { k: "num", g: "fos", q: "A36 steel yields at 250 MPa. The working stress is 100 MPa. Factor of safety?", ans: 2.5, tol: 0.01, unit: "", why: "250 / 100 = 2.5." },
      { k: "mc", q: "Same force, but the bar's area is halved. The stress…", a: ["Doubles", "Halves", "Stays the same", "Goes up four times"], why: "σ = F / A. Half the area, twice the stress." },
      { k: "mc", q: "A part's factor of safety works out at 0.8. What does that mean?", a: ["The stress is above what it can take: it fails", "It is 80% stronger than needed", "It is safe, just a bit heavy", "It is exactly at the limit"], why: "Below 1, the working stress is higher than the strength." },
      { k: "mc", q: "What does the M in MPa stand for?", a: ["Mega, a million", "Milli, a thousandth", "Micro, a millionth", "Metre"], why: "Capital M is mega. Small m is milli." },
      { k: "mc", q: "1 MPa is the same as…", a: ["1 N/mm²", "1 N/m²", "1 kN/m²", "1 N/cm²"], why: "1 MPa = 1,000,000 N/m², and 1 m² = 1,000,000 mm², so it is 1 N/mm²." },
    ] },
    { title: "Safety from day one", sub: "Hierarchy of controls and lockout", facts: [
      ["OSHA is the US government agency that sets and enforces workplace safety rules. NIOSH is the US agency that researches how to prevent injuries at work and recommends what to do.", "OSHA; CDC/NIOSH"],
      ["NIOSH's hierarchy of controls, most effective first: elimination (remove the hazard), substitution (swap in something safer), engineering controls (change the machine, such as a guard), administrative controls (change how people work: rules, training, signs) and PPE, personal protective equipment such as gloves and goggles. The top levels work without people having to remember anything.", "CDC/NIOSH"],
      ["Lockout means cutting a machine off from its energy and fitting your own padlock, so nobody can start it while you work on it. Stored energy is energy still there after the power is off, such as a raised weight, a squeezed spring or pressure in a pipe.", OSHA_LOTO],
      ["OSHA's lockout rule is there to stop a machine starting up, or letting out stored energy, while someone works on it. Its six steps: prepare, shut down, isolate, apply lockout devices, relieve stored energy, verify.", OSHA_LOTO],
      ["Push buttons and selector switches don't cut a machine off from its energy: a stop button is not a lock, because someone else can press start. A tag is a warning only.", OSHA_LOTO],
      ["Each lock is taken off by the person who put it on, which is why everyone working on the machine fits their own. OSHA allows one exception, under a written procedure, when that person can't be reached.", OSHA_LOTO],
    ], qs: [
      { k: "order", q: "Put OSHA's six lockout steps in order.", lines: ["Prepare for shutdown", "Shut the machine down", "Isolate it from its energy", "Apply lockout devices", "Relieve stored energy", "Verify the isolation"], why: "Prepare, shut down, isolate, lock out, relieve stored energy, verify. Verifying last proves the machine really is dead before anyone reaches in." },
      { k: "order", q: "Put NIOSH's hierarchy of controls in order, most effective first.", lines: ["Elimination", "Substitution", "Engineering controls", "Administrative controls", "PPE"], why: "Remove the hazard, swap it for a smaller one, guard it, then rules and training, then PPE last." },
      { k: "mc", q: "Is a machine's stop button enough to lock it out?", a: ["No, someone else can press start", "Yes, once it is pressed", "Yes, if it is red", "Only on small machines"], why: "OSHA 1910.147 says push buttons and selector switches are not energy-isolating devices." },
      { k: "mc", q: "Two workers are fixing one machine. Who may take off a worker's lock?", a: ["Only the worker who put it on", "Either worker", "Any supervisor", "Whoever finishes first"], why: "Under 1910.147(e)(3) each lock is removed by the person who applied it. The one exception needs a written procedure and is for when that person can't be reached." },
      { k: "mc", q: "Gloves and goggles are which level of the hierarchy of controls?", a: ["PPE, the last line", "Elimination, the first", "Engineering controls", "Substitution"], why: "PPE is personal protective equipment, the least effective level, because it only works if people wear it right." },
      { k: "mc", q: "A lockout tag says DO NOT OPERATE. What is it?", a: ["A warning only", "A lock", "A way to cut the power", "A permit"], why: "Tags are warnings; they don't cut the machine off from its energy." },
    ] },
  ];
  const BEGIN_KEY = "begin:mech";
  function beginnerUnits() {
    return BEGIN.map((u, k) => {
      let n = 0;
      const id = () => `${BEGIN_KEY}:${k}:${n++}`;
      const out = [];
      for (let i = 0; i < u.facts.length; i += 2) {
        out.push({ id: id(), kind: "learn", prompt: u.title, points: u.facts.slice(i, i + 2).map(([t, s]) => ({ t, s })), explain: "" });
      }
      const qs = [];
      for (const q of u.qs) { const e = convert(q, id); if (e) qs.push(e); }
      return out.concat(shuffle(qs));
    });
  }

  // ---------- calculators ----------
  // Each works one sourced formula. Ideal values: no friction or losses unless the formula
  // has them.
  const CALC = [
    { id: "stress", name: "Stress and stretch", src: `σ = F/A, δ = FL/(AE). ${SRC.os1} 12.3`, f: [["F", "Force (kN)", 20], ["A", "Area (mm²)", 200], ["L", "Length (mm)", 1500], ["E", "E (GPa): steel 200, aluminium 70", 70]],
      run: (v) => { const s = v.F * 1000 / v.A, d = v.F * 1000 * v.L / (v.A * v.E * 1000); return [`σ = ${fx(v.F * 1000, 0)} N / ${v.A} mm² = ${fx(s, 2)} MPa`, `δ = F·L / (A·E) = ${fx(d, 3)} mm`, `Strain = δ / L = ${fx(d / v.L, 6)}`]; } },
    { id: "beam", name: "Beam, centre load", src: "δ = PL³/(48EI), M = PL/4. StrengthBook Appendix B", f: [["P", "Load at the centre (kN)", 10], ["L", "Span (m)", 4], ["E", "E (GPa)", 200], ["I", "I (cm⁴)", 800]],
      run: (v) => { const d = v.P * 1000 * (v.L * 1000) ** 3 / (48 * v.E * 1000 * v.I * 1e4); return [`δ = ${fx(d, 2)} mm`, `Biggest bending moment = P·L/4 = ${fx(v.P * v.L / 4, 2)} kN·m`, "Double the span and δ grows 8 times."]; } },
    { id: "euler", name: "Column buckling", src: `P = π²EI/(KL)². ${SRC.wiki}: Buckling`, f: [["d", "Solid rod diameter (mm)", 40], ["L", "Length (m)", 2], ["E", "E (GPa)", 200], ["K", "Ends", 1, [[1, "Pinned both ends (K = 1)"], [0.5, "Fixed both ends (K = 0.5)"], [0.699, "Fixed and pinned (K = 0.699)"], [2, "Flagpole (K = 2)"]]]],
      run: (v) => { const I = PI * v.d ** 4 / 64, P = PI * PI * v.E * 1000 * I / (v.K * v.L * 1000) ** 2; return [`I = π·d⁴/64 = ${fx(I, 0)} mm⁴`, `P = ${fx(P / 1000, 2)} kN`, `Average stress at buckling = ${fx(P / (PI * v.d * v.d / 4), 1)} MPa`]; } },
    { id: "gear", name: "Gear pair", src: "Ratio = driven / driver teeth. Firgelli; Wikipedia: Gear train", f: [["z1", "Driver teeth", 20], ["z2", "Driven teeth", 60], ["n", "Driver speed (rpm)", 1200], ["T", "Driver torque (N·m)", 30]],
      run: (v) => { const r = v.z2 / v.z1, P = v.T * v.n * 2 * PI / 60; return [`Ratio ${fx(r, 3)}:1`, `Output ${fx(v.n / r, 1)} rpm at ${fx(v.T * r, 1)} N·m (no losses)`, `Power ${fx(P / 1000, 2)} kW on both sides`]; } },
    { id: "bearing", name: "Bearing life", src: "L10 = (C/P)^p million rev. NSK; Schaeffler", f: [["C", "Dynamic rating C (kN)", 30], ["P", "Load P (kN)", 3], ["n", "Speed (rpm)", 1500], ["t", "Type", 3, [[3, "Ball (p = 3)"], [10 / 3, "Roller (p = 10/3)"]]]],
      run: (v) => { const L = (v.C / v.P) ** v.t; return [`L10 = ${fx(L, 1)} million revolutions`, `= ${fx(L * 1e6 / (60 * v.n), 0)} hours at ${v.n} rpm`, "90% of bearings reach this."]; } },
    { id: "cyl", name: "Hydraulic cylinder", src: "F = pA, speed = flow / area. LibreTexts NWTC; Flodraulic", f: [["D", "Bore (mm)", 50], ["d", "Rod (mm)", 28], ["p", "Pressure (bar)", 100], ["Q", "Flow (L/min)", 20]],
      run: (v) => { const A = PI * (v.D / 2000) ** 2, Ar = A - PI * (v.d / 2000) ** 2, p = v.p * 1e5, q = v.Q / 60000;
        if (!(Ar > 0)) return ["The rod must be smaller than the bore."];
        return [`Extend: ${fx(p * A / 1000, 2)} kN at ${fx(q / A, 3)} m/s`, `Retract: ${fx(p * Ar / 1000, 2)} kN at ${fx(q / Ar, 3)} m/s`, `Fluid power ${fx(p * q / 1000, 2)} kW`]; } },
    { id: "bolt", name: "Bolt torque", src: `T = K·F·d. ${SRC.et}`, f: [["K", "Nut factor K (dry about 0.2)", 0.2], ["F", "Preload (kN)", 20], ["d", "Bolt diameter (mm)", 10]],
      run: (v) => [`T = ${v.K} × ${fx(v.F * 1000, 0)} N × ${v.d / 1000} m = ${fx(v.K * v.F * v.d, 2)} N·m`, "Torque only sets preload to within about ±25%."] },
    { id: "heat", name: "Heat through a wall", src: `Q = kAΔT / thickness. ${SRC.os2} 1.6`, f: [["k", "k (W/mK): glass 0.84", 0.84], ["A", "Area (m²)", 1], ["t", "Thickness (mm)", 4], ["dT", "Temperature difference (K)", 20]],
      run: (v) => [`Q = ${fx(v.k * v.A * v.dT / (v.t / 1000), 1)} W`] },
    { id: "oee", name: "OEE and availability", src: "OEE = A × P × Q (Wikipedia: OEE). Availability = MTBF / (MTBF + MTTR) (NASA KSC)", f: [["a", "Availability (%)", 81.25], ["p", "Performance (%)", 93.1], ["q", "Quality (%)", 91.3], ["b", "MTBF (h)", 50], ["r", "MTTR (h)", 10]],
      run: (v) => [`OEE = ${fx(v.a * v.p * v.q / 10000, 1)}%`, `Inherent availability = ${fx(v.b / (v.b + v.r), 3)}`] },
  ];

  // ---------- mount ----------
  // ---------- field tools: parts with live readouts ----------
  // A part is a main object with a `part` record (its numbers) plus helper objects tied to it
  // by `partOf`. The readouts use the same sourced formulas as the lessons and calculators.
  // Drawn in the front view: a beam at 1 square = 0.5 m, gears, shafts and bolts at 1 square = 40 mm.
  const PART_DEF = {
    beam: { name: "Beam", f: [["L", "Span L (m)"], ["P", "Load P (kN)"], ["a", "Load from the left support a (m)"], ["b", "Section width b (mm)"], ["h", "Section height h (mm)"], ["E", "E (GPa): steel 200"]],
      src: `Reactions from ΣF = 0 and ΣM = 0 (${SRC.os1} 12.2). σ = Mc/I = 6M/(bh²). Centre deflection PL³/(48EI): StrengthBook Appendix B. A36 yield 250 MPa (${SRC.wiki}: A36 steel)`,
      def: { L: 4, P: 10, a: 2, b: 50, h: 100, E: 200 } },
    gears: { name: "Gear pair", f: [["z1", "Driver teeth"], ["z2", "Driven teeth"], ["m", "Module m (mm)"], ["n", "Driver speed (rpm)"], ["T", "Driver torque (N·m)"]],
      src: "Ratio = driven / driver teeth (Firgelli; Wikipedia: Gear train). Pitch diameter d = m × z (Firgelli). No losses.",
      def: { z1: 20, z2: 60, m: 2, n: 1200, T: 30 } },
    shaft: { name: "Shaft", f: [["D", "Diameter D (mm)"], ["T", "Torque T (N·m)"], ["Lm", "Length (mm)"]],
      src: `τ = 16T / (πD³) for a solid round shaft (${SRC.wiki}: Torsion (mechanics))`, def: { D: 50, T: 1000, Lm: 300 } },
    bolt: { name: "Bolt", f: [["d", "Diameter d (mm)"], ["F", "Preload F (kN)"], ["K", "Nut factor K (dry about 0.2)"]],
      src: `T = K·F·d (${SRC.et}). Class 8.8: 800 MPa tensile, 640 MPa yield (TR Fastenings)`, def: { d: 10, F: 20, K: 0.2 } },
  };
  const BEAM_S = 0.5, GEAR_S = 40; // metres per square, millimetres per square
  // The objects that draw a part, at a given origin. Returns plain records for makeEntity.
  function partObjects(type, tag, v) {
    const of = { partOf: tag }, ox = v.ox || 0, oy = v.oy || 0;
    if (type === "beam") {
      const w = v.L / BEAM_S, ax = ox - w / 2 + v.a / BEAM_S;
      return [
        { name: tag, shape: "box", color: "#8f8068", x: ox, y: oy, sx: w, sy: Math.max(0.2, v.h / 250), sz: 1, part: { type, ...v } },
        { name: `${tag} support A`, shape: "box", color: "#2f86cf", x: ox - w / 2, y: oy - 0.55, sx: 0.5, sy: 0.5, sz: 1, rz: 45, ...of },
        { name: `${tag} support B`, shape: "box", color: "#2f86cf", x: ox + w / 2, y: oy - 0.55, sx: 0.5, sy: 0.5, sz: 1, rz: 45, ...of },
        { name: `${tag} load`, shape: "box", color: "#db4453", x: ax, y: oy + 1.1, sx: 0.25, sy: 1.4, sz: 0.25, ...of },
      ];
    }
    if (type === "gears") {
      const d1 = v.m * v.z1 / GEAR_S, d2 = v.m * v.z2 / GEAR_S, c = (d1 + d2) / 2;
      const spin = `const g = world.find("${tag}").part;\n`;
      const mark = (gear) => `const g = world.find("${gear}"), t = g.rz * Math.PI / 180, r = g.sx * 0.38;\nself.x = g.x + r * Math.cos(t); self.y = g.y + r * Math.sin(t); self.rz = g.rz;`;
      return [
        { name: tag, shape: "sphere", color: "#ffc21a", x: ox - c / 2, y: oy, sx: d1, sy: d1, sz: 0.4, part: { type, ...v },
          script: "// Shown at 1/100 of the real speed.\nself.rz -= self.part.n * 6 * dt / 100;" },
        { name: `${tag} driven`, shape: "sphere", color: "#c8410c", x: ox + c / 2, y: oy, sx: d2, sy: d2, sz: 0.4, ...of,
          script: spin + "// Driven gear: turns the other way, slower by z1/z2.\nself.rz += g.n * g.z1 / g.z2 * 6 * dt / 100;" },
        { name: `${tag} mark A`, shape: "box", color: "#2e2a24", x: ox - c / 2 + d1 * 0.38, y: oy, sx: 0.3, sy: 0.3, sz: 0.5, ...of, script: mark(tag) },
        { name: `${tag} mark B`, shape: "box", color: "#2e2a24", x: ox + c / 2 + d2 * 0.38, y: oy, sx: 0.3, sy: 0.3, sz: 0.5, ...of, script: mark(`${tag} driven`) },
      ];
    }
    if (type === "shaft") return [{ name: tag, shape: "box", color: "#8f8068", x: ox, y: oy, sx: v.Lm / GEAR_S, sy: v.D / GEAR_S, sz: v.D / GEAR_S, part: { type, ...v } }];
    if (type === "bolt") return [
      { name: tag, shape: "box", color: "#8f8068", x: ox, y: oy, sx: v.d / GEAR_S * 2, sy: v.d * 4 / GEAR_S, sz: v.d / GEAR_S * 2, part: { type, ...v } },
      { name: `${tag} head`, shape: "box", color: "#645b4e", x: ox, y: oy + v.d * 2 / GEAR_S + 0.3, sx: v.d * 3.4 / GEAR_S, sy: 0.6, sz: v.d * 3.4 / GEAR_S, ...of },
    ];
    return [];
  }
  // Readouts for one part. `a` (beam) comes from where the load object sits, so dragging it updates them.
  function partReadout(type, v) {
    if (type === "beam") {
      const L = v.L, a = Math.min(Math.max(v.a, 0), L), P = v.P * 1000, R1 = P * (L - a) / L, R2 = P * a / L, M = R1 * a;
      const I = v.b * v.h ** 3 / 12, s = 6 * M * 1000 / (v.b * v.h * v.h), centre = Math.abs(a - L / 2) < 1e-6;
      const out = [`Load at a = ${fx(a, 2)} m of ${fx(L, 2)} m`, `Reactions (the upward push from each support): left ${fx(R1 / 1000, 2)} kN, right ${fx(R2 / 1000, 2)} kN`,
        `Biggest bending moment (the turning effect that bends it) = R₁ × a = ${fx(M / 1000, 2)} kN·m`, `Bending stress (force per area inside the beam) = 6M / (b·h²) = ${fx(s, 1)} MPa`,
        `Factor of safety (how many times stronger than needed) against A36 yield, 250 MPa: ${fx(250 / s, 2)}`];
      out.push(centre ? `Centre deflection (how far the middle sags) = PL³ / (48EI) = ${fx(P * (L * 1000) ** 3 / (48 * v.E * 1000 * I), 2)} mm` : "Deflection: the sourced formula is for a centre load only. Put the load at L/2 to see it.");
      if (s > 250) out.push("Over yield: this beam bends for good.");
      return out;
    }
    if (type === "gears") {
      const r = v.z2 / v.z1, d1 = v.m * v.z1, d2 = v.m * v.z2;
      return [`Ratio ${fx(r, 3)}:1: the driven gear turns ${fx(r, 3)} times slower`, `Pitch diameters (where the teeth meet) ${fx(d1, 1)} mm and ${fx(d2, 1)} mm, centres ${fx((d1 + d2) / 2, 1)} mm apart`,
        `Output ${fx(v.n / r, 1)} rpm at ${fx(v.T * r, 1)} N·m, turning the other way`, `Power ${fx(v.T * v.n * 2 * PI / 60000, 2)} kW on both sides: slower, but with more turning force`, "Press Play to watch them turn at 1/100 speed."];
    }
    if (type === "shaft") {
      const t = 16 * v.T * 1000 / (PI * v.D ** 3);
      return [`Shear stress τ (tau, the twisting stress inside the shaft) = 16T / (πD³) = ${fx(t, 1)} MPa`, `Double the diameter and τ drops 8 times.`];
    }
    if (type === "bolt") {
      const T = v.K * v.F * v.d, A = PI * v.d * v.d / 4, s = v.F * 1000 / A;
      return [`Tightening torque T = ${fx(T, 1)} N·m`, `Stress on the plain shank = ${fx(s, 0)} MPa (the thread is thinner, so higher there)`,
        s > 640 ? "Above class 8.8 yield (640 MPa) even on the shank." : `Shank stress is ${fx(s / 640 * 100, 0)}% of class 8.8 yield.`, "Torque only sets preload to within about ±25%."];
    }
    return [];
  }
  // The starting scene: a loaded beam and a gear pair.
  const startScene = () => [...partObjects("beam", "beam1", { ...PART_DEF.beam.def, ox: 0, oy: 2.5 }), ...partObjects("gears", "gears1", { ...PART_DEF.gears.def, ox: 0, oy: -3 })];

  function mount(eng, host, opt) {
    const P = (eng.project.mech ||= {});
    P.done ||= {};
    P.calc ||= "stress";
    const side = host.querySelector(".eng-side");
    const guide = side?.querySelector(".eng-guide");
    const save = () => eng.dirty(true, "mech");
    const wrap = document.createElement("div");
    wrap.innerHTML = `
      <section class="gd-card cnc-card"><div class="gd-card__body cnc-lessons"></div></section>
      <section class="gd-card cnc-card"><div class="gd-card__body"><h2 class="gd-card__title t-heading">Parts</h2><div class="mech-parts"></div></div></section>
      <section class="gd-card cnc-card"><div class="gd-card__body">
        <h2 class="gd-card__title t-heading">Calculators</h2>
        <label class="eng-field">Formula<select data-mc="pick">${CALC.map((c) => `<option value="${c.id}" ${c.id === P.calc ? "selected" : ""}>${esc(c.name)}</option>`).join("")}</select></label>
        <div class="cnc-row mech-fields"></div>
        <p class="cnc-calc mono t-small mech-out" aria-live="polite"></p>
        <p class="t-small mech-src"></p>
      </div></section>`;
    const panes = [...wrap.children].map((card) => { const d = document.createElement("div"); d.appendChild(card); return d; });
    if (eng.addTab) {
      eng.holdTab = true;
      [["mechlessons", "Lessons"], ["mechparts", "Parts"], ["mechcalc", "Calculators"]].forEach(([id, label], i) => eng.addTab(id, label, panes[i], i === 0));
    } else { wrap.className = "cnc-kit"; panes.forEach((d) => wrap.appendChild(d)); guide?.after(wrap); }
    const $ = (s) => { for (const d of panes) { const e = d.querySelector(s); if (e) return e; } return null; };
    const on = (ev, fn) => panes.forEach((d) => d.addEventListener(ev, fn));

    function renderCalc() {
      const c = CALC.find((x) => x.id === P.calc) || CALC[0];
      $(".mech-fields").innerHTML = c.f.map(([k, label, d, opts]) => opts
        ? `<label class="eng-field">${esc(label)}<select data-mf="${k}">${opts.map(([v, t]) => `<option value="${v}" ${v === d ? "selected" : ""}>${esc(t)}</option>`).join("")}</select></label>`
        : `<label class="eng-field">${esc(label)}<input type="number" step="any" value="${d}" data-mf="${k}"></label>`).join("");
      $(".mech-src").textContent = "Source: " + c.src;
      calc();
    }
    function calc() {
      const c = CALC.find((x) => x.id === P.calc) || CALC[0];
      const v = {};
      for (const [k, label] of c.f) {
        const n = parseFloat($(`[data-mf="${k}"]`).value);
        if (!isFinite(n) || n <= 0) { $(".mech-out").textContent = `Enter a number above zero for "${label}".`; return; }
        v[k] = n;
      }
      $(".mech-out").innerHTML = c.run(v).map(esc).join("<br>");
    }
    on("change", (ev) => {
      if (ev.target.dataset.mc === "pick") { P.calc = ev.target.value; renderCalc(); save(); sfx("select"); }
      else if (ev.target.dataset.mf) calc();
    });
    on("input", (ev) => { if (ev.target.dataset.mf) { calc(); eng.guideFlag?.("mechCalc"); } });

    // ---------- field tools ----------
    // Parts go in from the toolbar; the Parts tab edits the selected one and shows its readouts.
    const ents = () => eng.project.entities;
    const mainOf = (e) => e && (e.part ? e : ents().find((x) => x.part && x.name === e.partOf));
    const tagFor = (type) => { let i = 1; while (ents().some((e) => e.name === `${type}${i}`)) i++; return `${type}${i}`; };
    function addPart(type) {
      eng.stop?.();
      const n = ents().filter((e) => e.part).length, tag = tagFor(type);
      const v = { ...PART_DEF[type].def, ox: ((n % 3) - 1) * 7, oy: n % 2 ? -3 : 3 };
      let first = null;
      for (const o of partObjects(type, tag, v)) { const e = eng.add(o); first ||= e; }
      eng.select(first.id); renderParts(); sfx("select");
    }
    // Rebuild a part's objects from its numbers, keeping its name and place.
    function rebuild(main) {
      const tag = main.name, { type, ...v } = main.part, sel = eng.sel;
      eng.project.entities = ents().filter((e) => e !== main && e.partOf !== tag);
      const fresh = partObjects(type, tag, v).map(eng.makeEntity);
      fresh[0].id = main.id;
      eng.project.entities.push(...fresh);
      eng.select(sel); eng.dirty(true, "part");
    }
    // A beam's load position comes from where its load object sits.
    function syncLoads() {
      for (const m of ents()) {
        if (m.part?.type !== "beam") continue;
        const load = ents().find((e) => e.name === `${m.name} load`);
        if (!load) continue;
        const a = Math.min(Math.max((load.x - (m.x - m.sx / 2)) * BEAM_S, 0), m.part.L);
        m.part.a = Math.round(a * 100) / 100;
      }
    }
    function renderParts() {
      const box = $(".mech-parts"); if (!box) return;
      syncLoads();
      const m = mainOf(eng.get(eng.sel));
      const list = ents().filter((e) => e.part);
      if (!m) {
        box.innerHTML = `<p class="t-small">${list.length ? "Select a part in the scene or the list below to see its numbers." : "No parts yet. Add one from the toolbar above the view, or load the starting scene from the Objects tab."}</p>
          ${list.length ? `<ul class="mech-plist">${list.map((e) => `<li><button type="button" class="link-btn" data-mp-sel="${e.id}">${esc(e.name)} · ${esc(PART_DEF[e.part.type]?.name || e.part.type)}</button></li>`).join("")}</ul>` : ""}`;
        return;
      }
      const d = PART_DEF[m.part.type];
      if (m.part.type === "beam") { eng.guideFlag?.("mechPicked"); if (Math.abs(m.part.a - PART_DEF.beam.def.a) > 0.05) eng.guideFlag?.("mechLoad");
        const bL = m.part.L, ba = Math.min(Math.max(m.part.a, 0), bL), bM = m.part.P * 1000 * (bL - ba) / bL * ba; if (6 * bM * 1000 / (m.part.b * m.part.h * m.part.h) > 250) eng.guideFlag?.("mechFail"); }
      const typing = box.contains(document.activeElement) && document.activeElement.dataset.pf;
      if (!typing || box.dataset.for !== String(m.id)) {
        box.dataset.for = m.id;
        box.innerHTML = `<p class="t-heading">${esc(m.name)} · ${esc(d.name)}</p>
          <div class="cnc-row mech-fields">${d.f.map(([k, label]) => `<label class="eng-field">${esc(label)}<input type="number" step="any" value="${m.part[k]}" data-pf="${k}"></label>`).join("")}</div>
          <div class="mech-readout mono" aria-live="polite"></div>
          <p class="t-small">Source: ${esc(d.src)}</p>
          ${m.part.type === "beam" ? `<p class="t-small">Drag the red load along the beam and watch the numbers change. 1 square = ${BEAM_S} m.</p>` : `<p class="t-small">1 square = ${GEAR_S} mm.</p>`}`;
      } else for (const i of box.querySelectorAll("[data-pf]")) if (i !== document.activeElement) i.value = m.part[i.dataset.pf];
      box.querySelector(".mech-readout").innerHTML = partReadout(m.part.type, m.part).map((t) => `<p>${esc(t)}</p>`).join("");
    }
    on("input", (ev) => {
      const k = ev.target.dataset.pf; if (!k) return;
      const m = mainOf(eng.get(eng.sel)), n = parseFloat(ev.target.value);
      if (!m || !isFinite(n) || n <= 0) return;
      if (m.part.type === "gears" && (k === "z1" || k === "z2") && n < 6) return;
      // Keep the part where it was dragged to.
      const at = partObjects(m.part.type, m.name, m.part)[0];
      m.part.ox = (m.part.ox || 0) + m.x - at.x; m.part.oy = (m.part.oy || 0) + m.y - at.y;
      m.part[k] = n;
      if (m.part.type === "beam") m.part.a = Math.min(m.part.a, m.part.L);
      clearTimeout(rebuild._t); rebuild._t = setTimeout(() => { rebuild(m); renderParts(); }, 250);
      renderParts();
    });
    on("click", (ev) => { const b = ev.target.closest("[data-mp-sel]"); if (b) { eng.select(+b.dataset.mpSel); sfx("select"); } });
    const bar = eng.toolbar?.(`<span class="eng-kitlabel">Add</span>${Object.entries(PART_DEF).map(([t, d]) => `<button type="button" class="eng-kbtn" data-mp-add="${t}">${esc(d.name)}</button>`).join("")}`);
    bar?.addEventListener("click", (ev) => { const b = ev.target.closest("[data-mp-add]"); if (b) addPart(b.dataset.mpAdd); });
    for (const ev of ["select", "moved", "change", "stop"]) eng.on(ev, () => renderParts());
    // A new scene starts with a loaded beam and a gear pair.
    if (!P.started) {
      P.started = 1;
      if (!ents().length && eng.makeEntity) { eng.project.entities = startScene().map(eng.makeEntity); eng.select(null); eng.dirty(true, "start"); }
    }
    renderParts();

    // ---------- lessons card ----------
    function renderLessons() {
      const units = unitsFor(opt.role), done = units.filter((u) => P.done[u.id] != null).length;
      $(".cnc-lessons").innerHTML = `
        <h2 class="gd-card__title t-heading">Lessons for ${esc(opt.role)}</h2>
        <div class="gd-progress" role="progressbar" aria-valuemin="0" aria-valuemax="${units.length}" aria-valuenow="${done}" aria-label="Units done"><div class="gd-progress__fill" style="width:${(done / units.length) * 100}%"></div></div>
        <p class="t-small">${done} of ${units.length} units done. Your role's unit first, then the core every mechanical role shares, then your branches. Numbers in worked questions change each time.</p>
        <ul class="cnc-units">${units.map((u) => `<li><button type="button" class="cnc-unit" data-unit="${u.id}">
          <span class="cnc-unit__t">${esc(u.title)}</span>
          <span class="t-small">${P.done[u.id] != null ? `Best ${Math.round(P.done[u.id] * 100)}%` : "Not started"}${u.gap ? ` <span class="gd-chip cnc-gap">Research gap</span>` : ""}</span></button></li>`).join("")}</ul>`;
    }
    host.querySelector('[data-eng="role"]')?.addEventListener("change", () => setTimeout(renderLessons, 0));
    on("click", (ev) => { const b = ev.target.closest("[data-unit]"); if (b) { openLesson(b.dataset.unit); sfx("tap"); } });

    // ---------- lesson drawer ----------
    let drawer = null;
    function openLesson(id) {
      const base = unitsFor(opt.role).find((u) => u.id === id);
      if (!base) return;
      const unit = { ...base, qs: base.qs.map(fresh) };
      drawer?.remove();
      const d = (drawer = document.createElement("div"));
      d.className = "cnc-modal gd-card"; d.setAttribute("role", "dialog"); d.setAttribute("aria-label", unit.title); d.tabIndex = -1;
      document.body.appendChild(d);
      const S = { phase: "facts", queue: unit.qs.map((_, i) => i), miss: new Set(), seen: new Set(), total: unit.qs.length };
      const close = () => { d.remove(); drawer = null; document.removeEventListener("keydown", onKey); renderLessons(); };
      const onKey = (e) => { if (e.key === "Escape") close(); };
      document.addEventListener("keydown", onKey);
      sfx("whoosh");
      const head = () => `<div class="cnc-modal__head"><p class="t-heading">${esc(unit.title)}</p><button type="button" class="gd-btn gd-btn--sm gd-btn--secondary" data-l="close"><span class="gd-btn__label">Close</span></button></div>
        <div class="gd-progress"><div class="gd-progress__fill" style="width:${S.phase === "facts" ? 0 : ((S.total - S.queue.length) / S.total) * 100}%"></div></div>`;
      function render() {
        if (S.phase === "facts") {
          d.innerHTML = head() + `${unit.gap ? `<p class="cnc-gapnote t-small"><span class="gd-chip cnc-gap">Research gap</span> ${esc(unit.gap)}</p>` : ""}
            <ul class="cnc-facts">${unit.facts.map(([t, s]) => `<li><p>${esc(t)}</p><p class="t-small">Source: ${esc(s)}</p></li>`).join("")}</ul>
            <button type="button" class="gd-btn gd-btn--block" data-l="start"><span class="gd-btn__label">Start questions</span></button>`;
        } else if (S.phase === "done") {
          const score = (S.total - S.miss.size) / S.total;
          P.done[unit.id] = Math.max(P.done[unit.id] ?? 0, score); save();
          d.innerHTML = head() + `<p class="t-heading">${Math.round(score * 100)}% right first time</p><p class="t-small">${S.miss.size ? `${S.miss.size} question${S.miss.size > 1 ? "s" : ""} took another try.` : "Every question right the first time."} Saved.</p>
            <div class="cnc-row"><button type="button" class="gd-btn" data-l="close"><span class="gd-btn__label">Done</span></button><button type="button" class="gd-btn gd-btn--secondary" data-l="again"><span class="gd-btn__label">Try again</span></button></div>`;
          sfx(score === 1 ? "goal" : "complete");
        } else renderQ();
        d.focus();
      }
      function renderQ() {
        const qi = S.queue[0], q = unit.qs[qi];
        let body;
        if (q.k === "mc") {
          q._order ||= shuffle(q.a.map((_, i) => i));
          body = `<div class="cnc-tiles" role="radiogroup">${q._order.map((i) => `<button type="button" class="gd-tile" role="radio" aria-checked="false" data-i="${i}">${esc(q.a[i])}</button>`).join("")}</div>`;
        } else if (q.k === "code") body = `<label class="eng-field">Code<input type="text" class="mono" spellcheck="false" autocapitalize="off" autocomplete="off" placeholder="${esc(q.lhs)} = ..." data-in></label><p class="t-small">Hint: ${esc(q.hint)}</p>`;
        else body = `<label class="eng-field">Answer${q.unit ? ` (${esc(q.unit)})` : ""}<input type="text" inputmode="decimal" autocomplete="off" data-in></label>`;
        d.innerHTML = head() + `<form class="cnc-q"><p class="cnc-q__text">${esc(q.q).replace(/`([^`]+)`/g, "<code>$1</code>")}</p>${body}<div class="cnc-fb"></div>
          <button type="submit" class="gd-btn gd-btn--block" data-l="check"><span class="gd-btn__label">Check</span></button></form>`;
        d.querySelector("[data-in]")?.focus();
        const f = d.querySelector("form");
        f.addEventListener("submit", (e) => { e.preventDefault(); f.dataset.state === "answered" ? next() : check(q, qi); });
      }
      function grade(q) {
        if (q.k === "mc") { const s = d.querySelector('.gd-tile[aria-checked="true"]'); if (!s) return { none: true }; return { ok: +s.dataset.i === 0, tile: s }; }
        if (q.k === "code") {
          const src = d.querySelector("[data-in]").value.trim();
          if (!src) return { none: true };
          const g = window.Learn ? window.Learn.checkFormula({ vars: q.vars, expr: q.expr }, src) : { ok: false, note: "The formula checker didn't load." };
          return { ok: g.ok, close: !!g.near, msg: g.note || "" };
        }
        const v = d.querySelector("[data-in]").value.trim().replace(/,/g, "");
        if (!v) return { none: true };
        const n = parseFloat(v);
        if (!isFinite(n)) return { ok: false, msg: "Enter a number." };
        const diff = Math.abs(n - q.ans);
        return { ok: diff <= q.tol + 1e-9, close: diff <= Math.max(q.tol * 3, Math.abs(q.ans) * 0.05) };
      }
      function check(q, qi) {
        const r = grade(q);
        if (r.none) { d.querySelector(".cnc-fb").innerHTML = `<p class="t-small">Pick or type an answer first.</p>`; return; }
        const fb = d.querySelector(".cnc-fb"), f = d.querySelector("form");
        f.dataset.state = "answered";
        const repeat = S.seen.has(qi); S.seen.add(qi);
        if (r.ok) sfx("correct"); else { sfx("wrong"); S.miss.add(qi); }
        if (q.k === "mc") d.querySelectorAll(".gd-tile").forEach((t) => { t.disabled = true; if (+t.dataset.i === 0) t.classList.add("gd-tile--correct"); else if (t === r.tile) t.classList.add("gd-tile--incorrect"); });
        const answer = q.k === "num" ? `The answer is ${q.ans}${q.unit ? " " + q.unit : ""}. ` : q.k === "code" ? `One way: ${q.lhs} = ${q.expr}. ` : "";
        const title = r.ok ? "Right." : r.close ? "Close." : repeat ? "Still not it." : "Not this one.";
        fb.innerHTML = `<div class="gd-feedback ${r.ok ? "" : "gd-feedback--incorrect"}" role="status"><span class="gd-feedback__badge" aria-hidden="true">${r.ok ? "✓" : "×"}</span>
          <div class="gd-feedback__text"><p class="gd-feedback__title">${title}</p><div class="gd-feedback__message">${r.msg ? esc(r.msg) + " " : ""}${r.ok ? esc(q.why) : esc(answer + q.why)}</div></div></div>`;
        f.querySelector('[data-l="check"] .gd-btn__label').textContent = "Continue";
        S.queue.shift();
        if (!r.ok) S.queue.push(qi);
      }
      function next() { if (!S.queue.length) S.phase = "done"; render(); }
      d.addEventListener("click", (ev) => {
        const b = ev.target.closest("button"); if (!b) return;
        const l = b.dataset.l;
        if (l === "close") return close();
        if (l === "start") { S.phase = "q"; sfx("learn"); return render(); }
        if (l === "again") { unit.qs = base.qs.map(fresh); Object.assign(S, { phase: "q", queue: unit.qs.map((_, i) => i), miss: new Set(), seen: new Set() }); return render(); }
        if (b.classList.contains("gd-tile") && !b.disabled) {
          d.querySelectorAll(".gd-tile").forEach((t) => { t.classList.toggle("gd-tile--selected", t === b); t.setAttribute("aria-checked", t === b); });
          sfx("select");
        }
      });
      render();
    }

    renderLessons(); renderCalc();
    eng.holdTab = false;
  }

  window.Engine = window.Engine || {};
  window.Engine.kits = window.Engine.kits || {};
  window.Engine.kits.mech = {
    name: "Mechanical kit",
    tool: "the calculators",
    research: "mechanical engineering",
    next: "Next, the Lessons tab: your role's unit first, then the core every mechanical role shares. The Calculators tab works the formulas with your own numbers.",
    mount,
    unitsFor,
    trackUnits,
    // The Objects tab's starting scene: a loaded beam and a gear pair.
    example: { label: "Load the starting scene (beam and gears)", make: startScene },
    // "Before you start" for new learners: the intro video and six units from scratch.
    beginner: { key: BEGIN_KEY, video: "mech-intro", length: "1 min 15 s",
      // The video's words, for "Read it instead". Same text and sources as on screen.
      text: [
        ["p", "Why is a long wrench easier to turn? Mechanical engineers design tools, engines and machines."], ["src", "O*NET 17-2141.00, Mechanical Engineers"],
        ["p", "To see why, start with the push. A push is a force, measured in newtons. 1 newton = 1 kg × 1 m/s²."], ["p", "m/s² is metres per second, every second: how fast speed changes."], ["src", "OpenStax University Physics Vol. 1, 5.4"],
        ["p", "100 N is about the weight of 10 kg."], ["p", "w = mg means weight = mass × g. On Earth, g is about 9.8 m/s²."], ["src", "Computed: 10 kg × 9.80 m/s² = 98 N, from w = mg (OpenStax 5.4)"],
        ["p", "The push lands 0.25 m from the bolt. 0.25 m = 250 mm."], ["p", "10⁻³ means one thousandth, 0.001. So 1 mm = 0.001 m."], ["src", "milli means 10⁻³ (NIST SI prefixes)"],
        ["p", "100 N × 0.25 m = 25 N·m."], ["p", "N·m is a newton-metre: how hard a push turns the bolt."], ["src", "Moment = force × distance (OpenStax 10.7, worked from it)"],
        ["p", "With a wrench twice as long, 50 N × 0.50 m = 25 N·m: the same moment. Twice the length, half the push. That is why the long wrench is easier."], ["src", "Computed: 50 × 0.50 = 25"],
        ["p", "Before you touch a machine, lock out its energy. A stop button is not a lock. The six steps: 1 Prepare, 2 Shut down, 3 Isolate, 4 Lock out, 5 Relieve energy, 6 Verify."], ["src", "OSHA 29 CFR 1910.147"],
        ["p", "Measure the force. Check the units. Lock out first. Every beginner lesson builds on these three."],
      ],
      // Words and symbols in the video. The film explains m/s², w = mg, 10⁻³ and N·m on screen; this list repeats them with the rest.
      words: [
        ["newton (N)", "The unit of force. 1 N is about the weight of a 100 g mass, such as a small apple."],
        ["m/s²", "Metres per second, per second: how much the speed goes up each second. It is the unit of acceleration."],
        ["1 newton = 1 kg × 1 m/s²", "One newton speeds 1 kg up by 1 m/s every second."],
        ["w = mg", "A formula: weight = mass × g. Letters side by side are multiplied. On Earth g is about 9.8."],
        ["10⁻³", "One thousandth, 0.001. Milli means this, so 1 mm = 0.001 m."],
        ["moment", "A turning effect: force × distance from the pivot."],
        ["N·m", "Newton-metre: newtons times metres, the unit of a turning effect."],
        ["lock out", "Cut a machine off from its energy and fit your own padlock, so nobody can start it while you work."],
      ],
      titles: BEGIN.map((u) => [u.title, u.sub]), units: beginnerUnits },
    // What each role does, for the role picker, and the role that covers the field as a whole.
    about: (name) => ROLES.find((r) => r[0] === name)?.[2] || "",
    general: "Mechanical Engineer",
    // The engine guide for this field: parts and numbers, no scripting needed.
    guide: [
      { t: "Pick the beam", d: "Tap the brown beam in the view. The Parts tab shows its numbers.", ok: (s) => s.mechPicked },
      { t: "Move the load", d: "Drag the red block along the beam. The reactions, the upward push from each support, change as it moves.", ok: (s) => s.mechLoad },
      { t: "Push it too far", d: "In the Parts tab, raise Load P until the factor of safety drops below 1. That is the point where the beam bends for good.", ok: (s) => s.mechFail },
      { t: "Try a calculator", d: "Open the Calculators tab and change a number. Each one works a formula from the lessons.", ok: (s) => s.mechCalc },
    ],
    _test: { partObjects, partReadout, PART_DEF, startScene, CODE, CODE_BR, unitsFor, trackUnits, ROLES, CORE, BR, GEN, CALC, fresh, BEGIN, beginnerUnits },
  };
})();
