// Learning helpers shared by the lessons and the kits: a formula checker for "write it as
// code" questions, a glossary of plain definitions for underlined words, and the "Start
// here" lesson for people who have never written a line of code.
(() => {
  "use strict";
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  // ---------- formulas ----------
  // The learner's formula is parsed and worked out at a few random sets of inputs, then
  // compared with the reference. Nothing is passed to eval. `x = ` at the front and a ; at
  // the end are allowed, as are math.sqrt / Math.sqrt / np.sqrt and Math.PI.
  const FUNCS = {
    sqrt: Math.sqrt, exp: Math.exp, ln: Math.log, log: Math.log, log10: Math.log10, abs: Math.abs,
    sin: Math.sin, cos: Math.cos, tan: Math.tan, min: Math.min, max: Math.max, pow: Math.pow,
  };
  const GREEK = { "π": "pi", "λ": "lambda", "ρ": "rho", "μ": "mu", "δ": "delta", "σ": "sigma", "τ": "tau", "α": "alpha", "ω": "omega", "η": "eta", "Δ": "d" };

  function lex(src) {
    let s = String(src).replace(/[πλρμδσταωηΔ]/g, (c) => (GREEK[c] ?? c));
    s = s.replace(/[×·]/g, "*").replace(/÷/g, "/").replace(/[−–]/g, "-").replace(/²/g, "^2").replace(/³/g, "^3");
    s = s.replace(/\b(?:math|Math|np|numpy)\./g, "").replace(/\bPI\b/g, "pi");
    const out = [], re = /\s*(?:(\d+\.?\d*(?:[eE][+-]?\d+)?|\.\d+(?:[eE][+-]?\d+)?)|([A-Za-z_]\w*)|(\*\*|[-+*/^(),]))/y;
    let m, at = 0;
    while (at < s.length) {
      re.lastIndex = at;
      if (/^\s*$/.test(s.slice(at))) break;
      m = re.exec(s);
      if (!m) return { err: `The computer can't read "${s.slice(at).trim()[0]}" here.` };
      out.push(m[1] != null ? { n: Number(m[1]) } : m[2] != null ? { id: m[2] } : { op: m[3] === "**" ? "^" : m[3] });
      at = re.lastIndex;
    }
    return { toks: out };
  }

  // expr := term (+|- term)*; term := unary (*|/ unary)*; unary := -unary | power;
  // power := atom (^ unary)?; atom := number | name | name(args) | (expr)
  function parse(toks) {
    let k = 0;
    const peek = () => toks[k], isOp = (o) => toks[k]?.op === o;
    const fail = (msg) => { throw new Error(msg); };
    const expr = () => {
      let a = term();
      while (isOp("+") || isOp("-")) { const o = toks[k++].op, b = term(), l = a; a = o === "+" ? (v) => l(v) + b(v) : (v) => l(v) - b(v); }
      return a;
    };
    const term = () => {
      let a = unary();
      for (;;) {
        if (isOp("*") || isOp("/")) { const o = toks[k++].op, b = unary(), l = a; a = o === "*" ? (v) => l(v) * b(v) : (v) => l(v) / b(v); continue; }
        // 6M or 2(a+b): fine on paper, an error in code.
        if (peek() && (peek().n != null || peek().id || isOp("("))) fail("Code needs a * between things you multiply: write 6 * M, not 6M.");
        return a;
      }
    };
    const unary = () => {
      if (isOp("-")) { k++; const a = unary(); return (v) => -a(v); }
      if (isOp("+")) { k++; return unary(); }
      return power();
    };
    const power = () => {
      const a = atom();
      if (isOp("^")) { k++; const b = unary(); return (v) => a(v) ** b(v); }
      return a;
    };
    const atom = () => {
      const t = toks[k++];
      if (!t) fail("The formula stops too early. Something is missing at the end.");
      if (t.n != null) return () => t.n;
      if (t.op === "(") { const a = expr(); if (!isOp(")")) fail("A bracket is opened but never closed."); k++; return a; }
      if (t.id) {
        const name = t.id, low = name.toLowerCase();
        if (isOp("(")) {
          k++;
          const f = FUNCS[low];
          if (!f) fail(`There's no function called ${name} here. Try sqrt, exp, ln, min or max.`);
          const args = [];
          if (!isOp(")")) { args.push(expr()); while (isOp(",")) { k++; args.push(expr()); } }
          if (!isOp(")")) fail("A bracket is opened but never closed.");
          k++;
          return (v) => f(...args.map((g) => g(v)));
        }
        return (v) => {
          if (name in v) return v[name];
          if (low === "pi") return Math.PI;
          throw new Error("name:" + name);
        };
      }
      fail(t.op === ")" ? "There's a ) with no ( to match it." : `"${t.op}" needs something on both sides.`);
    };
    const f = expr();
    if (k < toks.length) fail(toks[k].op === ")" ? "There's a ) with no ( to match it." : "Something extra is left over at the end.");
    return f;
  }

  function compile(src) {
    const body = String(src).trim().replace(/;\s*$/, "").replace(/^\s*(?:(?:let|const|var|double|float|auto)\s+)?[A-Za-z_]\w*\s*:?=(?!=)/, "");
    const lx = lex(body);
    if (lx.err) return { err: lx.err };
    if (!lx.toks.length) return { err: "Write the formula after the =." };
    try { return { f: parse(lx.toks) }; } catch (e) { return { err: e.message }; }
  }

  const sig = (x) => (Math.abs(x) >= 1e5 || (Math.abs(x) < 1e-3 && x !== 0) ? x.toPrecision(4) : String(+x.toPrecision(4)));
  const nice = (lo, hi) => { const x = lo + Math.random() * (hi - lo); const p = 10 ** (Math.floor(Math.log10(Math.abs(x) || 1)) - 1); return Math.round(x / p) * p; };

  // spec: {vars: {name: [lo, hi]}, expr}. Returns {ok, near, note}.
  function checkFormula(spec, input) {
    const mine = compile(input), ref = compile(spec.expr);
    if (ref.err) return { ok: false, note: "This question's own formula is broken. Skip it." };
    if (mine.err) return { ok: false, near: /\*|bracket/.test(mine.err), note: mine.err };
    const names = Object.keys(spec.vars);
    let tries = 0;
    for (let t = 0; t < 5 && tries++ < 40; t++) {
      const v = {};
      for (const n of names) v[n] = nice(...spec.vars[n]);
      let got;
      try { got = mine.f(v); } catch (e) {
        if (!String(e.message).startsWith("name:")) return { ok: false, note: e.message };
        const bad = e.message.slice(5), hit = names.filter((n) => n.toLowerCase() === bad.toLowerCase());
        if (hit.length === 1) {
          // Right formula, wrong capitals: worth one free try, because in code F and f differ.
          const fixed = String(input).replace(new RegExp(`\\b${bad}\\b`, "g"), hit[0]);
          const again = checkFormula(spec, fixed);
          return again.ok ? { ok: false, near: true, note: `Capitals matter in code: ${hit[0]}, not ${bad}.` } : again;
        }
        return { ok: false, note: `${bad} isn't one of this question's names. Use ${names.join(", ")}.` };
      }
      const want = ref.f(v);
      if (!isFinite(want)) { t--; continue; }
      if (!(Math.abs(got - want) <= 1e-6 * Math.max(1, Math.abs(want)))) {
        const at = names.map((n) => `${n} = ${sig(v[n])}`).join(", ");
        const brackets = /\/[^()]*\*/.test(String(input)) && !/\/\s*\(/.test(String(input))
          ? " Check the brackets: a / b * c divides by b, then multiplies by c. To divide by both, write a / (b * c)." : "";
        return { ok: false, note: `With ${at}, yours gives ${isFinite(got) ? sig(got) : "no number"}. The formula gives ${sig(want)}.${brackets}`, sample: { at, got, want } };
      }
    }
    return { ok: true };
  }
  const evalExpr = (src, vars = {}) => { const c = compile(src); if (c.err) throw new Error(c.err); return c.f(vars); };

  // ---------- glossary ----------
  // Plain definitions, not quizzed. Shown when a learner taps an underlined word. The first
  // use of a word on a screen is underlined, up to four per screen.
  const GLOSS = {
    // code
    "program": "A list of instructions a computer follows, one after another.",
    "statement": "One complete instruction in code, usually one line.",
    "string": "A piece of text in code, written between quotes, like \"hello\".",
    "variable": "A name that holds a value, like a labelled box. You can read what is in it or put something new in.",
    "value": "A piece of data, such as the number 3 or the text \"hi\".",
    "comment": "A note in the code for people to read. The computer skips it.",
    "output": "What a program shows or gives back when it runs, for example text on the screen.",
    "function": "A named block of code that does one job. You run it by calling its name.",
    "argument": "A value you hand to a function when you call it, inside the brackets.",
    "parameter": "The name a function uses for a value it is given.",
    "loop": "Code that repeats, either a set number of times or until something changes.",
    "condition": "A question in code that is either true or false, used to decide what runs next.",
    "boolean": "A value that is either true or false.",
    "integer": "A whole number, with no decimal point.",
    "float": "A number with a decimal point, such as 2.5.",
    "list": "One value that holds several values in order. Some languages call it an array.",
    "array": "One value that holds several values in order. Some languages call it a list.",
    "index": "The position of an item in a list. Most languages count from 0.",
    "syntax": "The spelling and grammar rules of a programming language.",
    "error": "A message saying the computer couldn't run or understand part of the code. It usually names the line.",
    "bug": "A mistake in code that makes it do the wrong thing.",
    "operator": "A symbol that does something to values, such as + to add or == to compare.",
    "expression": "A piece of code that works out to a value, such as 2 + 3.",
    "indentation": "Spaces at the start of a line. Some languages use it to show which lines belong together.",
    "keyword": "A word the language reserves for itself, such as if or for. You can't use it as a name.",
    "compiler": "A program that turns code into something the computer can run, before it runs.",
    "interpreter": "A program that reads your code and runs it straight away, without building a separate program file first.",
    "increment": "To add one to a number, often written i++ or i += 1.",
    "concatenate": "To join pieces of text end to end.",
    "method": "A function that belongs to a value, called with a dot, like name.upper().",
    "library": "Code someone else wrote that you can bring into your program and use.",
    "terminal": "A text window where you type commands and see a program's output.",
    // engineering and CNC
    "formula": "A rule written with letters, each standing for an amount. Put a number in place of each letter, then work it out. Letters side by side are multiplied: mg means m × g.",
    "force": "A push or a pull, measured in newtons (N).",
    "newton": "The unit of force (N). 1 N is about the weight of a 100 g mass.",
    "mass": "How much stuff something has, in kilograms (kg). It is the same on the Moon as on Earth.",
    "weight": "The force of gravity pulling on a mass, in newtons. Weight = mass × g, where g is about 9.8 on Earth.",
    "acceleration": "How fast speed changes, in metres per second, per second (m/s²).",
    "net force": "What is left over when all the forces on something are added up. If it isn't zero, the object speeds up, slows down or turns.",
    "pivot": "The point something turns around, like the bolt a wrench turns or the middle of a seesaw.",
    "equilibrium": "Balanced: the forces add up to zero and the turning effects add up to zero, so nothing starts moving.",
    "cross-section": "The face you would see if you sawed straight through a part.",
    "lockout": "Cutting a machine off from its energy and fitting your own padlock, so nobody can start it while you work on it.",
    "ppe": "Personal protective equipment, such as gloves, goggles and ear defenders. The last line of defence.",
    "moment": "The turning effect of a force: the force times its distance from the pivot.",
    "torque": "A twisting moment, such as the turn on a bolt or a shaft. Measured in N·m.",
    "stress": "Force spread over an area, inside a material. Measured in pascals or MPa (N/mm²).",
    "strain": "How much a material stretches compared with its length. It has no unit.",
    "modulus": "Short for the modulus of elasticity (E): how stiff a material is. Stress divided by strain.",
    "elastic": "Springs back to its first shape when the load comes off.",
    "yield": "The stress at which a material starts to bend or stretch for good.",
    "tensile": "To do with pulling or stretching.",
    "compression": "Being squashed or pushed together.",
    "shear": "Forces that slide one part of a material past the next, like scissors.",
    "deflection": "How far a part bends or moves under load.",
    "buckling": "A long, thin part under compression suddenly bowing out sideways.",
    "beam": "A long part that carries loads across its length, such as a shelf.",
    "factor of safety": "How many times stronger a part is than it needs to be for the load.",
    "tolerance": "How far a size is allowed to be from the size on the drawing.",
    "datum": "A reference point, line or surface that measurements are taken from.",
    "fatigue": "Cracking from a load that repeats many times, even below the breaking load.",
    "ductile": "Able to stretch a lot before it breaks, like copper.",
    "brittle": "Breaks with little stretch first, like glass.",
    "bearing": "A part that lets a shaft turn smoothly while carrying a load.",
    "friction": "The force that resists one surface sliding over another.",
    "pressure": "Force per unit area, for example in a fluid. Measured in pascals or bar.",
    "viscosity": "How thick a fluid is, or how much it resists flowing.",
    "laminar": "Smooth flow, where the fluid moves in neat layers.",
    "turbulent": "Churning flow, full of swirls.",
    "conduction": "Heat passing through a material, from hot to cold.",
    "convection": "Heat carried away by a moving fluid, such as air or water.",
    "efficiency": "Useful output divided by input. Always below 100% in a real machine.",
    "hydraulic": "Driven by liquid (usually oil) under pressure.",
    "pneumatic": "Driven by compressed air.",
    "inertia": "A body's resistance to changes in how it moves.",
    "vibration": "A part moving back and forth quickly about one position.",
    "natural frequency": "The rate at which a part vibrates on its own once it is knocked.",
    "reliability": "The chance that a part or machine keeps working for a given time.",
    "spindle": "The part of a machine tool that holds and spins the tool or the workpiece.",
    "feed rate": "How fast the tool moves through the material.",
    "toolpath": "The route the cutting tool follows.",
    "fixture": "A device that holds a part firmly in place while it is machined or checked.",
    "jig": "A device that holds a part and guides the tool to the right place.",
    "g-code": "The language most CNC machines read. Each line is an instruction, such as G01 for a straight cut.",
    "cnc": "Computer numerical control: a machine tool moved by a program instead of by hand.",
    "cad": "Computer-aided design: software for drawing and modelling parts.",
    "fmea": "Failure mode and effects analysis: a table of the ways something can fail, how bad each is, and what to do about it.",
    "oee": "Overall equipment effectiveness: availability × performance × quality, as a percentage.",
    "mtbf": "Mean time between failures: the average running time before a breakdown.",
    "plc": "Programmable logic controller: a rugged computer that runs a machine's control logic.",
    "workpiece": "The part being machined.",
    "caliper": "A measuring tool with two jaws that close on the part.",
    "micrometer": "A measuring tool that closes on the part by turning a fine screw. It reads to 0.01 mm or finer.",
    "resolution": "The smallest step a measuring tool shows.",
    "accuracy": "How close to the true value a measuring tool is promised to be.",
    "uncertainty": "How far a measurement might be from the true value.",
    "rpm": "Revolutions per minute: how many turns something makes each minute.",
    "sfm": "Surface feet per minute: how fast a cutting edge moves past the metal.",
    "chip load": "How thick a bite each tooth of the cutter takes.",
    "coolant": "Liquid sprayed on the cut to cool it and wash the chips away.",
    "work offset": "A stored point, such as G54, that tells the machine where the part's zero is.",
    "diameter": "The width of a circle measured straight across, through the middle.",
    "axis": "A direction a machine can move in, named with a letter such as X, Y or Z.",
    "lathe": "A machine that spins the part while a still tool cuts it.",
    "apprenticeship": "Paid training on the job, usually with classes, that leads to a qualification.",
    "bit": "The smallest piece of computer data: a 0 or a 1.",
    "byte": "8 bits together. One byte can hold a number from 0 to 255.",
    "binary": "Counting with only 0 and 1. Each place is worth twice the one to its right.",
    "bytecode": "A compact set of instructions made from your code, run by a virtual machine instead of directly by the processor.",
    "executable": "A file the computer can run as a program.",
    "machine code": "The instructions a processor runs directly, stored as numbers.",
    "virtual machine": "A program that runs bytecode, acting like a computer inside the computer.",
  };
  const TERMS = Object.keys(GLOSS).sort((a, b) => b.length - a.length);
  const TERM_RE = new RegExp(`\\b(${TERMS.map((t) => t.replace(/[-]/g, "\\-")).join("|")})(?:s|es)?\\b`, "gi");

  // Escapes text, turns `code` into code chips, and underlines glossary words outside code.
  // `used` is a Set shared by one screen, so each word is underlined once.
  function mark(s, used) {
    const parts = String(s ?? "").split("`");
    return parts.map((p, i) => {
      if (i % 2) return `<code class="ic">${esc(p)}</code>`;
      if (!used) return esc(p);
      let out = "", last = 0;
      for (const m of p.matchAll(TERM_RE)) {
        const key = m[1].toLowerCase();
        if (used.has(key) || used.size >= 4) continue;
        used.add(key);
        out += esc(p.slice(last, m.index)) + `<button type="button" class="term" data-action="define" data-t="${esc(key)}">${esc(m[0])}</button>`;
        last = m.index + m[0].length;
      }
      return out + esc(p.slice(last));
    }).join("");
  }

  // ---------- "Start here" ----------
  // Built from the course's own language, so the code shown is the code they'll write.
  function textVariants(lang, text) {
    const q = JSON.stringify(text), out = [];
    if (lang.print.includes('"{}", $')) out.push(lang.print.replace('"{}", $', q));
    if (lang.print.includes('$ << "\\n"')) out.push(lang.print.replace('$ << "\\n"', JSON.stringify(text + "\\n").replace(/\\\\n/, "\\n")));
    out.push(lang.print.replace("$", q));
    return [...new Set(out)];
  }
  function primer(lang, opts = {}) {
    const p = (t) => textVariants(lang, t)[0], name = lang.name, c = lang.comment || "#";
    const cost = opts.hintCost ?? 3, hearts = opts.maxHearts ?? 5;
    const id = (n) => `primer:${n}`;
    const base = { unit: 0, options: [], answers: [], lines: [], before: [], after: [], hint: "", mono: false };
    return [
      { ...base, id: id(1), kind: "learn", prompt: "A program is a list of instructions", code: p("Hello"), output: "Hello",
        explain: `This is one line of ${name}. It tells the computer to show the word Hello on the screen. The computer runs code from the top line down, one line at a time.` },
      { ...base, id: id(2), kind: "learn", prompt: "Text goes between quotes", code: `${p("Hi")}\n${p("Bye")}`, output: "Hi\nBye",
        explain: "A piece of text in code is called a string. The quotes mark where it starts and ends, and they are not printed. Two lines run in order, so Hi comes out first." },
      { ...base, id: id(3), kind: "choice", prompt: "What does this print?", code: `${p("Bye")}\n${p("Hi")}`, options: ["Bye, then Hi", "Hi, then Bye", "Nothing, the order is wrong"], answer: 0,
        explain: "The top line runs first, so Bye comes out first. Any order is allowed; the computer just follows it." },
      { ...base, id: id(4), kind: "learn", prompt: "Comments are notes for people", code: `${c} this line is a note\n${p("Hi")}`, output: "Hi",
        explain: `In ${name}, a line starting with ${c} is a comment. The computer skips it. People use comments to explain what the code is for.` },
      { ...base, id: id(5), kind: "type", prompt: "Type what this prints.", code: `${c} greet the reader\n${p("Good morning")}`, answers: ["Good morning"],
        explain: "Only the text inside the quotes is printed. The comment is skipped." },
      { ...base, id: id(6), kind: "learn", prompt: "Mistakes are part of it",
        explain: "Code has to be exact: a missing quote or bracket stops it running. When that happens the computer shows an error, which usually says which line it couldn't understand. Every programmer sees errors all day. Reading them is a skill you'll pick up here." },
      { ...base, id: id(7), kind: "learn", prompt: "How lessons work", points: [
          { t: `You have ${hearts} hearts. A wrong answer in a lesson costs one. Right answers in practice win them back, and they all refill each day.` },
          { t: "A question you miss comes back before the lesson ends. If you're only a little off, like a missing quote, you get one free try first." },
          { t: `Stuck? A hint costs ${cost} gems, and every lesson pays 5. Underlined words have a short meaning: tap them.` },
          { t: "This first lesson costs no hearts. Try things." },
        ], explain: "" },
      { ...base, id: id(8), kind: "choice", prompt: "You miss a question in a lesson. What happens?", options: ["It comes back before the lesson ends", "It's gone for good", "The lesson starts over"], answer: 0,
        explain: "Missed questions come back until you get them, then again on later days in practice." },
      { ...base, id: id(9), kind: "write", prompt: "Your turn. Write a line that prints `Hello`", answers: textVariants(lang, "Hello"), mono: true,
        hint: `Copy the first example: ${p("Hello")}`, explain: "That's a whole program. Unit 1 builds on it." },
    ];
  }

  window.Learn = { GLOSS, mark, checkFormula, evalExpr, primer, textVariants };
})();
