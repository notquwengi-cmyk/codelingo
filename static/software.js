// Software kit for the software engineering engine: beginner lessons for all 40 software
// roles (game development and graphics first), and calculators that work the sourced
// formulas with your own numbers. Facts come from reports/Software engineering roles and
// curriculum.md, as of November 2026. A number worked from a sourced formula says so, a
// fact the research couldn't re-check says so, and a role whose duties have no official
// source is marked as a research gap.
(() => {
  "use strict";
  const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const sfx = (n) => { try { window.FX?.sfx?.[n]?.(); } catch (_) {} };

  const SRC = {
    rep: "Codelingo software research report",
    gaffer: "Gaffer On Games: Fix Your Timestep! (2004)",
    lgl: "LearnOpenGL",
    istqb: "ISTQB CTFL v4.0.1",
    algs4: "algs4 cheat sheet (Sedgewick and Wayne)",
    sre: "Google SRE book",
    onet: "O*NET OnLine",
    xag: "Xbox Accessibility Guideline 118",
    py: "Python tutorial: floating point",
  };

  // ---------- core every software role shares ----------
  // q kinds: mc {a:[right, ...wrong]}, num {ans, tol, unit}. A question with g gets fresh
  // inputs (or fresh options) from GEN each time, so a replay asks a new example.
  const CORE = [
    { id: "s1", title: "Numbers in binary", facts: [
      ["Integers are stored in two's complement. A signed n-bit integer runs from −2^(n−1) to 2^(n−1) − 1, and an unsigned one from 0 to 2^n − 1.", "The Rust Book, 3.2"],
      ["Java's int is 32-bit two's complement: −2,147,483,648 to 2,147,483,647. Its char is a 16-bit unsigned UTF-16 code unit, 0 to 65,535.", "Java Language Specification SE 21, 4.2"],
      ["One hex digit is exactly 4 bits, so a SHA-1 hash written as 40 hex digits is 160 bits. −5 in 8 bits is 11111011, or 0xFB, which reads as 251 unsigned.", "Worked from two's complement (report)"],
      ["Binary prefixes: 1 KiB is 1024 bytes and 1 kB is 1000. So a drive sold as 500 GB holds 465.66 GiB.", "NIST: prefixes for binary multiples"],
    ], qs: [
      { k: "num", g: "srange", q: "What is the largest value a signed 16-bit integer can hold?", ans: 32767, tol: 0, why: "2^15 − 1 = 32767." },
      { k: "num", g: "umax", q: "Largest value of an unsigned 8-bit integer?", ans: 255, tol: 0, why: "2^8 − 1 = 255." },
      { k: "num", g: "gib", q: "A drive is sold as 500 GB (10^9 bytes each). How many GiB (2^30 bytes) is that?", ans: 465.66, tol: 0.01, unit: "GiB", why: "500 × 10^9 / 2^30 = 465.66 GiB." },
      { k: "num", g: "hexbits", q: "A hash is written as 40 hex digits. How many bits is it?", ans: 160, tol: 0, unit: "bits", why: "4 bits a digit: 40 × 4 = 160." },
      { k: "mc", q: "What is Java's int range?", a: ["−2,147,483,648 to 2,147,483,647", "−2,147,483,647 to 2,147,483,647", "0 to 4,294,967,295", "−32,768 to 32,767"], why: "32-bit two's complement: −2^31 to 2^31 − 1. The negative side has one more value." },
      { k: "mc", q: "How is −5 written as an 8-bit two's complement number?", a: ["11111011 (0xFB)", "10000101 (0x85)", "11111010 (0xFA)", "00000101 (0x05)"], why: "Flip the bits of 00000101 to get 11111010, then add 1. 10000101 is sign-and-magnitude; 11111010 is ones' complement." },
      { k: "mc", q: "Which is bigger, 1 KiB or 1 kB?", a: ["1 KiB: 1024 bytes against 1000", "1 kB", "They are the same", "It depends on the operating system"], why: "Kibi is 2^10; kilo is 10^3." },
    ] },
    { id: "s2", title: "Floating point", facts: [
      ["Python floats are IEEE 754 binary64 values with 53 bits of precision. The value stored for 0.1 is 3602879701896397 / 2^55, slightly more than 0.1.", SRC.py],
      ["So 0.1 + 0.1 + 0.1 == 0.3 is False. Compare floats with a tolerance, which is what math.isclose() does.", SRC.py],
      ["JavaScript's Number.MAX_SAFE_INTEGER is 2^53 − 1 = 9,007,199,254,740,991. Past it, MAX_SAFE_INTEGER + 1 === MAX_SAFE_INTEGER + 2 is true.", "MDN: Number.MAX_SAFE_INTEGER"],
      ["Number.EPSILON, the gap between 1 and the next double, is 2^−52, about 2.22 × 10^−16.", "MDN: Number.EPSILON"],
      ["JSON numbers are only safe to pass between systems within ±(2^53 − 1).", "RFC 8259, section 6"],
    ], qs: [
      { k: "mc", q: "In Python, what does 0.1 + 0.1 + 0.1 == 0.3 give?", a: ["False", "True", "An error", "None"], why: "0.1 is stored as slightly more than 0.1, so the sum isn't exactly 0.3." },
      { k: "mc", q: "How should code compare two floats?", a: ["With a tolerance, as math.isclose() does", "With ==", "By comparing their strings", "By rounding both to whole numbers"], why: "Rounding error makes == unreliable for computed floats." },
      { k: "mc", q: "What is Number.MAX_SAFE_INTEGER?", a: ["2^53 − 1", "2^64 − 1", "2^31 − 1", "2^52"], why: "A double has 53 bits of precision, so 2^53 − 1 is the last integer in a run where every integer is exact." },
      { k: "num", q: "How many bits of precision does a binary64 double have?", ans: 53, tol: 0, unit: "bits", why: "The Python docs: 53 bits." },
      { k: "num", q: "Number.EPSILON is 2^−n. What is n?", ans: 52, tol: 0, why: "EPSILON = 2^−52." },
      { k: "mc", q: "A JSON API sends the ID 9007199254740993 as a number. What's the risk?", a: ["A JavaScript reader may round it to a different ID", "None, JSON numbers are exact", "JSON can't hold numbers that size", "It turns into a string"], why: "That's 2^53 + 1, the first integer a double can't hold. RFC 8259 keeps safe interchange within ±(2^53 − 1); send big IDs as strings." },
    ] },
    { id: "s3", title: "Text and data formats", facts: [
      ["UTF-8 uses 1 byte for U+0000 to U+007F, 2 for U+0080 to U+07FF, 3 for U+0800 to U+FFFF, and 4 up to U+10FFFF.", "RFC 3629"],
      ["So 'héllo' is 5 characters but 6 bytes, and '日本語' is 9 bytes. '€' is 3 bytes: E2 82 AC.", "Worked from RFC 3629 (report)"],
      ["JSON exchanged between systems must be UTF-8, with no byte order mark.", "RFC 8259"],
      ["JSON has four primitive types (string, number, boolean, null) and two structured ones (object, array). The literals true, false and null are lowercase, and there is no NaN.", "RFC 8259"],
    ], qs: [
      { k: "num", g: "utf8", q: "How many bytes does 'héllo' take in UTF-8?", ans: 6, tol: 0, unit: "bytes", why: "h, l, l, o are 1 byte each; é (U+00E9) is 2." },
      { k: "mc", q: "Which code points take 3 bytes in UTF-8?", a: ["U+0800 to U+FFFF", "U+0080 to U+07FF", "U+0000 to U+007F", "U+10000 to U+10FFFF"], why: "RFC 3629's table." },
      { k: "mc", q: "Can JSON hold NaN?", a: ["No, JSON has no NaN", "Yes, written as NaN", "Only inside arrays", "Only as a top-level value"], why: "RFC 8259 numbers can't be NaN or Infinity." },
      { k: "mc", q: "Which encoding must JSON use between systems?", a: ["UTF-8", "UTF-16", "Latin-1", "Any, if a byte order mark says which"], why: "RFC 8259: UTF-8, and no BOM." },
      { k: "mc", q: "Which of these is valid JSON?", a: ['{"ok": true}', '{"ok": True}', "{ok: true}", "{'ok': true}"], why: "Keys need double quotes, and the literal true is lowercase." },
    ] },
    { id: "s4", title: "What operations cost", facts: [
      ["In CPython, list.append is O(1) amortized, but insert(0, x) and x in list are O(n).", "Python docs: time complexity"],
      ["Dict and set lookups are O(1) on average and O(n) at worst, when every key hashes to the same value.", "Python docs: time complexity"],
      ["collections.deque appends and pops at either end in about O(1). list.pop(0) is O(n), because everything after it moves.", "Python docs: collections"],
      ["Binary search on n sorted items needs at most ⌊log2 n⌋ + 1 comparisons: 20 for a million items, against up to a million for a linear scan.", "Wikipedia: Binary search, citing Knuth"],
      ["Sorting: insertion sort is about ½n² at worst and n at best; mergesort is n log2 n and stable; quicksort is ½n² at worst. BFS and DFS cost E + V.", SRC.algs4],
    ], qs: [
      { k: "num", g: "bsearch", q: "Binary search over 1,000,000 sorted items. Most comparisons it can need?", ans: 20, tol: 0, why: "⌊log2 1,000,000⌋ + 1 = 19 + 1 = 20." },
      { k: "mc", q: "Which Python list operation is O(n)?", a: ["insert(0, x)", "append(x)", "Reading x[5]", "len(x)"], why: "Inserting at the front moves every item along." },
      { k: "mc", q: "Code keeps taking items off the front of a list. What should it use?", a: ["collections.deque", "A bigger list", "A dict", "A sorted list"], why: "deque pops at either end in about O(1); list.pop(0) is O(n)." },
      { k: "mc", q: "When is a dict lookup O(n)?", a: ["When every key hashes to the same value", "Always", "When the keys are strings", "Never"], why: "Average O(1) assumes keys spread out over the table." },
      { k: "mc", q: "Which sort is stable and n log n?", a: ["Mergesort", "Quicksort", "Heapsort", "Selection sort"], why: "algs4: mergesort is stable at n log2 n. Quicksort and heapsort aren't stable." },
      { k: "num", g: "bsearch", q: "Binary search over 1,024 sorted items. Most comparisons?", ans: 11, tol: 0, why: "⌊log2 1024⌋ + 1 = 10 + 1 = 11." },
    ] },
    { id: "s5", title: "Git, versions and teamwork", facts: [
      ["A Git branch is a lightweight movable pointer to a commit, stored as a 41-byte file: a 40-character SHA-1 and a newline.", "Pro Git 3.1"],
      ["The golden rule of rebasing: don't rebase commits that exist outside your repository and that people may have based work on.", "Pro Git 3.6"],
      ["SemVer 2.0.0: MAJOR for breaking changes, MINOR for new features that break nothing, PATCH for fixes. The parts compare as numbers, so 1.10.0 is newer than 1.9.0.", "semver.org"],
      ["The Scrum Guide caps a Sprint at one month and the Daily Scrum at 15 minutes, and puts a team at 10 people or fewer.", "Scrum Guide 2020"],
      ["Continuous integration, per Fowler: everyone merges to the mainline at least daily, and the build tests itself. XP aims for a ten-minute build.", "Martin Fowler: Continuous Integration"],
    ], qs: [
      { k: "mc", g: "semver", q: "A library is at 2.4.1. The next release adds a feature and breaks nothing. New version?", a: ["2.5.0", "2.4.2", "3.0.0", "2.5.1"], why: "A compatible feature bumps MINOR and resets PATCH." },
      { k: "mc", q: "Which version is newer?", a: ["1.10.0", "1.9.0", "They're equal", "You can't tell from the numbers"], why: "SemVer compares each part as a number: 10 > 9." },
      { k: "mc", q: "What does the golden rule of rebasing say?", a: ["Don't rebase commits other people may have built on", "Always rebase before pushing", "Never use rebase", "Only rebase commits older than a week"], why: "Rewriting shared history breaks other people's work." },
      { k: "num", q: "Longest a Daily Scrum should run, in minutes?", ans: 15, tol: 0, unit: "min", why: "The Scrum Guide's timebox." },
      { k: "num", q: "How many bytes is the file Git keeps for a branch?", ans: 41, tol: 0, unit: "bytes", why: "40 characters of SHA-1 plus a newline." },
      { k: "mc", q: "What makes integration continuous, per Fowler?", a: ["Merging to the mainline at least daily, with a self-testing build", "Deploying every commit to customers", "A build server that runs weekly", "Reviewing every line"], why: "Fowler's definition." },
    ] },
    { id: "s6", title: "Testing basics", facts: [
      ["Statement coverage is the share of statements a test run executes; branch coverage is the share of branches taken. 100% branch coverage means 100% statement coverage, but not the other way round.", SRC.istqb],
      ["Two of ISTQB's seven principles: testing shows that defects are present, not that there are none, and exhaustive testing is impossible.", SRC.istqb],
      ["Coverage finds untested code; it isn't a quality score. Fowler expects the upper 80s or 90s and would be suspicious of 100%.", "Martin Fowler: TestCoverage"],
      ["Boundary value analysis tests at a range's edges. For a valid range of 18 to 65, the 2-value method tests 17, 18, 65 and 66.", "ISTQB BVA white paper (example worked from it)"],
      ["pytest lists causes of flaky tests: shared state, test order, and strict float or timing checks.", "pytest docs: flaky tests"],
    ], qs: [
      { k: "num", g: "cov", q: "A test run executes 45 of 60 statements. Statement coverage, in %?", ans: 75, tol: 0.01, unit: "%", why: "45 / 60 = 75%." },
      { k: "mc", q: "`if (x > 0) y = 1; return y;` is tested once, with x = 5. Coverage?", a: ["100% of statements, 50% of branches", "50% of statements, 100% of branches", "100% of both", "50% of both"], why: "Every statement ran, but the false branch of the if never did." },
      { k: "mc", q: "Which implies which?", a: ["100% branch coverage implies 100% statement coverage", "100% statement coverage implies 100% branch coverage", "Each implies the other", "Neither implies the other"], why: "ISTQB CTFL v4.0.1." },
      { k: "mc", g: "bvaUp", q: "A valid range is 18 to 65. In 2-value BVA, which value tests just above it?", a: ["66", "65", "64", "17"], why: "The edge, 65, and the first invalid value, 66." },
      { k: "mc", q: "What can testing show, per ISTQB?", a: ["That defects are present", "That there are no defects", "That the code is finished", "That users will be happy"], why: "Testing reduces the chance of hidden defects; it can't prove there are none." },
      { k: "mc", q: "A test fails one run in ten with no code change. Which cause does pytest list?", a: ["State shared between tests", "Too many asserts", "Long test names", "Using fixtures"], why: "Shared state and test order make results depend on what ran before." },
    ] },
    { id: "s7", title: "Security first", facts: [
      ["FIPS 199's three security goals are confidentiality, integrity and availability. Its integrity also covers non-repudiation and authenticity.", "NIST FIPS 199"],
      ["Least privilege: give each user and process only the access its job needs. Defense in depth: layer controls, so one failure isn't a breach.", "NIST glossary"],
      ["The OWASP Top 10:2025 opens with A01 Broken Access Control (which now includes SSRF), A02 Security Misconfiguration and A03 Software Supply Chain Failures, which is new.", "OWASP Top 10:2025"],
      ["NIST SP 800-63B-4 (July 2025): a password used on its own must be at least 15 characters, or 8 when it's part of multi-factor sign-in. Composition rules and forced periodic changes are out.", "NIST SP 800-63B-4"],
      ["Stop SQL injection with parameterized queries and allow-list input checks. OWASP strongly discourages escaping by hand.", "OWASP SQL Injection Prevention Cheat Sheet"],
    ], qs: [
      { k: "mc", q: "What is A01 in the OWASP Top 10:2025?", a: ["Broken Access Control", "Injection", "Cryptographic Failures", "Security Misconfiguration"], why: "A01 is Broken Access Control, which now takes in SSRF." },
      { k: "num", q: "NIST SP 800-63B-4: shortest allowed length for a password used on its own?", ans: 15, tol: 0, unit: "characters", why: "15 for single-factor; 8 as part of MFA." },
      { k: "mc", q: "Which is the main defense against SQL injection?", a: ["Parameterized queries", "Escaping quotes by hand", "Hiding error messages", "A longer database password"], why: "OWASP's first defense; hand escaping is strongly discouraged." },
      { k: "mc", q: "Which rule did NIST SP 800-63B-4 drop?", a: ["Making users change passwords on a schedule", "A minimum length", "Hashing stored passwords", "Allowing long passwords"], why: "Forced periodic changes and composition rules are out." },
      { k: "mc", q: "A report service only reads one table, but its account can drop tables. Which principle does that break?", a: ["Least privilege", "Defense in depth", "Availability", "Non-repudiation"], why: "It has more access than its job needs." },
      { k: "mc", q: "FIPS 199's integrity goal also covers", a: ["Non-repudiation and authenticity", "Uptime", "Secrecy", "Speed"], why: "FIPS 199's own definition." },
    ] },
    { id: "s8", title: "HTTP basics", facts: [
      ["RFC 9110: GET, HEAD, OPTIONS and TRACE are safe methods. Those plus PUT and DELETE are idempotent: sending one twice has the same effect as sending it once.", "RFC 9110"],
      ["PATCH is neither safe nor idempotent.", "RFC 5789"],
      ["Default ports are 80 for http and 443 for https. 429 Too Many Requests comes from RFC 6585, not RFC 9110.", "RFC 9110; RFC 6585"],
      ["401 in practice means unauthenticated: the client hasn't proved who it is.", "MDN: HTTP status codes"],
      ["Cache-Control: max-age=604800 is one week. With Age: 86400, the response stays fresh for another 518,400 s. no-cache means store it but check before reuse; no-store means don't store it.", "MDN: HTTP caching"],
    ], qs: [
      { k: "num", g: "cache", q: "Cache-Control: max-age=604800. The response has Age: 86400. How many more seconds is it fresh?", ans: 518400, tol: 0, unit: "s", why: "604800 − 86400 = 518400." },
      { k: "mc", q: "Which method is idempotent but not safe?", a: ["PUT", "GET", "POST", "PATCH"], why: "PUT changes state, but sending it twice gives the same result." },
      { k: "mc", q: "Which method is neither safe nor idempotent?", a: ["PATCH", "DELETE", "HEAD", "OPTIONS"], why: "RFC 5789." },
      { k: "num", q: "Default port for https?", ans: 443, tol: 0, why: "RFC 9110." },
      { k: "mc", q: "Which Cache-Control value means don't keep a copy at all?", a: ["no-store", "no-cache", "max-age=0", "private"], why: "no-cache still stores, then checks before reuse." },
      { k: "mc", q: "Which RFC defines 429 Too Many Requests?", a: ["RFC 6585", "RFC 9110", "RFC 8259", "RFC 3986"], why: "It's from RFC 6585." },
    ] },
  ];

  // ---------- branches ----------
  const BR = {
    game: { title: "Game loops and frame time", core: ["s4", "s2"], facts: [
      ["Frame budget = 1000 / fps milliseconds: 33.33 ms at 30 fps, 16.67 at 60, 8.33 at 120 and 6.94 at 144. How a studio splits it between systems is its own choice, not a standard.", "Worked from fps (report)"],
      ["Feeding the measured frame time straight into physics makes the results depend on it: springs blow up and fast objects tunnel through walls.", SRC.gaffer],
      ["The fix is an accumulator: add each frame's time to it, then step the simulation in fixed dt pieces until less than dt is left.", SRC.gaffer],
      ["Clamp the frame time (Fiedler uses 0.25 s), so a long stall can't start a spiral of death of ever more catch-up steps.", SRC.gaffer],
      ["Rendering blends the last two physics states by alpha = accumulator / dt. With dt = 0.01 s, a 0.035 s frame runs 3 steps and leaves alpha = 0.5.", "Gaffer On Games (example worked from it)"],
      ["Falling from rest for 1 s, the exact drop is 4.9 m (g = 9.8 m/s²). Explicit Euler with dt = 0.5 s gives 2.45 m; semi-implicit Euler, which updates the velocity first, gives 7.35 m.", "OpenStax University Physics 1, 3.5 (worked from it)"],
      ["x = lerp(x, target, 0.1) once a frame depends on the frame rate: after 1 s, 0.9^60 = 0.0018 of the gap is left at 60 fps, but 0.9^30 = 0.042 at 30 fps.", "Worked from the formula (report)"],
    ], qs: [
      { k: "num", g: "budget", q: "Frame budget at 60 fps, in ms?", ans: 16.67, tol: 0.01, unit: "ms", why: "1000 / 60 = 16.67 ms." },
      { k: "num", g: "fpsms", q: "A frame takes 25 ms. What frame rate is that?", ans: 40, tol: 0.01, unit: "fps", why: "1000 / 25 = 40 fps." },
      { k: "num", g: "steps", q: "dt = 0.01 s and the accumulator is empty. A frame takes 0.035 s. How many fixed steps run?", ans: 3, tol: 0, why: "0.035 / 0.01 = 3.5, so 3 whole steps." },
      { k: "num", g: "alpha", q: "dt = 0.01 s, empty accumulator, a 0.035 s frame. What's alpha after the steps?", ans: 0.5, tol: 0.001, why: "0.005 s is left over: 0.005 / 0.01 = 0.5." },
      { k: "num", g: "clamp", q: "Frame time is clamped to 0.25 s and dt = 0.01 s. A 0.4 s hitch happens. Most steps that run?", ans: 25, tol: 0, why: "0.4 s is clamped to 0.25 s: 0.25 / 0.01 = 25." },
      { k: "num", g: "fall", q: "A ball falls from rest for 1 s, g = 9.8 m/s². Explicit Euler with dt = 0.5 s: how far has it dropped, in m?", ans: 2.45, tol: 0.01, unit: "m", why: "Explicit Euler moves by the old speed: 0 then 4.9 m/s, × 0.5 s = 2.45 m. The exact answer is 4.9 m." },
      { k: "mc", q: "Why clamp the frame time?", a: ["To stop a spiral of ever more catch-up steps after a stall", "To cap the frame rate", "To save battery", "To make physics run faster"], why: "Fiedler's spiral of death." },
      { k: "mc", q: "What goes wrong when raw frame time drives the physics?", a: ["Results change with frame rate: springs blow up, objects tunnel", "Nothing; it's the standard way", "Only the sound drifts", "The game can't pause"], why: "Fix Your Timestep!" },
      { k: "num", g: "lerp", q: "x = lerp(x, target, 0.1) runs every frame at 60 fps. What share of the gap is left after 1 s?", ans: 0.0018, tol: 0.0001, why: "0.9^60 = 0.0018." },
    ] },
    math3d: { title: "Vectors, matrices and collisions", core: ["s2"], facts: [
      ["Vector length is √(x² + y² + z²), and normalizing divides by it. The dot product is |a||b|cos θ, so it gives the angle between two vectors.", "LearnOpenGL: Transformations"],
      ["LearnOpenGL's example: (0.6, −0.8, 0)·(0, 1, 0) = −0.8, an angle of 143.1°. The cross product is only defined in 3D, and gives a vector at right angles to both inputs.", "LearnOpenGL: Transformations"],
      ["Matrix multiplication isn't commutative. With w = 1 a vector is a position; with w = 0 it's a direction, which translation doesn't move.", "LearnOpenGL: Transformations"],
      ["Combine transforms as scale, then rotate, then translate, reading the product right to left. (3, 0, 0) scaled by 2 then moved by (1, 2, 3) lands at (7, 2, 3); moved first then scaled, at (8, 4, 6).", "LearnOpenGL (example worked from it)"],
      ["Axes differ by engine. Unity: left-handed, +Y up, +Z forward. Godot: right-handed, +Y up, forward (0, 0, −1), 1 unit = 1 m. Unreal: centimetres and degrees by default.", "Unity Manual; Godot docs; Epic: units of measurement"],
      ["Two axis-aligned boxes overlap when, on every axis, each one's min is at or below the other's max. Two spheres touch when the distance between centres is at most the sum of the radii; compare squared distances to skip the square root.", "MDN: 3D collision detection"],
      ["Engines store rotations as quaternions to avoid gimbal lock, the loss of a degree of freedom. Keep them normalized, and don't edit their parts directly.", "Unity Manual: rotation and orientation"],
    ], qs: [
      { k: "num", g: "dot", q: "Angle between (1, 1, 0) and (1, 0, 0), in degrees?", ans: 45, tol: 0.15, unit: "°", why: "cos θ = 1 / (√2 × 1), so θ = 45°." },
      { k: "num", g: "cross", q: "(1, 2, 3) × (4, 5, 6): what's the z component?", ans: -3, tol: 0, why: "ax·by − ay·bx = 1×5 − 2×4 = −3." },
      { k: "num", g: "order", q: "The point (3, 0, 0) is scaled by 2, then moved by (1, 2, 3). Its new x?", ans: 7, tol: 0, why: "3 × 2 + 1 = 7." },
      { k: "mc", g: "sphere", q: "Sphere A: centre (0, 0, 0), radius 1. Sphere B: centre (3, 0, 0), radius 1.5. Do they touch?", a: ["They don't touch", "They overlap", "You can't tell without the square root"], why: "Distance 3 is more than 1 + 1.5 = 2.5." },
      { k: "mc", g: "aabb", q: "Box A spans x 0–2, y 0–2. Box B spans x 1–3, y 1–3. Do they overlap?", a: ["They overlap", "They don't overlap", "Only if they're the same size"], why: "They overlap on both axes." },
      { k: "mc", q: "Which way is forward in Godot?", a: ["(0, 0, −1)", "(0, 0, 1)", "(1, 0, 0)", "(0, 1, 0)"], why: "Godot's Vector3.FORWARD. Imported models face (0, 0, 1)." },
      { k: "mc", q: "Unreal's default distance unit?", a: ["Centimetres", "Metres", "Inches", "Feet"], why: "Epic's units page: centimetres and degrees." },
      { k: "mc", q: "What does w = 0 mean in a 4D vector?", a: ["A direction, which translation doesn't move", "A position", "An invalid vector", "A colour"], why: "w = 1 is a position, w = 0 a direction." },
      { k: "mc", q: "Unity's Mathf.Lerp(0, 10, 1.5) returns", a: ["10, because t is clamped to 0–1", "15", "1.5", "An error"], why: "Mathf.Lerp clamps t." },
      { k: "mc", q: "Why do engines store rotations as quaternions?", a: ["To avoid gimbal lock", "To save texture memory", "Because GPUs can't use matrices", "To make rotations easier to type"], why: "Unity: gimbal lock loses a degree of freedom." },
    ] },
    render: { title: "Rendering and the GPU", core: ["s1", "s4"], facts: [
      ["A safe beginner's pipeline: vertex shader, rasterization, fragment (pixel) shader, depth test, blending.", "LearnOpenGL; Microsoft Learn: Direct3D 11 pipeline"],
      ["Texture memory is width × height × bytes per pixel. A 2048 × 2048 RGBA8 texture is exactly 16 MiB. Doubling the side multiplies memory by 4.", "Worked from the formula (report)"],
      ["Unity: mipmaps add 33% to a texture's size, and automatic generation needs power-of-two sizes. So that 16 MiB texture is about 21.33 MiB with its mip chain.", "Unity Manual: mipmaps"],
      ["Do lighting maths in linear space and convert to sRGB once at the end. sRGB is roughly gamma 2.2: a dark red of 0.5 shows as 0.218 without correction. Albedo textures are sRGB; normal and specular maps are linear.", "LearnOpenGL: Gamma Correction"],
      ["Blinn-Phong uses the halfway vector H = normalize(L + V), and its shininess exponent is usually 2 to 4 times Phong's.", "LearnOpenGL: Advanced Lighting"],
      ["PBR rests on energy conservation: outgoing light never exceeds incoming light. Cook-Torrance's specular term combines a distribution term D, a Fresnel term F and a geometry term G.", "LearnOpenGL: PBR Theory"],
      ["SPIR-V is a binary intermediate format that Vulkan consumes, not a language you write. Shaders are written in GLSL, HLSL or Slang and compiled to it. HLSL is DirectX's language and WGSL is WebGPU's.", "Vulkan Guide; Microsoft Learn; W3C WGSL"],
      ["Frame debuggers: RenderDoc (free, MIT, for Vulkan, D3D11, D3D12 and OpenGL), PIX for DirectX 12 on Windows and Xbox, and Nsight Graphics with GPU Trace and a shader profiler.", "renderdoc.org; Microsoft PIX; NVIDIA"],
    ], qs: [
      { k: "num", g: "tex", q: "A 1024 × 1024 RGBA8 texture (4 bytes a pixel), no mipmaps. Size in MiB?", ans: 4, tol: 0.01, unit: "MiB", why: "1024 × 1024 × 4 = 4,194,304 bytes = 4 MiB." },
      { k: "num", g: "tex", q: "A 2048 × 2048 RGBA8 texture with a full mip chain. Size in MiB?", ans: 21.33, tol: 0.01, unit: "MiB", why: "16 MiB × 4/3 = 21.33 MiB." },
      { k: "num", g: "gamma", q: "A dark red of 0.5 is shown without gamma correction. Roughly what does it display as? (c^2.2)", ans: 0.218, tol: 0.002, why: "0.5^2.2 = 0.218, LearnOpenGL's example." },
      { k: "mc", q: "What is SPIR-V?", a: ["A binary intermediate format shaders compile to", "Vulkan's shading language, written by hand", "A texture format", "A GPU driver"], why: "The Vulkan Guide calls it a binary intermediate representation." },
      { k: "mc", q: "Where should lighting maths happen?", a: ["In linear space, converting to sRGB at the end", "In sRGB space", "In whatever space the texture uses", "It doesn't matter"], why: "LearnOpenGL: Gamma Correction." },
      { k: "mc", q: "Which shading language goes with WebGPU?", a: ["WGSL", "HLSL", "MSL", "SPIR-V"], why: "W3C WGSL." },
      { k: "mc", q: "A normal map is stored as", a: ["Linear data", "sRGB colour", "Gamma 2.2 colour", "HDR only"], why: "Only colour (albedo) textures are sRGB." },
      { k: "mc", q: "Which is a free, MIT-licensed frame debugger for Vulkan and D3D12?", a: ["RenderDoc", "PIX", "Nsight Graphics", "Perforce"], why: "renderdoc.org." },
      { k: "mc", q: "What does energy conservation mean in PBR?", a: ["Outgoing light never exceeds incoming light", "Every light has the same brightness", "Shadows cost no energy", "Metals reflect no light"], why: "LearnOpenGL: PBR Theory." },
    ] },
    gamesafe: { title: "Player safety, licences and studio practice", core: ["s5"], facts: [
      ["No more than three flashes in any one second: WCAG 2.3.1, Xbox Accessibility Guideline 118 and ITU-R BT.1702 all share that rule. A flash is a pair of opposing changes in brightness.", "W3C WCAG 2.2; XAG 118"],
      ["XAG 118: about 1 in 4,000 people can have a seizure set off by certain images. Test every game, whether or not it flashes on purpose, and remove triggers rather than rely on warning screens.", SRC.xag],
      ["XAG 118 counts a colour as saturated red when R / (R + G + B) is 0.8 or more. It names the Harding FPA test.", SRC.xag],
      ["The sources differ on area: Xbox says about 20% of the screen, WCAG about 25% of a 10° field of view. Name the source when area matters.", "WCAG 2.2; XAG 118"],
      ["Licences, as of November 2026: Godot is MIT. Unity cancelled its Runtime Fee on 12 September 2024. Unreal charges 5% of a product's lifetime gross above $1 million, and Epic Games Store sales are exempt.", "godotengine.org; Unity; Epic's Unreal FAQ"],
      ["Large binary assets go in Git LFS, which keeps pointers in Git and the files on a server. O*NET lists Perforce Helix next to Git for game work.", "git-lfs.com; O*NET 15-1255.01"],
      ["ECS: entities hold components, and systems process them. In Unity Entities, entities contain no code.", "Bevy; Unity Entities 1.3"],
      ["IGDA surveys put crunch at 41% of developers in 2019 and 28% in 2023. The survey methods changed between those years.", "IGDA surveys, via Game Developer and GamesPress"],
    ], qs: [
      { k: "num", g: "flash", q: "A light toggles between bright and dark 8 times a second. A flash is a pair of opposing changes. How many flashes a second?", ans: 4, tol: 0, why: "8 changes make 4 pairs: 4 flashes, over the limit of 3." },
      { k: "mc", g: "flashpass", q: "An effect makes 4 flashes a second, above the brightness and area thresholds. Does it pass?", a: ["It fails", "It passes"], why: "The limit is three flashes in any one second." },
      { k: "num", g: "red", q: "A colour is (230, 20, 20). What is R / (R + G + B), to 3 decimal places?", ans: 0.852, tol: 0.001, why: "230 / 270 = 0.852, so saturated red by XAG 118." },
      { k: "num", g: "royalty", q: "An Unreal game grosses $3,000,000 outside the Epic store. Royalty due, in $?", ans: 100000, tol: 1, unit: "$", why: "5% of the $2,000,000 above $1M = $100,000." },
      { k: "mc", q: "XAG 118's preferred fix for seizure triggers?", a: ["Remove the triggers", "Show a warning screen", "Lower the volume", "Add a settings toggle only"], why: "Removal is preferred over splash-screen warnings." },
      { k: "mc", q: "Which licence does Godot use?", a: ["MIT", "GPL", "A 5% royalty", "A per-seat fee"], why: "godotengine.org/license." },
      { k: "mc", q: "What does Git LFS keep in the Git repository?", a: ["Pointers to the files", "The full binary files", "Nothing", "Compressed copies of every version"], why: "The contents live on an LFS server." },
      { k: "mc", q: "In ECS, what holds the data?", a: ["Components", "Systems", "Entity methods", "The scene graph"], why: "Systems process components; entities contain no code." },
      { k: "mc", q: "What happened to Unity's Runtime Fee?", a: ["It was cancelled on 12 September 2024", "It's charged per install", "It became 5% of gross", "It's charged per seat each year"], why: "Unity's pricing update." },
    ] },
    sys: { title: "Memory, processes and concurrency", core: ["s1", "s4"], facts: [
      ["The stack is last in, first out and holds data of known, fixed size. The heap is slower to reach, because you follow a pointer to get there.", "The Rust Book, 4.1"],
      ["With 4 KiB pages, the low 12 bits of an address are the offset inside the page: 0x12345678 is page 0x12345, offset 0x678. A 32-bit space holds 2^20 such pages, and 2 MiB huge pages need 21 offset bits.", "Worked from OSTEP paging, assuming 4 KiB pages"],
      ["Field order changes a struct's size through padding. On Windows x64, {char; int32; char} is 12 bytes, but {int32; char; char} is 8.", "Measured with ctypes; cppreference: alignment"],
      ["Common x86-64 CPUs use 64-byte cache lines; AMD's Zen 5 guide says all its caches do.", "AMD Zen 5 optimization guide"],
      ["The famous latency table (about 2012) gives orders of magnitude only. It even labels main memory 20× L2 when its own figures, 100 ns and 7 ns, give about 14×.", "jboner latency gist (the report flags the error)"],
      ["Deadlock needs four conditions at once: mutual exclusion, hold-and-wait, no preemption and circular wait. Break any one and it can't happen. The practical fix is one total order for taking locks.", "OSTEP ch. 32"],
      ["Amdahl's law: speedup = 1 / ((1 − p) + p / n). 90% parallel work on 8 cores gives 4.706×, and no number of cores gets past 10×.", "Wikipedia: Amdahl's law (citation not re-checked this cycle)"],
      ["Little's law: L = λW. 100 requests a second, each taking 0.2 s, means 20 in flight at once.", "Little's law, MIT paper (not re-checked this cycle)"],
    ], qs: [
      { k: "num", g: "offbits", q: "How many offset bits does a 4 KiB page need?", ans: 12, tol: 0, unit: "bits", why: "4 KiB = 2^12 bytes." },
      { k: "num", g: "amdahl", q: "90% of a job runs in parallel on 8 cores. Speedup, by Amdahl's law?", ans: 4.706, tol: 0.005, unit: "×", why: "1 / (0.1 + 0.9 / 8) = 4.706." },
      { k: "num", g: "amdahlmax", q: "95% of a job is parallel. Most speedup any number of cores can give?", ans: 20, tol: 0.01, unit: "×", why: "1 / (1 − 0.95) = 20." },
      { k: "num", g: "little", q: "A service gets 100 requests a second, each taking 0.2 s. How many are in flight at once?", ans: 20, tol: 0.01, why: "L = λW = 100 × 0.2 = 20." },
      { k: "mc", q: "Which is NOT one of the four deadlock conditions?", a: ["Starvation", "Circular wait", "Hold-and-wait", "No preemption"], why: "The four: mutual exclusion, hold-and-wait, no preemption, circular wait." },
      { k: "mc", q: "The most practical way to prevent deadlock, per OSTEP?", a: ["Take locks in one total order", "Add more threads", "Hold locks longer", "Restart when it hangs"], why: "Ordering lock acquisition breaks circular wait." },
      { k: "mc", q: "Why is the heap slower to reach than the stack?", a: ["You follow a pointer to get there", "It's on the disk", "It's encrypted", "It's shared with the GPU"], why: "The Rust Book, 4.1." },
      { k: "num", q: "Size of {char; int32; char} on Windows x64, in bytes?", ans: 12, tol: 0, unit: "bytes", why: "Each char is padded to the int's 4-byte alignment. Reordered, it's 8." },
      { k: "mc", q: "With 4 KiB pages, what's the page offset of address 0x12345678?", a: ["0x678", "0x12345", "0x5678", "0x78"], why: "The low 12 bits, three hex digits." },
    ] },
    compiler: { title: "Compilers, profiling and memory safety", core: ["s4"], facts: [
      ["LLVM is 'a collection of modular and reusable compiler and toolchain technologies'; its latest release is 23.1.6 (17 November 2026). GCC's current series is 16 (16.2, 7 August 2026).", "llvm.org; gcc.gnu.org"],
      ["LLVM's Kaleidoscope tutorial builds a front end in order: a lexer, a recursive-descent parser that makes an AST, then IR code generation and optimization in SSA form.", "LLVM tutorial"],
      ["Signed overflow is undefined behaviour in C++, so a compiler may turn return x + 1 > x; into return 1;.", "cppreference: undefined behavior"],
      ["Wilson et al.: optimize software only after it works correctly, and use a profiler to find the bottlenecks.", "Wilson et al. 2014, PLOS Biology"],
      ["Linux perf has the subcommands stat, record, report and top. py-spy samples a running Python program without restarting it.", "perf wiki; py-spy"],
      ["AddressSanitizer catches out-of-bounds access, use-after-free and double-free with a typical 2× slowdown. ThreadSanitizer finds data races at about 5–15× slowdown.", "Clang docs"],
      ["About 70% of the vulnerabilities Microsoft assigns a CVE each year were memory-safety issues (MSRC, 2019). That's Microsoft's CVEs, not all CVEs.", "MSRC blog, 16 July 2019"],
      ["CISA and NSA published joint guidance on memory-safe languages on 24 June 2025.", "CISA"],
    ], qs: [
      { k: "mc", q: "Why may a C++ compiler turn x + 1 > x into true?", a: ["Signed overflow is undefined, so it may assume it never happens", "Because x is always small", "It's a compiler bug", "Because ints wrap"], why: "cppreference: UB lets the optimizer assume it never occurs." },
      { k: "mc", q: "What comes first in Kaleidoscope's front end?", a: ["The lexer", "Code generation", "Optimization", "The SSA passes"], why: "Lexer, parser and AST, then IR." },
      { k: "mc", q: "When should you optimize, per Wilson et al.?", a: ["After it works correctly, guided by a profiler", "Before writing any tests", "While writing the first version", "Never"], why: "Make it right, then measure." },
      { k: "mc", q: "Which tool finds data races?", a: ["ThreadSanitizer", "AddressSanitizer", "perf stat", "gofmt"], why: "Clang's TSan." },
      { k: "num", q: "AddressSanitizer's typical slowdown, as a multiple?", ans: 2, tol: 0, unit: "×", why: "Clang's docs: 2×." },
      { k: "mc", q: "The '70% memory safety' figure covers", a: ["Vulnerabilities Microsoft assigns a CVE each year", "All CVEs worldwide", "All bugs in C programs", "Linux kernel bugs"], why: "MSRC's own wording." },
      { k: "mc", q: "GCC's current release series in November 2026?", a: ["16", "14", "15", "13"], why: "GCC 16.2, 7 August 2026." },
    ] },
    lang: { title: "Languages and their rules", core: ["s1", "s2"], facts: [
      ["Integer overflow by language: C++ signed overflow is undefined; Rust panics in debug builds and wraps in release; Go and Java wrap; C# wraps unless the code is checked; Python ints never overflow.", "cppreference; Rust Book; Go spec; Microsoft Learn; Python docs"],
      ["In a Rust release build, a u8 at 255 plus 1 wraps to 0, but relying on that is considered an error. The checked_ and wrapping_ methods say what you mean.", "The Rust Book, 3.2"],
      ["Go's spec says the compiler may not assume x < x + 1 is always true, because integers wrap. Division by zero at run time panics.", "Go spec"],
      ["C++23 is the latest published ISO standard. C++26 failed its first ISO ballot in October 2026 over contracts, and a second ballot is planned.", "isocpp.org; Herb Sutter, 21 November 2026"],
      [".NET 10 is LTS (three years, from 11 November 2025) and .NET 11 is STS (two years, from 10 November 2026). .NET 8 and 9 support ended on 10 November 2026.", ".NET support policy"],
      ["Java 25 (16 September 2025) is the current LTS, after 8, 11, 17 and 21. Feature releases come every six months.", "InfoQ; Oracle"],
      ["Rust 1.100.1 shipped 27 November 2026, and the newest edition, 2024, arrived in Rust 1.85.0. Go 1.27 came out 19 August 2026; each Go release is supported until two newer ones exist.", "Rust blog; Rust edition guide; go.dev"],
      ["Python 3.14's free-threaded build is officially supported but optional (PEP 779), at about 1–8% single-thread cost. PEP 8: 4-space indents, 79-character lines, and is None to compare with None.", "PEP 779; Python docs; PEP 8"],
    ], qs: [
      { k: "mc", q: "Signed integer overflow in C++ is", a: ["Undefined behaviour", "Wrapped around", "A panic", "Saturated at the max"], why: "cppreference." },
      { k: "num", g: "wrap8", q: "Rust, release build: a u8 holds 250 and you add 10 with +. What does it hold?", ans: 4, tol: 0, why: "260 wraps: 260 − 256 = 4. A debug build would panic." },
      { k: "mc", q: "In a Rust debug build, overflowing a u8 with + does what?", a: ["Panics", "Wraps", "Saturates at 255", "Becomes a u16"], why: "The Rust Book, 3.2." },
      { k: "mc", q: "Which language's plain ints never overflow?", a: ["Python", "Java", "Go", "C#"], why: "Python ints have arbitrary precision." },
      { k: "mc", q: "Which Java is the current LTS (November 2026)?", a: ["Java 25", "Java 21", "Java 17", "Java 26"], why: "Java 25, 16 September 2025." },
      { k: "mc", q: "Which .NET is the LTS release still supported in November 2026?", a: [".NET 10", ".NET 11", ".NET 9", ".NET 8"], why: ".NET 11 is STS; .NET 8 and 9 ended 10 November 2026." },
      { k: "mc", q: "Status of C++26 in November 2026?", a: ["It failed its first ISO ballot; a second is planned", "Published by ISO", "Abandoned", "Replaced by C++29"], why: "Herb Sutter's 21 November 2026 report." },
      { k: "mc", q: "PEP 8 says compare with None using", a: ["is None", "== None", "!= 0", "isNone()"], why: "PEP 8: singletons are compared with is." },
      { k: "num", q: "PEP 8's line length limit, in characters?", ans: 79, tol: 0, why: "PEP 8: 79 characters." },
      { k: "mc", q: "In C#, what is unchecked((int)0xFFFFFFFF)?", a: ["−1", "4,294,967,295", "An OverflowException", "0"], why: "All 32 bits set is −1 in two's complement; unchecked wraps without an error." },
    ] },
    num: { title: "Numerical accuracy and algorithms", core: ["s2", "s4"], facts: [
      ["Double precision epsilon, the gap between 1.0 and the next double, is 2^−52 ≈ 2.22 × 10^−16. Some textbooks use unit roundoff, 2^−53, instead; this course uses 2^−52.", "Python docs: sys.float_info"],
      ["Rounding errors add up. The Python docs show six numbers whose exact sum is 8.04 × 10^−13, where plain addition gives −0.0052, with no correct digits. math.fsum gets it right.", SRC.py],
      ["Catastrophic cancellation: 1 − cos(1e−8) returns 0.0 instead of about 5.0 × 10^−17. Rewriting it as 2·sin²(x/2) recovers the answer.", "Computed (report)"],
      ["Order of accuracy: integrating y′ = y to t = 1, halving the step about halves Euler's error but cuts RK4's by about 16. At h = 0.1, Euler gives 2.5937 and RK4 2.71827974, against e = 2.71828183.", "Computed (report); the order facts weren't re-checked this cycle"],
      ["For the oscillator x″ = −x with h = 0.1, explicit Euler multiplies the energy by 1.01 every step, while semi-implicit Euler stays bounded. Game physics and simulation share this lesson.", "Computed (report)"],
      ["Newton's method for √S: x ← (x + S/x) / 2. From x = 1, √2 matches math.sqrt(2) by the fifth step.", "Computed (report)"],
      ["algs4: Dijkstra needs non-negative edge weights and costs E log V. Hash tables are O(1) only with uniform hashing. Heapsort's best case is about n when keys repeat.", SRC.algs4],
      ["Wilson et al.: write programs for people, not computers, and plan for mistakes with assertions and automated tests. ASME V&V 10 defines verification as checking that the code solves its mathematical model accurately.", "Wilson et al. 2014; ASME V&V 10-2006, via NAFEMS"],
    ], qs: [
      { k: "num", g: "eulerexp", q: "Euler's method for y′ = y, y(0) = 1, step h = 0.5, to t = 1. What y does it give?", ans: 2.25, tol: 0.0005, why: "(1 + 0.5)^2 = 2.25, against e = 2.718." },
      { k: "num", g: "newton", q: "Newton's method for √2 from x = 1. What's the next x?", ans: 1.5, tol: 0.0005, why: "(1 + 2/1) / 2 = 1.5." },
      { k: "num", g: "energy", q: "Explicit Euler on x″ = −x with h = 0.1 multiplies the energy by 1 + h² each step. Starting at 0.5, what is it after 100 steps?", ans: 1.352, tol: 0.003, why: "0.5 × 1.01^100 = 1.352." },
      { k: "mc", q: "Which algorithm needs non-negative edge weights?", a: ["Dijkstra's", "BFS", "DFS", "Bellman–Ford"], why: "algs4." },
      { k: "mc", q: "In double precision, 1 − cos(1e−8) gives", a: ["0.0", "5.0e−17", "1e−8", "NaN"], why: "cos(1e−8) rounds to exactly 1.0." },
      { k: "mc", q: "To add up many floats accurately in Python, use", a: ["math.fsum", "sum", "a for loop", "round() on each one"], why: "The Python tutorial's example." },
      { k: "mc", q: "Halving the step size cuts RK4's error by about", a: ["16 times", "2 times", "4 times", "Nothing"], why: "Fourth order: 2^4 = 16." },
      { k: "mc", q: "Verification, in ASME V&V 10, checks that", a: ["The code solves the mathematical model accurately", "The model matches the real world", "Users like the software", "The code is fast"], why: "Matching the real world is validation." },
    ] },
    web: { title: "Web and API basics", core: ["s8", "s3"], facts: [
      ["Fielding's REST has six constraints: client-server, stateless, cache, uniform interface, layered system and the optional code-on-demand.", "Fielding's dissertation, ch. 5"],
      ["RFC 3986's example foo://example.com:8042/over/there?name=ferret#nose splits into scheme, authority, path, query and fragment.", "RFC 3986"],
      ["OpenAPI's latest version is 3.2.1 (10 September 2026).", "spec.openapis.org"],
      ["WCAG 2.2 AA contrast is 4.5:1 for normal text and 3:1 for large text and UI parts. Ratio = (L1 + 0.05) / (L2 + 0.05), using relative luminance 0.2126R + 0.7152G + 0.0722B on linearized channels.", "W3C WCAG 2.2"],
      ["#767676 on white is 4.54:1 and passes AA; #777777 is 4.48:1 and fails.", "Worked from WCAG 2.2 (report)"],
      ["WCAG 2.2 SC 2.5.8: targets at least 24 × 24 CSS pixels at AA, with five exceptions. WCAG 2.2 became a Recommendation on 5 October 2023.", "W3C"],
      ["Core Web Vitals count as good at the 75th percentile when LCP ≤ 2.5 s, INP ≤ 200 ms and CLS ≤ 0.1. INP replaced FID on 12 March 2024.", "web.dev"],
      ["A layout shift scores impact fraction × distance fraction. web.dev's example, 0.75 × 0.25 = 0.1875, needs improvement.", "web.dev: CLS"],
    ], qs: [
      { k: "num", g: "contrast", q: "Grey text #767676 on white. Contrast ratio, to 2 decimal places?", ans: 4.54, tol: 0.01, why: "It passes AA's 4.5:1, just." },
      { k: "num", g: "cls", q: "A shift has an impact fraction of 0.75 and a distance fraction of 0.25. Its score?", ans: 0.1875, tol: 0.0005, why: "0.75 × 0.25 = 0.1875." },
      { k: "mc", q: "In foo://example.com:8042/over/there?name=ferret#nose, which part is the query?", a: ["name=ferret", "nose", "/over/there", "example.com:8042"], why: "RFC 3986: the query follows ?, the fragment follows #." },
      { k: "mc", q: "Which REST constraint is optional?", a: ["Code-on-demand", "Stateless", "Cache", "Uniform interface"], why: "Fielding, ch. 5." },
      { k: "num", q: "WCAG 2.2 AA contrast for normal text: what's x in x:1?", ans: 4.5, tol: 0, why: "4.5:1; large text needs 3:1." },
      { k: "mc", q: "Which metric replaced FID in Core Web Vitals?", a: ["INP", "LCP", "CLS", "TTFB"], why: "12 March 2024." },
      { k: "num", q: "Minimum target size at WCAG 2.2 AA, in CSS px per side?", ans: 24, tol: 0, unit: "px", why: "SC 2.5.8." },
      { k: "mc", q: "Good LCP is at most", a: ["2.5 s", "200 ms", "0.1 s", "1 s"], why: "web.dev's threshold." },
    ] },
    data: { title: "Databases and SQL", core: ["s8"], facts: [
      ["A join reads rows from more than one table. A LEFT OUTER JOIN keeps every left-table row and fills in nulls where the right table has no match.", "PostgreSQL docs: joins"],
      ["WHERE picks rows before groups and aggregates are computed; HAVING picks groups afterwards. So WHERE temp_lo = max(temp_lo) is an error.", "PostgreSQL docs: aggregates"],
      ["ACID: atomicity, consistency (data always meets its integrity constraints), isolation and durability.", "PostgreSQL glossary"],
      ["A table has only one primary key. A foreign key makes a column refer to rows in another table.", "PostgreSQL glossary"],
      ["Indexes speed up lookups but slow down writes, so drop the ones nothing uses.", "PostgreSQL docs: indexes"],
      ["Microsoft's normalization article is fine for 1NF to 3NF, but it wrongly calls 4NF 'Boyce-Codd'. BCNF is a stricter 3NF, and 4NF is a separate form.", "Microsoft Learn; error flagged in the report, corrected from standard theory"],
    ], qs: [
      { k: "mc", q: "Keeping only groups whose max(price) is over 100 needs", a: ["HAVING", "WHERE", "ORDER BY", "LIMIT"], why: "WHERE runs before aggregates exist." },
      { k: "mc", q: "A LEFT JOIN row whose right side has no match comes out as", a: ["The left row, with nulls for the right", "No row", "An error", "The right row, with nulls for the left"], why: "PostgreSQL: joins." },
      { k: "mc", q: "The C in ACID means", a: ["Data always meets its integrity constraints", "Concurrency", "Caching", "Compression"], why: "PostgreSQL glossary." },
      { k: "num", q: "How many primary keys can one table have?", ans: 1, tol: 0, why: "Only one, though it can span several columns." },
      { k: "mc", q: "What do indexes cost?", a: ["Slower writes", "Slower reads", "Nothing", "Lost data"], why: "Every write updates every index." },
      { k: "mc", q: "Is BCNF the same as 4NF?", a: ["No, BCNF is a stricter 3NF", "Yes", "Yes, in Microsoft's naming", "No, BCNF is 5NF"], why: "The Microsoft article gets this wrong." },
    ] },
    platform: { title: "Mobile and desktop platforms", core: ["s3", "s8"], facts: [
      ["Android has been Kotlin-first since 2019, and Jetpack Compose is Kotlin-only.", "Android Developers"],
      ["Xcode 27 is Apple's current IDE. Apple reviews 50% of submissions in under 24 hours and 90% in under 48; '90% in 24 hours' is a myth.", "Apple Developer"],
      ["Common App Store rejections include crashes (guideline 2.1) and a missing privacy policy (5.1).", "Apple App Review"],
      ["WinUI 3 ships in the Windows App SDK, for C# or C++ with XAML.", "Microsoft Learn"],
      ["Electron bundles Chromium and Node.js. Tauri uses the system's own web view and can build apps under 600 KB. Qt is at 6.12.", "electronjs.org; tauri.app; doc.qt.io"],
    ], qs: [
      { k: "mc", q: "Since when has Android been Kotlin-first?", a: ["2019", "2017", "2021", "2014"], why: "Android Developers." },
      { k: "mc", q: "What share of App Store submissions does Apple review in under 24 hours?", a: ["50%", "90%", "100%", "25%"], why: "50% in 24 h, 90% in 48 h." },
      { k: "mc", q: "An app crashes in review. Which guideline does it break?", a: ["2.1", "5.1", "4.0", "1.1"], why: "2.1 covers app completeness, crashes included." },
      { k: "mc", q: "What does Tauri draw its UI with?", a: ["The operating system's web view", "A bundled Chromium", "Qt widgets", "WinUI 3"], why: "That's why its apps can be so small." },
      { k: "mc", q: "Which framework bundles Chromium and Node.js?", a: ["Electron", "Tauri", "WinUI 3", "Jetpack Compose"], why: "electronjs.org." },
      { k: "mc", q: "Jetpack Compose is for", a: ["Kotlin only", "Java and Kotlin", "Any JVM language", "C++"], why: "Android Developers." },
    ] },
    arch: { title: "Software architecture", core: ["s4", "s8"], facts: [
      ["Microsoft's guide: separation of concerns is the key reason for using layers. The classic N-layer app runs UI, then business logic, then data access.", "Microsoft Learn: architectural principles"],
      ["The same guide: duplication is always preferable to coupling to the wrong abstraction, and a monolith can be the better start while the boundaries are unclear.", "Microsoft Learn"],
      ["Lewis and Fowler (2014) list nine characteristics of microservices.", "martinfowler.com: Microservices"],
      ["The Gang of Four book has 23 patterns: 5 creational, 7 structural and 11 behavioural. SOLID dates to Robert Martin, 2000.", "Wikipedia: Design Patterns; SOLID"],
      ["Brewer wrote in 2012 that CAP's '2 of 3' framing was always misleading.", "InfoQ: CAP twelve years later"],
    ], qs: [
      { k: "num", q: "How many behavioural patterns are in the Gang of Four book?", ans: 11, tol: 0, why: "5 creational, 7 structural, 11 behavioural." },
      { k: "num", q: "How many patterns in the Gang of Four book in total?", ans: 23, tol: 0, why: "5 + 7 + 11 = 23." },
      { k: "mc", q: "The key reason for layers, per Microsoft?", a: ["Separation of concerns", "Speed", "Smaller binaries", "Fewer tests"], why: "Microsoft Learn." },
      { k: "mc", q: "The boundaries between parts are still unclear. Microsoft's advice?", a: ["A monolith can be the better start", "Start with microservices", "Split by database table", "Wait until the design is final"], why: "Microsoft Learn: common architectures." },
      { k: "mc", q: "What did Brewer say of CAP's '2 of 3' rule in 2012?", a: ["It was always misleading", "It's a hard law", "It only applies to SQL", "ACID replaced it"], why: "InfoQ, 2012." },
      { k: "mc", q: "Microsoft's guide prefers duplication to", a: ["Coupling to the wrong abstraction", "Comments", "Tests", "Layers"], why: "Microsoft Learn: architectural principles." },
    ] },
    test: { title: "Testing in depth", core: ["s4"], facts: [
      ["ISTQB CTFL v4.0.1 lists seven testing principles and five test levels, and uses the ISO/IEC 25010 quality characteristics.", SRC.istqb],
      ["ISTQB's boundary-value white paper: for a login of 6 to 15 characters, 2-value BVA tests 0, 5, 6, 15 and 16. 3-value BVA tests 10 values, not simply three times as many.", "ISTQB BVA white paper"],
      ["Playwright drives Chromium, WebKit and Firefox. Selenium WebDriver is a W3C Recommendation and controls the browser from outside; Cypress runs in the same run loop as the app.", "playwright.dev; selenium.dev; docs.cypress.io"],
      ["pytest finds test_*.py files and rewrites plain assert statements so failures explain themselves. JUnit 6.1.3 needs Java 17 or later.", "docs.pytest.org; docs.junit.org"],
      ["For flaky tests, pytest suggests pytest.approx for floats, random test order to find hidden dependencies, and quarantining a flaky test while it's fixed.", "pytest docs: flaky tests"],
    ], qs: [
      { k: "mc", g: "bvaDown", q: "A valid range is 6 to 15. In 2-value BVA, which value tests just below it?", a: ["5", "6", "7", "16"], why: "The edge, 6, and the first invalid value, 5." },
      { k: "num", q: "How many test levels does ISTQB CTFL v4.0.1 name?", ans: 5, tol: 0, why: "ISTQB CTFL v4.0.1." },
      { k: "num", q: "How many testing principles does ISTQB list?", ans: 7, tol: 0, why: "ISTQB CTFL v4.0.1." },
      { k: "mc", q: "Which tool runs in the same run loop as your app?", a: ["Cypress", "Selenium WebDriver", "Playwright", "JUnit"], why: "docs.cypress.io." },
      { k: "mc", q: "JUnit 6.1.3 needs at least", a: ["Java 17", "Java 8", "Java 11", "Java 25"], why: "docs.junit.org." },
      { k: "mc", q: "Which file does pytest pick up as tests by default?", a: ["test_login.py", "login.py", "login_spec.js", "TestLogin.txt"], why: "pytest collects test_*.py." },
      { k: "mc", q: "A check on 0.1 + 0.2 == 0.3 fails. pytest's fix?", a: ["pytest.approx", "Retry until it passes", "Delete the test", "Mark it as skipped forever"], why: "pytest docs: flaky tests." },
    ] },
    sre: { title: "Reliability and DevOps", core: ["s8"], facts: [
      ["SRE is 'what happens when you ask a software engineer to design an operations team'. An SLI measures a service, an SLO is a target for it, and an SLA is a contract with consequences.", SRC.sre],
      ["The four golden signals: latency, traffic, errors and saturation.", "Google SRE book: monitoring"],
      ["Allowed downtime = (1 − SLO) × period. 99.99% allows 52.56 minutes a year; over 30 days, 99.9% allows 43.2 minutes.", "Google SRE book: Embracing Risk (30-day figure worked from it)"],
      ["2.5 million requests a day at 99.99% allows 250 errors. That allowance is the error budget.", SRC.sre],
      ["Toil should stay under 50% of an SRE's time; Google measured about 33%. Blameless postmortems look for causes without blaming a person or team.", SRC.sre],
      ["DORA now tracks five metrics: change lead time, deployment frequency, failed deployment recovery time, change fail rate and deployment rework rate. The recovery metric was renamed in 2023; rework rate was added in 2024.", "dora.dev"],
      ["Terraform's workflow is write, plan, apply. Ansible is agentless, works over SSH and writes playbooks in YAML.", "HashiCorp; Ansible docs"],
      ["Docker: a container is an ordinary process that runs in isolation and shares the host kernel. In Kubernetes, a Pod is the smallest deployable unit; Deployments default to maxSurge and maxUnavailable of 25%, and Services to ClusterIP.", "Docker docs; Kubernetes docs"],
    ], qs: [
      { k: "num", g: "downtime", q: "SLO 99.9% over 30 days. Allowed downtime, in minutes?", ans: 43.2, tol: 0.01, unit: "min", why: "0.001 × 43,200 min = 43.2." },
      { k: "num", g: "errbudget", q: "2,500,000 requests a day at a 99.99% SLO. How many may fail?", ans: 250, tol: 0, why: "2,500,000 × 0.0001 = 250." },
      { k: "num", g: "cfr", q: "3 of 60 deployments fail. Change fail rate, in %?", ans: 5, tol: 0.01, unit: "%", why: "3 / 60 = 5%." },
      { k: "mc", q: "Which is not a golden signal?", a: ["Cost", "Latency", "Saturation", "Traffic"], why: "Latency, traffic, errors, saturation." },
      { k: "mc", q: "An SLA differs from an SLO because it", a: ["Is a contract with consequences", "Is stricter", "Is only internal", "Measures latency only"], why: "SRE book." },
      { k: "num", q: "Kubernetes Deployment default maxUnavailable, in %?", ans: 25, tol: 0, unit: "%", why: "Kubernetes docs." },
      { k: "mc", q: "The default Kubernetes Service type?", a: ["ClusterIP", "NodePort", "LoadBalancer", "ExternalName"], why: "Kubernetes docs." },
      { k: "mc", q: "What replaced DORA's 'time to restore'?", a: ["Failed deployment recovery time", "Mean time between failures", "Deployment rework rate", "Change lead time"], why: "Renamed in 2023." },
      { k: "num", q: "Most of an SRE's time that toil should take, in %?", ans: 50, tol: 0, unit: "%", why: "Below 50%; Google measured about 33%." },
    ] },
    cloud: { title: "Cloud computing", core: ["s8"], facts: [
      ["NIST SP 800-145 defines cloud computing by five essential characteristics, three service models and four deployment models.", "NIST SP 800-145"],
      ["Shared responsibility: AWS secures the infrastructure that runs its services; customers configure security groups, manage their data and encryption, and patch guest operating systems.", "AWS"],
      ["Azure: the customer always keeps data, endpoints, accounts and access management, and owns the OS in IaaS but not in PaaS or SaaS.", "Microsoft Learn"],
      ["Every AWS Region has at least three Availability Zones. The Well-Architected Framework has six pillars, one of them Sustainability.", "AWS"],
      ["For cost sums, use made-up prices and say so: $0.10 an hour × 720 hours = $72 a month.", "Report: placeholder prices only"],
    ], qs: [
      { k: "num", q: "How many service models does NIST SP 800-145 define?", ans: 3, tol: 0, why: "IaaS, PaaS and SaaS." },
      { k: "num", q: "How many pillars does AWS Well-Architected have?", ans: 6, tol: 0, why: "Including Sustainability." },
      { k: "mc", q: "In IaaS, who patches the guest OS?", a: ["The customer", "The cloud provider", "Nobody", "The hypervisor"], why: "AWS shared responsibility." },
      { k: "mc", q: "In SaaS, who always keeps responsibility for data and accounts?", a: ["The customer", "The provider", "Each half", "Nobody"], why: "Microsoft Learn." },
      { k: "num", q: "Fewest Availability Zones in an AWS Region?", ans: 3, tol: 0, why: "AWS: a minimum of three." },
      { k: "num", g: "cloudcost", q: "A made-up price of $0.10 an hour, for 720 hours. Cost in $?", ans: 72, tol: 0.01, unit: "$", why: "0.10 × 720 = $72." },
    ] },
    sec: { title: "Security engineering", core: ["s3", "s8"], facts: [
      ["OWASP Top 10:2025, A04 to A10: Cryptographic Failures, Injection, Insecure Design, Authentication Failures, Software or Data Integrity Failures, Security Logging and Alerting Failures, and Mishandling of Exceptional Conditions (new).", "OWASP Top 10:2025"],
      ["CVSS v4.0 bands: Low 0.1–3.9, Medium 4.0–6.9, High 7.0–8.9, Critical 9.0–10.0. Log4Shell scores 10.0.", "FIRST CVSS v4.0; NVD"],
      ["OWASP password storage: Argon2id with 19 MiB of memory, 2 iterations and 1 thread; or bcrypt at work factor 10 or more, which only reads 72 bytes of input; or PBKDF2-HMAC-SHA256 at 600,000 iterations.", "OWASP Password Storage Cheat Sheet"],
      ["NIST 800-63B-4: allow passwords of at least 64 characters, and salt them with at least 32 bits before hashing.", "NIST SP 800-63B-4"],
      ["SHA-256 gives 256 bits from 512-bit blocks. AES uses 128-bit blocks with 128-, 192- or 256-bit keys. TLS 1.3 is now RFC 9846 (July 2026), which replaces RFC 8446.", "FIPS 180-4; FIPS 197; RFC 9846"],
      ["XSS defenses: framework protections, output encoding and HTML sanitizing. A Content Security Policy is an extra layer, not the main defense.", "OWASP XSS Prevention Cheat Sheet"],
      ["NIST CSF 2.0 (26 February 2024) added Govern, making six functions.", "NIST"],
      ["Length beats symbols: there are 26^8 ≈ 2.09 × 10^11 lowercase passwords of 8 letters, but 26^15 ≈ 1.68 × 10^21 of 15.", "Worked from keyspace (report)"],
    ], qs: [
      { k: "mc", g: "cvss", q: "A CVSS v4.0 score of 7.5 is which severity?", a: ["High", "Critical", "Medium", "Low"], why: "High is 7.0–8.9." },
      { k: "num", q: "bcrypt only reads how many bytes of input?", ans: 72, tol: 0, unit: "bytes", why: "OWASP Password Storage Cheat Sheet." },
      { k: "mc", q: "Which RFC specifies TLS 1.3 as of November 2026?", a: ["RFC 9846", "RFC 8446", "RFC 5246", "RFC 9110"], why: "RFC 9846 (July 2026) obsoletes 8446." },
      { k: "mc", q: "The main defense against XSS?", a: ["Output encoding, with framework protections", "A Content Security Policy alone", "Hiding the source code", "HTTPS"], why: "OWASP: CSP is an extra layer only." },
      { k: "num", q: "How many functions does NIST CSF 2.0 have?", ans: 6, tol: 0, why: "Govern was added to the five." },
      { k: "num", q: "PBKDF2-HMAC-SHA256 iterations OWASP recommends?", ans: 600000, tol: 0, why: "OWASP Password Storage Cheat Sheet." },
      { k: "num", q: "AES block size, in bits?", ans: 128, tol: 0, unit: "bits", why: "FIPS 197." },
      { k: "mc", q: "Which OWASP Top 10:2025 entry is new and covers error handling?", a: ["A10 Mishandling of Exceptional Conditions", "A05 Injection", "A01 Broken Access Control", "A04 Cryptographic Failures"], why: "A03 and A10 are new in 2025." },
    ] },
    re: { title: "Reverse engineering and disclosure", core: ["s1", "s3"], facts: [
      ["On 19 May 2022 the US Justice Department said good-faith security research shouldn't be charged under the CFAA. That's charging policy, not a legal right.", "US Department of Justice"],
      ["Google Project Zero now uses 'Full 90': details go public on day 90 whether or not a fix exists, or after 7 days for bugs exploited in the wild. It plans 60 days from 2 February 2027 and 30 from 3 January 2028.", "Project Zero disclosure policy"],
      ["EU Directive 2009/24/EC Art. 6 allows decompiling only for interoperability: you need the right to use the copy, the information mustn't be readily available already, you keep to the parts needed, and you can't use it to build a substantially similar program.", "Directive 2009/24/EC, Art. 6"],
      ["US 17 U.S.C. §1201 has exceptions for reverse engineering (f), encryption research (g) and security testing (j). Its exemptions are renewed every three years; the latest rule is from 28 October 2024. None of this is legal advice.", "Cornell LII; copyright.gov"],
      ["Ghidra is the NSA's Apache-2.0 software reverse engineering framework. Its 'SRE' means software reverse engineering, not site reliability.", "Ghidra on GitHub"],
      ["File signatures: ELF starts 0x7F 'E' 'L' 'F'. A PE file has 'PE\\0\\0' at the offset stored at 0x3c. Mach-O uses 0xfeedface (32-bit) and 0xfeedfacf (64-bit).", "elf(5); Microsoft Learn: PE format; xnu loader.h"],
      ["Microsoft x64 passes the first four integer arguments in RCX, RDX, R8 and R9, and the caller reserves 32 bytes of shadow space for them.", "Microsoft Learn: x64 calling convention"],
    ], qs: [
      { k: "mc", q: "Project Zero's disclosure policy in November 2026?", a: ["Full 90: public on day 90, patched or not", "90 days plus a 30-day patch window", "Never public", "30 days"], why: "The 30-day grace period is gone." },
      { k: "mc", q: "Which bytes start an ELF file?", a: ["0x7F 'E' 'L' 'F'", "0xfeedface", "'PE\\0\\0'", "0xCAFEBABE"], why: "elf(5)." },
      { k: "mc", q: "First integer argument register on Microsoft x64?", a: ["RCX", "RDI", "RAX", "RSP"], why: "RCX, RDX, R8, R9. RDI is first on System V." },
      { k: "num", q: "Bytes of shadow space the caller reserves on Microsoft x64?", ans: 32, tol: 0, unit: "bytes", why: "Four 8-byte slots." },
      { k: "mc", q: "EU law lets you decompile a program for", a: ["Interoperability, under strict conditions", "Any reason, if you bought it", "Building a similar program", "Nothing, ever"], why: "Directive 2009/24/EC, Art. 6." },
      { k: "num", q: "Days Project Zero waits for bugs exploited in the wild?", ans: 7, tol: 0, unit: "days", why: "Project Zero policy." },
      { k: "mc", q: "In Ghidra's description, 'SRE' stands for", a: ["Software reverse engineering", "Site reliability engineering", "Secure runtime environment", "System recovery engine"], why: "The acronym clashes with SRE in ops." },
    ] },
    ml: { title: "Machine learning", core: ["s2", "s4"], facts: [
      ["Precision = TP / (TP + FP); recall = TP / (TP + FN); F1 = 2TP / (2TP + FP + FN).", "Google ML Crash Course"],
      ["With TP 40, FP 10, FN 20 and TN 930: accuracy 0.97, precision 0.80, recall 0.667, F1 0.727. Always guessing 'negative' would still score 94% accuracy, with zero recall.", "Worked from the formulas (report)"],
      ["Gradient descent steps against the slope. On L = (w − 3)² with learning rate 0.1, w goes 0 → 0.6 → 1.08 → 1.464. At rate 1.0 it bounces forever.", "Google MLCC (example worked from it)"],
      ["MSE of predictions [2, 4, 6] against [3, 4, 8] is 5/3. Log loss punishes confident mistakes: −ln 0.9 = 0.105, but −ln 0.1 = 2.303.", "scikit-learn docs (examples computed)"],
      ["scikit-learn's train_test_split defaults to test_size=None, which becomes 0.25 only when train_size is also unset.", "scikit-learn docs"],
      ["Leakage gives overly optimistic scores. scikit-learn's own example reaches 0.76 accuracy on random targets, because feature selection was fitted before the split.", "scikit-learn: common pitfalls"],
      ["The base Transformer has 6 layers, d_model 512, 8 heads with d_k 64, and a 2048-wide feed-forward layer. Attention scales by 1/√64 = 1/8.", "Vaswani et al., arXiv 1706.03762"],
      ["Google's MLOps levels run from 0 (manual) to 2 (CI/CD pipeline automation). Continuous training is unique to ML.", "Google Cloud architecture docs"],
    ], qs: [
      { k: "num", g: "confusion", q: "TP 40, FP 10, FN 20, TN 930. Precision?", ans: 0.8, tol: 0.002, why: "40 / 50 = 0.8." },
      { k: "num", g: "gd", q: "L = (w − 3)², learning rate 0.1, w starts at 0. What's w after 1 step?", ans: 0.6, tol: 0.001, why: "The gradient is 2(w − 3) = −6, so w = 0 − 0.1 × −6 = 0.6." },
      { k: "num", g: "mse", q: "True values [3, 4, 8], predictions [2, 4, 6]. MSE?", ans: 1.6667, tol: 0.001, why: "(1 + 0 + 4) / 3 = 1.667." },
      { k: "num", g: "logloss", q: "The model gave the true class probability 0.9. Log loss for this example?", ans: 0.105, tol: 0.002, why: "−ln 0.9 = 0.105." },
      { k: "mc", q: "A model always predicts 'negative' on a set that's 94% negative. Its recall?", a: ["0", "0.94", "1", "0.5"], why: "It never finds a positive." },
      { k: "mc", q: "Fitting a feature selector on all the data before splitting causes", a: ["Leakage, and scores that look too good", "Underfitting", "Slower training only", "Nothing"], why: "scikit-learn: common pitfalls." },
      { k: "num", q: "How many attention heads in the base Transformer?", ans: 8, tol: 0, why: "Vaswani et al." },
      { k: "mc", q: "train_test_split's test_size default?", a: ["None, which means 0.25 when train_size is unset too", "0.25", "0.2", "0.5"], why: "scikit-learn docs." },
    ] },
    ai: { title: "AI applications and governance", core: ["s3", "s8"], facts: [
      ["OWASP Top 10 for LLM Applications 2026: 1 Prompt Injection, 2 Sensitive Information Disclosure, 3 Excessive Agency, 4 Supply Chain, 5 Data and Model Poisoning, 6 Unbounded Consumption, 7 Misinformation, 8 Hidden Context Exposure, 9 Vector and Embedding Weaknesses, 10 Improper Output Handling.", "OWASP GenAI"],
      ["Treat model output as untrusted input: the same habit as SQL parameters and HTML encoding.", "Report, from the OWASP LLM Top 10"],
      ["RAG pairs a text generator with a dense vector index of documents it retrieves from; the original paper used Wikipedia.", "Lewis et al., arXiv 2005.11401"],
      ["The Prompt Report surveys prompting and lists 58 text prompting techniques.", "arXiv 2406.06608"],
      ["Token cost = tokens / 10^6 × price per million. At made-up prices of $3 in and $15 out, 2,000 tokens in plus 500 out costs $0.0135 a call.", "Worked with placeholder prices (report)"],
      ["NIST AI RMF 1.0 (26 January 2023) has four functions: Govern, Map, Measure and Manage. It's being revised.", "NIST"],
      ["The EU AI Act bans nine practices. After the AI Omnibus (in force 27 July 2026), most high-risk rules apply from 2 December 2027, and those for AI in regulated products from 2 August 2028.", "European Commission"],
      ["Re-run evaluations on every prompt or model change, like regression tests. That's common practice, not a written rule.", "Report (inferred practice)"],
    ], qs: [
      { k: "num", g: "tokens", q: "2,000 tokens in and 500 out, at made-up prices of $3 and $15 per million. Cost of one call, in $?", ans: 0.0135, tol: 0.00001, unit: "$", why: "2000 × 3 / 10^6 + 500 × 15 / 10^6 = 0.006 + 0.0075 = $0.0135." },
      { k: "mc", q: "What is #1 in the OWASP LLM Top 10 2026?", a: ["Prompt Injection", "Excessive Agency", "Supply Chain", "Misinformation"], why: "OWASP GenAI." },
      { k: "num", q: "Where does Excessive Agency rank in the 2026 list?", ans: 3, tol: 0, why: "It moved up to #3." },
      { k: "mc", q: "After the AI Omnibus, from when do most EU AI Act high-risk rules apply?", a: ["2 December 2027", "2 August 2026", "2 August 2028", "1 January 2027"], why: "2 August 2028 is for AI in regulated products." },
      { k: "mc", q: "NIST AI RMF's four functions?", a: ["Govern, Map, Measure, Manage", "Plan, Do, Check, Act", "Identify, Protect, Detect, Respond", "Design, Build, Test, Ship"], why: "NIST AI RMF 1.0." },
      { k: "mc", q: "How should an app treat text an LLM returns?", a: ["As untrusted input", "As trusted code", "As already sanitized", "As the user's consent"], why: "Improper Output Handling is on the OWASP list." },
      { k: "num", q: "How many practices does the EU AI Act ban?", ans: 9, tol: 0, why: "The Commission's current list." },
    ] },
  };

  // ---------- occupations ----------
  // US codes. Nearly every title maps to 15-1252.00 by inference; the basis says how.
  const OCC = {
    "15-1252.00": "Software Developers", "15-1253.00": "Software Quality Assurance Analysts and Testers", "15-1254.00": "Web Developers",
    "15-1221.00": "Computer and Information Research Scientists", "15-1243.00": "Database Architects", "15-1299.05": "Information Security Engineers",
    "15-1299.08": "Computer Systems Engineers/Architects", "15-1212.00": "Information Security Analysts", "15-2051.00": "Data Scientists",
  };
  const PAY = {
    "15-1252.00": "BLS: median pay $135,980 (May 2025), 10% growth projected for 2025–35",
    "15-1253.00": "BLS: QA analysts and testers earn a median $104,300 (May 2025), +6% projected",
    "15-1254.00": "BLS: web developers earn a median $92,650 (May 2025), +4% projected",
    "15-1243.00": "BLS: database architects earn a median $139,500 (May 2025), +9% projected",
    "15-1221.00": "BLS: research scientists earn a median $140,300 (May 2025), +22% projected",
    "15-1212.00": "BLS: information security analysts earn a median $129,180 (May 2025), +21% projected",
    "15-1299.05": "BLS reports this work under information security analysts: median $129,180 (May 2025), +21% projected",
    "15-2051.00": "BLS: data scientists earn a median $120,230 (May 2025), +35% projected",
  };
  const I = "I";
  // [name, code, basis, evidence (S sourced duties, I inferred), day to day, tools, safety, branches, own question, duty source]
  const ROLES = [
    ["Software Engineer", "15-1252.00", "a reported title under it", "S", "Analysing user needs, then designing, testing and documenting software, and changing it to fix errors or improve its performance", "Git, JUnit, SonarQube and Maven", "code review plus a self-testing CI build", ["arch", "test", "web"],
      { k: "mc", q: "Which pair does a Software Engineer lean on to keep the main branch working?", a: ["Code review and a self-testing CI build", "Long release cycles and manual merges", "Testing only before launch", "Rebasing shared branches"], why: "Fowler: merge daily into a build that tests itself." }, "O*NET 15-1252.00"],
    ["Software Developer", "15-1252.00", "the exact occupation", "S", "Turning user needs into working software: designing it, writing and testing it, documenting it and fixing it", "Git, Spring and React", "SemVer releases, with coverage used to find untested code", ["web", "test", "arch"],
      { k: "mc", q: "A Software Developer's team hits 100% coverage. What does Fowler say?", a: ["Be suspicious: coverage finds untested code, it isn't a quality score", "The code is now bug-free", "Raise it to 110%", "Stop writing tests"], why: "Fowler expects the upper 80s or 90s." }, "O*NET 15-1252.00"],
    ["Application Developer", "15-1252.00", "a reported title under it", "S", "Building applications for people to use, such as games, per BLS", "React, Spring Boot and Redis", "the OWASP Top 10:2025", ["web", "platform", "sec"],
      { k: "mc", q: "An Application Developer checks a login flow against which list?", a: ["The OWASP Top 10:2025", "The Gang of Four patterns", "DORA's metrics", "PEP 8"], why: "A07 Authentication Failures and A01 Broken Access Control both apply." }, "BLS; O*NET 15-1252.00"],
    ["Systems Programmer", "15-1252.00", "inferred; no code of its own", I, "Writing C, C++ or Rust close to the operating system: system calls, memory and concurrency", "GCC 16, LLVM 23 and perf", "AddressSanitizer, UBSan and ThreadSanitizer, and taking locks in one order", ["sys", "compiler", "lang"],
      { k: "mc", q: "Two threads deadlock taking locks A and B. A Systems Programmer's fix?", a: ["Take the locks in one fixed order everywhere", "Add a third lock", "Sleep between locks", "Use more threads"], why: "OSTEP: a total order on lock acquisition breaks circular wait." }],
    ["Systems Software Engineer", "15-1252.00", "inferred; 15-1299.08 also fits", I, "Runtimes, drivers, and storage and network stacks", "Bash, Wireshark and perf", "sanitizers and fuzzing", ["sys", "compiler", "sec"],
      { k: "mc", q: "A Systems Software Engineer wants to catch use-after-free in testing. Which tool?", a: ["AddressSanitizer", "ThreadSanitizer", "Wireshark", "gofmt"], why: "ASan catches out-of-bounds, use-after-free and double-free." }],
    ["Backend Developer", "15-1254.00", "the BLS back-end specialty of web developers", "S", "The overall technical construction of a site or service, per BLS", "PostgreSQL, Kafka and Spring", "parameterized queries and ACID transactions", ["web", "data", "sec"],
      { k: "mc", q: "A Backend Developer builds a search on user input. How should the SQL take it?", a: ["As a parameter in a parameterized query", "Pasted into the SQL string", "Escaped by hand", "Base64-encoded"], why: "OWASP's first defense against injection." }, "BLS: web developers"],
    ["Frontend Developer", "15-1254.00", "the BLS front-end specialty of web developers", "S", "The look and layout of a site, and the apps built into it, per BLS", "React, TypeScript and Vue.js", "WCAG 2.2 AA, output encoding and Core Web Vitals", ["web", "sec", "test"],
      { k: "mc", q: "A Frontend Developer's grey text is #777777 on white. Does it pass WCAG AA for body text?", a: ["No, 4.48:1 is under 4.5:1", "Yes, it's grey", "Yes, anything above 3:1 passes", "Only on mobile"], why: "#767676 is the lightest grey that passes on white." }, "BLS: web developers"],
    ["Full-Stack Developer", "15-1254.00", "no code of its own; BLS doesn't define the title", I, "Both the front end and the back end of one product", "React, TypeScript, PostgreSQL and a server framework", "both sides' rules: WCAG and output encoding in front, parameterized queries behind", ["web", "data", "sec"],
      { k: "mc", q: "A Full-Stack Developer shows a user's comment on a page. What stops XSS?", a: ["Output encoding, with the framework's protections", "A CSP alone", "Storing it in PostgreSQL", "HTTPS"], why: "OWASP: CSP is an extra layer, not the main defense." }],
    ["Desktop Application Developer", "15-1252.00", "inferred; no code of its own", I, "Building installed apps for Windows, macOS or Linux", "WinUI 3, Electron, Tauri and Qt 6.12", "asking for only the permissions the app needs", ["platform", "web", "test"],
      { k: "mc", q: "A Desktop Application Developer needs a tiny installer with a web UI. Which framework fits?", a: ["Tauri, using the system web view", "Electron, bundling Chromium", "WinUI 3 only", "Jetpack Compose"], why: "Tauri apps can be under 600 KB." }],
    ["Mobile Application Developer", "15-1252.00", "inferred; O*NET lists iOS and Android tools under it", I, "Building apps for Android and iOS and shipping them through the stores", "Kotlin with Android Studio, and Xcode 27", "App Review guidelines 2.1 (crashes) and 5.1 (privacy)", ["platform", "web", "sec"],
      { k: "mc", q: "A Mobile Application Developer's app has no privacy policy. Which App Review guideline will flag it?", a: ["5.1", "2.1", "4.0", "1.1"], why: "Missing privacy policies fall under 5.1." }],
    ["Game Developer", "15-1252.00", "inferred; 15-1255.01 is game design, not programming", I, "Programming gameplay, UI and game AI inside an engine", "Unity with C#, Unreal with C++, Godot and Perforce", "XAG 118 flash testing and the frame budget", ["game", "math3d", "gamesafe"],
      { k: "mc", q: "A Game Developer's explosion flashes 5 times a second. What does XAG 118 prefer?", a: ["Change the effect to 3 flashes a second or fewer", "Add a warning screen", "Ship it, warnings aren't needed", "Only test it on one TV"], why: "Remove triggers rather than warn." }],
    ["Game Engine Programmer", "15-1252.00", "inferred; no code of its own", I, "Engine systems: memory, job scheduling, physics and asset streaming", "C++, PIX and Git LFS", "a fixed physics timestep and profiling", ["game", "sys", "math3d"],
      { k: "mc", q: "A Game Engine Programmer sees physics change with frame rate. The fix?", a: ["A fixed timestep with an accumulator", "Multiply forces by fps", "Lock the game to 30 fps", "Run physics on the GPU"], why: "Fix Your Timestep!" }],
    ["Graphics Programmer", "15-1252.00", "inferred; no code of its own", I, "Writing shaders, lighting and post-processing", "HLSL, GLSL or Slang compiled to SPIR-V, and RenderDoc", "lighting in linear space, checked with GPU captures", ["render", "math3d", "game"],
      { k: "mc", q: "A Graphics Programmer's lighting looks too dark and harsh. Likely cause?", a: ["Lighting done in sRGB instead of linear space", "Too many mipmaps", "Using HLSL", "Unity's coordinate system"], why: "Do lighting in linear space and convert once at the end." }],
    ["Rendering Engineer", "15-1252.00", "inferred; no code of its own", I, "The render pipeline and the GPU's frame time", "D3D12, Vulkan, Metal and Nsight", "a GPU budget for each frame", ["render", "math3d", "compiler"],
      { k: "mc", q: "A Rendering Engineer has 16.67 ms a frame. What sets that number?", a: ["A 60 fps target: 1000 / 60", "The GPU's clock speed", "The monitor size", "The number of draw calls"], why: "Frame budget = 1000 / fps." }],
    ["Computer Graphics Engineer", "15-1252.00", "inferred; no code of its own", I, "Graphics work at GPU makers and in CAD and visual effects, as well as games", "WebGPU and WGSL, and Vulkan", "flash thresholds for anything shown on screen", ["render", "math3d", "gamesafe"],
      { k: "mc", q: "A Computer Graphics Engineer targets WebGPU. Which shading language?", a: ["WGSL", "HLSL", "SPIR-V", "MSL"], why: "WGSL is WebGPU's language." }],
    ["Simulation Software Engineer", "15-1252.00", "inferred; 15-1221.00 also fits", I, "Numerical integrators, verification and validation, and high-performance computing", "NumPy, SciPy and C++", "ASME V&V and integrators that keep energy bounded", ["num", "game", "sys"],
      { k: "mc", q: "A Simulation Software Engineer's orbit gains energy every step. Better choice?", a: ["Semi-implicit (symplectic) Euler", "Explicit Euler with a bigger step", "Float instead of double", "Fewer steps"], why: "Explicit Euler multiplies the oscillator's energy each step." }],
    ["Scientific Software Developer", "15-1221.00", "the reported title Scientific Programmer Analyst", "S", "Building mathematical models that computers can solve", "NumPy, SciPy and Git", "Wilson et al.'s practices for scientific computing", ["num", "test", "lang"],
      { k: "mc", q: "Wilson et al.'s first practice for a Scientific Software Developer?", a: ["Write programs for people, not computers", "Optimize early", "Avoid version control", "Use one long script"], why: "Wilson et al. 2014." }, "O*NET 15-1221.00"],
    ["Numerical Software Engineer", "15-1221.00", "inferred; 15-1252.00 also fits", I, "Floating-point accuracy and linear algebra libraries", "NumPy, and BLAS and LAPACK (not re-checked this cycle)", "accurate summation such as fsum, and tolerance comparisons", ["num", "lang", "sys"],
      { k: "mc", q: "A Numerical Software Engineer sees 1 − cos(x) return 0 for tiny x. The fix?", a: ["Rewrite it as 2·sin²(x/2)", "Use more print statements", "Round the answer", "Switch to integers"], why: "That removes the catastrophic cancellation." }],
    ["Algorithm Engineer", "15-1252.00", "inferred; 15-1221.00 also fits", I, "Data structures, complexity and benchmarks", "Benchmark harnesses", "stating an algorithm's assumptions, such as non-negative weights or uniform hashing", ["num", "compiler", "test"],
      { k: "mc", q: "An Algorithm Engineer's graph has negative edge weights. Which is ruled out?", a: ["Dijkstra's algorithm", "Bellman–Ford", "BFS on an unweighted copy", "DFS"], why: "Dijkstra needs non-negative weights." }],
    ["C++ Developer", "15-1252.00", "inferred; no code of its own", I, "Writing and maintaining C++ code", "GCC 16, Clang and clang-tidy", "avoiding undefined behaviour, and running sanitizers", ["lang", "sys", "compiler"],
      { k: "mc", q: "A C++ Developer writes if (x + 1 > x) to detect overflow. Problem?", a: ["Signed overflow is UB, so the compiler may delete the check", "Nothing, it works", "It only fails on Windows", "It's too slow"], why: "cppreference: it may compile to return 1." }],
    ["C# Developer", "15-1252.00", "inferred; no code of its own", I, "Writing and maintaining C# code on .NET", ".NET 10 LTS and Roslyn analyzers", "checked arithmetic where overflow matters", ["lang", "web", "game"],
      { k: "mc", q: "A C# Developer wants overflow to throw instead of wrap. What do they use?", a: ["A checked block or expression", "unchecked", "A bigger int", "Nothing, C# always throws"], why: "C# wraps unless the code is checked." }],
    ["Python Developer", "15-1252.00", "inferred; no code of its own", I, "Writing and maintaining Python code", "pytest and py-spy", "PEP 8, and math.isclose for floats", ["lang", "num", "ml"],
      { k: "mc", q: "A Python Developer finds a slow live service. Which tool looks without restarting it?", a: ["py-spy", "pytest", "PEP 8", "pip"], why: "py-spy attaches to a running program." }],
    ["Java Developer", "15-1252.00", "inferred; no code of its own", I, "Writing and maintaining Java code", "JDK 25 LTS, JUnit 6.1.3 and Maven", "overflow awareness, since Java ints wrap silently", ["lang", "web", "test"],
      { k: "mc", q: "A Java Developer moves tests to JUnit 6.1.3. Lowest Java it runs on?", a: ["Java 17", "Java 8", "Java 11", "Java 25"], why: "JUnit 6 needs Java 17+." }],
    ["Rust Developer", "15-1252.00", "inferred; no code of its own", I, "Writing and maintaining Rust code", "Cargo and Clippy", "ownership, and checked_ arithmetic", ["lang", "sys", "sec"],
      { k: "mc", q: "A Rust Developer's u8 counter wraps in release but panicked in debug. Clearest fix?", a: ["Say what's meant with checked_add or wrapping_add", "Only ship debug builds", "Use unsafe", "Ignore it"], why: "Relying on wrapping is considered an error." }],
    ["Go Developer", "15-1252.00", "inferred; no code of its own", I, "Writing and maintaining Go code", "go vet, gofmt and Go 1.27", "native fuzzing and vet checks", ["lang", "sre", "web"],
      { k: "mc", q: "How long is a Go release supported, for a Go Developer planning upgrades?", a: ["Until two newer major releases exist", "Ten years", "One month", "Forever"], why: "go.dev release policy." }],
    ["Database Engineer", "15-1243.00", "reported titles Database Developer and Data Engineer", "S", "Designing and securing databases, backing them up and restoring them, and setting permissions", "SQL Server, DynamoDB, MongoDB and PL/SQL", "ACID transactions, tested backups and least privilege", ["data", "sec", "arch"],
      { k: "mc", q: "A Database Engineer adds an index to every column. The cost?", a: ["Every write gets slower", "Reads get slower", "Nothing", "The primary key disappears"], why: "PostgreSQL: drop indexes nothing uses." }, "O*NET 15-1243.00"],
    ["API Developer", "15-1252.00", "inferred; 15-1254.00 also fits", I, "Designing and building the APIs other programs call", "OpenAPI 3.2.1", "correct method semantics, and 429 when clients send too much", ["web", "sec", "arch"],
      { k: "mc", q: "An API Developer's endpoint may be retried by clients. Which method is safe to repeat?", a: ["PUT, since it's idempotent", "POST", "PATCH", "Any of them"], why: "PATCH is neither safe nor idempotent; PUT is idempotent." }],
    ["Software Architect", "15-1252.00", "a reported title under it", I, "Choosing a system's structure: its layers, services and boundaries", "The research named no tools for this title", "separation of concerns, and starting with a monolith while the boundaries are unclear", ["arch", "cloud", "sec"],
      { k: "mc", q: "A Software Architect isn't sure where service boundaries fall. Microsoft's advice?", a: ["Start with a monolith", "Split into as many services as possible", "Make one service per table", "Skip layers"], why: "Microsoft Learn: common architectures." }],
    ["Software Test Engineer", "15-1253.00", "a reported title under it", "S", "Writing test plans, logging defects, and running regression and negative tests", "JUnit, Selenium and Playwright", "ISTQB equivalence partitions, boundary values and branch coverage", ["test", "web", "sec"],
      { k: "mc", q: "A Software Test Engineer gets a field valid from 1 to 100. Which 2-value BVA set?", a: ["0, 1, 100, 101", "1, 50, 100", "0 and 101 only", "1 to 100, every value"], why: "Each edge and its nearest invalid neighbour." }, "O*NET 15-1253.00"],
    ["QA Automation Engineer", "15-1253.00", "reported titles Automation Tester and QA Engineer", "S", "The same testing duties, done with automated test suites", "Playwright, Cypress, Selenium and pytest", "keeping flaky tests under control", ["test", "web", "sre"],
      { k: "mc", q: "A QA Automation Engineer's suite has a test that fails at random. pytest's advice?", a: ["Quarantine it and fix the cause", "Retry it until it passes", "Delete every test near it", "Run the suite less often"], why: "pytest docs: flaky tests." }, "O*NET 15-1253.00"],
    ["DevOps Engineer", "15-1252.00", "a reported title under it", I, "CI/CD pipelines, infrastructure as code and containers", "Terraform, Ansible, Jenkins, GitLab and Kubernetes", "DORA's five metrics and blameless postmortems", ["sre", "cloud", "sec"],
      { k: "mc", q: "A DevOps Engineer wants to see Terraform's changes before making them. Which step?", a: ["plan", "apply", "destroy", "write"], why: "Write, plan, apply." }],
    ["Site Reliability Engineer", "15-1299.08", "no code of its own; closest by inference", "S", "Setting SLOs, spending error budgets, on-call, and keeping toil under 50%", "OpenTelemetry and Kubernetes", "an error-budget policy for releases", ["sre", "cloud", "sys"],
      { k: "mc", q: "A Site Reliability Engineer's service used its whole error budget this month. Usual response?", a: ["Slow releases and spend time on reliability", "Ship faster to catch up", "Raise the SLO", "Turn off monitoring"], why: "The error budget is what releases spend." }, SRC.sre],
    ["Cloud Engineer", "15-1299.05", "a reported title under it", I, "Building and running services on cloud platforms", "CloudFormation and Terraform", "the shared responsibility model and the Well-Architected Framework", ["cloud", "sre", "sec"],
      { k: "mc", q: "A Cloud Engineer runs VMs (IaaS). Who patches their operating systems?", a: ["The Cloud Engineer's team", "The cloud provider", "Nobody", "The hypervisor"], why: "The customer patches guest OSes." }],
    ["Compiler Engineer", "15-1252.00", "inferred; no code of its own", I, "Front ends, IR passes and back ends", "LLVM 23 and GCC 16", "testing optimizations against undefined behaviour (inferred)", ["compiler", "lang", "sys"],
      { k: "mc", q: "A Compiler Engineer's LLVM front end comes in which order?", a: ["Lexer, parser and AST, then IR generation", "IR first, then the lexer", "Optimization, then parsing", "Linking, then lexing"], why: "LLVM's Kaleidoscope tutorial." }],
    ["Operating Systems Developer", "15-1252.00", "inferred; no code of its own", I, "Scheduling, virtual memory and file systems", "GCC, Clang and perf", "memory-safe languages and sanitizers", ["sys", "compiler", "sec"],
      { k: "mc", q: "An Operating Systems Developer maps 4 KiB pages. How many offset bits?", a: ["12", "4", "16", "32"], why: "4 KiB = 2^12." }],
    ["Cybersecurity Engineer", "15-1299.05", "the reported title Security Engineer", "S", "Watching networks, investigating breaches, testing for weaknesses and planning disaster recovery", "Wireshark, Snort and Nagios", "NIST CSF 2.0 and SP 800-63B-4", ["sec", "re", "cloud"],
      { k: "mc", q: "A Cybersecurity Engineer writes a password policy. What does NIST 800-63B-4 say about forced changes every 90 days?", a: ["Don't force them", "Force them monthly", "Force them every 90 days", "Only for admins"], why: "Periodic forced changes are out." }, "BLS: information security analysts"],
    ["Reverse Engineering Specialist", "15-1212.00", "no code of its own; closest by inference", I, "Taking compiled programs apart to see how they work, for security or interoperability", "Ghidra, IDA Pro, x64dbg, Binary Ninja and radare2", "written authorization, coordinated disclosure and the legal exceptions", ["re", "sec", "sys"],
      { k: "mc", q: "A Reverse Engineering Specialist wants to analyse a client's app. What comes first?", a: ["Written authorization", "Publishing the findings", "Decompiling the whole app", "Buying a second copy"], why: "Authorized work, or a statutory exception." }],
    ["Performance Engineer", "15-1252.00", "inferred; no code of its own", I, "Profiling, benchmarks and latency percentiles", "perf, VTune, py-spy and JMH", "measuring first, and saying which percentile method you used", ["compiler", "sys", "sre"],
      { k: "mc", q: "A Performance Engineer is told the app is slow. First step?", a: ["Measure with a profiler", "Rewrite it in C", "Add caching everywhere", "Buy faster servers"], why: "Use a profiler to find the bottlenecks." }],
    ["AI Software Engineer", "15-1252.00", "inferred; no code of its own", I, "Building LLM apps, retrieval (RAG) and evaluations", "Model APIs and vector indexes", "the OWASP LLM Top 10 2026, treating model output as untrusted", ["ai", "ml", "sec"],
      { k: "mc", q: "An AI Software Engineer's agent can delete files on its own. Which OWASP LLM risk is that?", a: ["Excessive Agency", "Misinformation", "Unbounded Consumption", "Supply Chain"], why: "#3 in the 2026 list." }],
    ["Machine Learning Engineer", "15-2051.00", "inferred; the code wasn't re-checked this cycle", "S", "Building machine learning models and testing their accuracy as new data comes in", "PyTorch, TensorFlow, scikit-learn and Jupyter", "preventing leakage, the NIST AI RMF and the EU AI Act", ["ml", "ai", "num"],
      { k: "mc", q: "A Machine Learning Engineer fits a scaler before splitting the data. What goes wrong?", a: ["Leakage: test scores look better than they are", "Training fails", "Nothing", "The model can't be saved"], why: "scikit-learn: common pitfalls." }, "BLS: data scientists"],
  ];

  const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  function roleUnit(name) {
    const r = ROLES.find((x) => x[0] === name);
    if (!r) return null;
    const [, code, basis, ev, focus, tools, safety, br, own, dutySrc] = r;
    const src = ev === "S" ? dutySrc || `${SRC.onet} ${code}` : `${SRC.rep} (inferred)`;
    const facts = [
      [`Closest official occupation: ${code} ${OCC[code]} (${basis}).${PAY[code] ? ` ${PAY[code]}. US data only.` : ""}`, PAY[code] ? `${SRC.onet}; BLS` : SRC.onet],
      [`Day to day: ${focus}.`, src],
      [`Tools named in the research: ${tools}. Safety and quality: ${safety}.`, SRC.rep],
    ];
    const others = ROLES.filter((x) => x[0] !== name && x[4] !== focus).map((x) => x[4]);
    const codes = Object.keys(OCC).filter((c) => c !== code);
    const qs = [
      { k: "mc", q: `Which official occupation is the closest match for ${name}?`, a: [`${code} ${OCC[code]}`, ...shuffle(codes).slice(0, 3).map((c) => `${c} ${OCC[c]}`)], why: `The report places ${name} under ${code} (${basis}).` },
      { k: "mc", q: `Which of these is the day-to-day work of a ${name}?`, a: [focus, ...shuffle(others).slice(0, 3)], why: focus + "." },
      own,
    ];
    const gap = ev === I ? "No official duty description was found for this title. The day-to-day line is the report's inference from the branch's work, not a sourced job description." : null;
    return { id: "r-" + slug(name), title: name, facts, qs, gap, branches: br };
  }
  function unitsFor(role) {
    const ru = roleUnit(role);
    const list = [];
    if (ru) list.push(ru);
    list.push(...CORE);
    for (const b of ru ? ru.branches : []) list.push({ id: "b-" + b, ...BR[b] });
    return list;
  }

  // ---------- fresh examples ----------
  // Only the inputs change; formulas and stated constants stay as the source gives them.
  const pick = (a) => a[Math.floor(Math.random() * a.length)];
  const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const fx = (n, dp = 3) => String(+(+n).toFixed(dp));
  const n0 = (n) => Number(n).toLocaleString("en-US");
  const vec = (v) => `(${v.join(", ")})`;
  const v3 = () => { let v; do v = [ri(-3, 3), ri(-3, 3), ri(-3, 3)]; while (!v.some(Boolean)); return v; };
  const lin = (c) => { c /= 255; return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
  const lum = (r, g, b) => 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  const mcOf = (right, wrong) => [right, ...wrong.filter((w) => w !== right)].slice(0, 4);
  const GEN = {
    srange() { const n = pick([8, 12, 16, 24, 32]), max = Math.random() < 0.5, v = max ? 2 ** (n - 1) - 1 : -(2 ** (n - 1));
      return { q: `What is the ${max ? "largest" : "smallest"} value a signed ${n}-bit integer can hold?`, ans: v, why: `${max ? `2^${n - 1} − 1` : `−2^${n - 1}`} = ${v}.` }; },
    umax() { const n = pick([4, 8, 10, 12, 16, 20]), v = 2 ** n - 1; return { q: `Largest value of an unsigned ${n}-bit integer?`, ans: v, why: `2^${n} − 1 = ${v}.` }; },
    gib() { const g = pick([128, 256, 500, 1000, 2000, 4000]), v = g * 1e9 / 2 ** 30;
      return { q: `A drive is sold as ${n0(g)} GB (10^9 bytes each). How many GiB (2^30 bytes) is that?`, ans: +v.toFixed(2), why: `${n0(g)} × 10^9 / 2^30 = ${fx(v, 2)} GiB.` }; },
    hexbits() { const d = pick([8, 16, 32, 40, 64, 128]); return { q: `A value is written as ${d} hex digits. How many bits is it?`, ans: d * 4, why: `4 bits a digit: ${d} × 4 = ${d * 4}.` }; },
    utf8() {
      const s = pick(["héllo", "日本語", "€5", "naïve", "ğüş", "Ωmega", "año", "𝄞 clef", "Straße", "café au lait"]);
      const te = new TextEncoder(), parts = [...s].map((c) => [c, te.encode(c).length]), n = parts.reduce((a, [, b]) => a + b, 0);
      const extra = parts.filter(([, b]) => b > 1).map(([c, b]) => `${c} is ${b}`).join(", ");
      return { q: `How many bytes does '${s}' take in UTF-8?`, ans: n, why: `${[...s].length} characters, ${n} bytes: ASCII characters are 1 byte each${extra ? `; ${extra}` : ""}.` };
    },
    bsearch() { const n = pick([100, 1000, 1024, 4096, 100000, 1000000, 1e9]), v = Math.floor(Math.log2(n)) + 1;
      return { q: `Binary search over ${n0(n)} sorted items. Most comparisons it can need?`, ans: v, why: `⌊log2 ${n0(n)}⌋ + 1 = ${v - 1} + 1 = ${v}.` }; },
    semver() {
      const M = ri(1, 4), m = ri(0, 12), p = ri(1, 9), kind = pick(["fix", "feature", "breaking"]);
      const opts = { fix: `${M}.${m}.${p + 1}`, feature: `${M}.${m + 1}.0`, breaking: `${M + 1}.0.0` };
      const say = { fix: "only fixes a bug", feature: "adds a feature and breaks nothing", breaking: "changes the API in a way that breaks old code" }[kind];
      return { q: `A library is at ${M}.${m}.${p}. The next release ${say}. New version?`, a: mcOf(opts[kind], [opts.fix, opts.feature, opts.breaking, `${M}.${m + 1}.${p}`]),
        why: { fix: "A fix bumps PATCH.", feature: "A compatible feature bumps MINOR and resets PATCH.", breaking: "A breaking change bumps MAJOR and resets the rest." }[kind] };
    },
    cov() { const t = pick([20, 40, 50, 60, 80, 120, 200]), e = Math.round(t * pick([0.25, 0.5, 0.6, 0.75, 0.9])), v = (100 * e) / t;
      return { q: `A test run executes ${e} of ${t} statements. Statement coverage, in %?`, ans: +v.toFixed(2), why: `${e} / ${t} = ${fx(v, 2)}%.` }; },
    bvaUp() { const a = ri(1, 30), b = a + ri(5, 60);
      return { q: `A valid range is ${a} to ${b}. In 2-value BVA, which value tests just above it?`, a: [String(b + 1), String(b), String(b - 1), String(a - 1)], why: `The edge, ${b}, and the first invalid value, ${b + 1}.` }; },
    bvaDown() { const a = ri(2, 30), b = a + ri(5, 60);
      return { q: `A valid range is ${a} to ${b}. In 2-value BVA, which value tests just below it?`, a: [String(a - 1), String(a), String(a + 1), String(b + 1)], why: `The edge, ${a}, and the first invalid value, ${a - 1}.` }; },
    cache() { const [ma, label] = pick([[3600, "one hour"], [86400, "one day"], [604800, "one week"]]), age = Math.round(ma * pick([0.1, 0.25, 0.5, 0.75]));
      return { q: `Cache-Control: max-age=${ma} (${label}). The response has Age: ${age}. How many more seconds is it fresh?`, ans: ma - age, why: `${ma} − ${age} = ${ma - age} s.` }; },
    budget() { const f = pick([24, 30, 50, 60, 75, 90, 120, 144, 165, 240]), v = 1000 / f;
      return { q: `Frame budget at ${f} fps, in ms?`, ans: +v.toFixed(2), why: `1000 / ${f} = ${fx(v, 2)} ms.` }; },
    fpsms() { const ms = pick([10, 12.5, 20, 25, 40, 50]); return { q: `A frame takes ${ms} ms. What frame rate is that?`, ans: 1000 / ms, why: `1000 / ${ms} = ${1000 / ms} fps.` }; },
    steps() { const f = pick([7, 15, 23, 35, 42, 58, 66]), n = Math.floor(f / 10);
      return { q: `dt = 0.01 s and the accumulator is empty. A frame takes ${f / 1000} s. How many fixed steps run?`, ans: n, why: `${f / 1000} / 0.01 = ${f / 10}, so ${n} whole step${n === 1 ? "" : "s"}.` }; },
    alpha() { const f = pick([7, 15, 23, 35, 42, 58, 66]), a = (f % 10) / 10;
      return { q: `dt = 0.01 s, empty accumulator, a ${f / 1000} s frame. What's alpha after the steps?`, ans: a, why: `${Math.floor(f / 10)} steps use ${Math.floor(f / 10) / 100} s; ${(f % 10) / 1000} s is left: ${(f % 10) / 1000} / 0.01 = ${a}.` }; },
    clamp() { const dt = pick([0.01, 0.02, 0.005]), h = pick([0.3, 0.4, 0.6, 1.5]), n = Math.floor(0.25 / dt + 1e-9);
      return { q: `Frame time is clamped to 0.25 s and dt = ${dt} s. A ${h} s hitch happens. Most steps that run?`, ans: n, why: `${h} s is clamped to 0.25 s: 0.25 / ${dt} = ${fx(0.25 / dt, 2)}, so ${n}.` }; },
    fall() { const dt = pick([0.5, 0.25, 0.2, 0.1]), semi = Math.random() < 0.5, n = Math.round(1 / dt), d = 9.8 * dt * dt * (semi ? (n * (n + 1)) / 2 : (n * (n - 1)) / 2);
      return { q: `A ball falls from rest for 1 s, g = 9.8 m/s². ${semi ? "Semi-implicit" : "Explicit"} Euler with dt = ${dt} s: how far has it dropped, in m?`, ans: +d.toFixed(3),
        why: `${semi ? "Semi-implicit Euler updates the speed first, then moves" : "Explicit Euler moves by the old speed, then updates it"}: ${n} steps give ${fx(d)} m, against the exact 4.9 m.` }; },
    lerp() { const [k, f] = pick([[0.1, 30], [0.1, 60], [0.2, 30], [0.05, 60]]), v = (1 - k) ** f;
      return { q: `x = lerp(x, target, ${k}) runs every frame at ${f} fps. What share of the gap is left after 1 s?`, ans: +v.toPrecision(3), tol: Math.max(v * 0.01, 1e-5), why: `${fx(1 - k, 2)}^${f} = ${v.toPrecision(3)}.` }; },
    dot() { const a = v3(), b = v3(), d = a[0] * b[0] + a[1] * b[1] + a[2] * b[2], c = Math.max(-1, Math.min(1, d / (Math.hypot(...a) * Math.hypot(...b)))), t = (Math.acos(c) * 180) / Math.PI;
      return { q: `Angle between ${vec(a)} and ${vec(b)}, in degrees?`, ans: +t.toFixed(1), why: `a·b = ${d}; |a| = ${fx(Math.hypot(...a))}, |b| = ${fx(Math.hypot(...b))}; acos(${fx(c, 4)}) = ${fx(t, 1)}°.` }; },
    cross() { const a = v3(), b = v3(), x = [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], i = ri(0, 2), L = "xyz"[i];
      return { q: `${vec(a)} × ${vec(b)}: what's the ${L} component?`, ans: x[i], why: `The full cross product is ${vec(x)}.` }; },
    order() { const p = ri(1, 4), s = pick([2, 3]), t = ri(1, 3), first = Math.random() < 0.5, v = first ? p * s + t : (p + t) * s;
      return { q: `The point (${p}, 0, 0) is ${first ? `scaled by ${s}, then moved by (${t}, 0, 0)` : `moved by (${t}, 0, 0), then scaled by ${s}`}. Its new x?`, ans: v, why: first ? `${p} × ${s} + ${t} = ${v}.` : `(${p} + ${t}) × ${s} = ${v}. Order matters.` }; },
    sphere() {
      let a, b, r1, r2, d;
      do { a = v3(); b = v3(); r1 = pick([0.5, 1, 1.5, 2]); r2 = pick([0.5, 1, 1.5, 2]); d = Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]); } while (Math.abs(d - r1 - r2) < 0.2);
      const hit = d <= r1 + r2;
      return { q: `Sphere A: centre ${vec(a)}, radius ${r1}. Sphere B: centre ${vec(b)}, radius ${r2}. Do they touch?`, a: hit ? ["They overlap", "They don't touch", "You can't tell without the square root"] : ["They don't touch", "They overlap", "You can't tell without the square root"],
        why: `Distance ${fx(d, 2)} is ${hit ? "at most" : "more than"} ${r1} + ${r2} = ${r1 + r2}. Squared: ${fx(d * d, 2)} against ${(r1 + r2) ** 2}.` };
    },
    aabb() {
      const box = () => { const x = ri(0, 4), y = ri(0, 4); return [x, x + ri(1, 3), y, y + ri(1, 3)]; };
      let A, B;
      do { A = box(); B = box(); } while ([A[0], A[1]].some((v) => v === B[0] || v === B[1]) || [A[2], A[3]].some((v) => v === B[2] || v === B[3]));
      const ox = A[0] <= B[1] && A[1] >= B[0], oy = A[2] <= B[3] && A[3] >= B[2], hit = ox && oy;
      return { q: `Box A spans x ${A[0]}–${A[1]}, y ${A[2]}–${A[3]}. Box B spans x ${B[0]}–${B[1]}, y ${B[2]}–${B[3]}. Do they overlap?`,
        a: hit ? ["They overlap", "They don't overlap", "Only if they're the same size"] : ["They don't overlap", "They overlap", "Only if they're the same size"],
        why: hit ? "They overlap on both axes." : `They don't overlap on the ${ox ? "y" : "x"} axis, and one axis is enough to keep them apart.` };
    },
    tex() { const s = pick([256, 512, 1024, 2048, 4096]), [bpp, name] = pick([[4, "RGBA8 (4 bytes a pixel)"], [8, "RGBA16F (8 bytes a pixel)"]]), mips = Math.random() < 0.5, base = (s * s * bpp) / 2 ** 20, v = mips ? (base * 4) / 3 : base;
      return { q: `A ${s} × ${s} ${name} texture, ${mips ? "with a full mip chain" : "no mipmaps"}. Size in MiB?`, ans: +v.toFixed(2), why: `${s} × ${s} × ${bpp} bytes = ${fx(base, 2)} MiB${mips ? `; mips add a third (Unity's 33%): × 4/3 = ${fx(v, 2)} MiB` : ""}.` }; },
    gamma() { const c = pick([0.2, 0.25, 0.4, 0.5, 0.6, 0.75, 0.8]), enc = Math.random() < 0.5, v = enc ? c ** (1 / 2.2) : c ** 2.2;
      return { q: enc ? `A linear value of ${c} is encoded with a gamma of about 2.2 (c^(1/2.2)). What's stored?` : `An sRGB value of ${c} is shown without correction, acting like c^2.2. What does it display as?`, ans: +v.toFixed(3), why: `${c}^${enc ? "(1/2.2)" : "2.2"} = ${fx(v)}.` }; },
    flash() { const t = pick([4, 6, 8, 10, 12, 16]), f = t / 2;
      return { q: `A light toggles between bright and dark ${t} times a second. A flash is a pair of opposing changes. How many flashes a second?`, ans: f, why: `${t} changes make ${f} pairs: ${f} flashes, ${f <= 3 ? "within" : "over"} the limit of 3.` }; },
    flashpass() { const f = pick([1, 2, 3, 4, 5, 6]), ok = f <= 3;
      return { q: `An effect makes ${f} flash${f === 1 ? "" : "es"} a second, above the brightness and area thresholds. Does it pass?`, a: ok ? ["It passes", "It fails"] : ["It fails", "It passes"], why: `The limit is three flashes in any one second${f === 3 ? "; 3 is exactly at it" : ""}.` }; },
    red() { const R = ri(150, 255), G = ri(0, 60), B = ri(0, 60), v = R / (R + G + B);
      return { q: `A colour is (${R}, ${G}, ${B}). What is R / (R + G + B), to 3 decimal places?`, ans: +v.toFixed(3), tol: 0.001, why: `${R} / ${R + G + B} = ${fx(v)}: ${v >= 0.8 ? "saturated red" : "not saturated red"} by XAG 118.` }; },
    royalty() { const g = pick([0.6, 0.9, 1.2, 1.5, 2, 3, 5, 8]) * 1e6, v = 0.05 * Math.max(0, g - 1e6);
      return { q: `An Unreal game grosses $${n0(g)} outside the Epic store. Royalty due, in $?`, ans: Math.round(v), why: g <= 1e6 ? "Nothing: the first $1,000,000 is royalty-free." : `5% of the $${n0(g - 1e6)} above $1M = $${n0(Math.round(v))}.` }; },
    offbits() { const [s, b] = pick([["4 KiB", 12], ["16 KiB", 14], ["64 KiB", 16], ["2 MiB", 21], ["1 GiB", 30]]);
      return { q: `How many offset bits does a ${s} page need?`, ans: b, why: `${s} = 2^${b} bytes.` }; },
    amdahl() { const p = pick([0.5, 0.75, 0.8, 0.9, 0.95, 0.99]), n = pick([2, 4, 8, 16, 64]), v = 1 / (1 - p + p / n);
      return { q: `${Math.round(p * 100)}% of a job runs in parallel on ${n} cores. Speedup, by Amdahl's law?`, ans: +v.toFixed(3), why: `1 / (${fx(1 - p, 2)} + ${p} / ${n}) = ${fx(v)}.` }; },
    amdahlmax() { const p = pick([0.5, 0.75, 0.8, 0.9, 0.95, 0.99]), v = 1 / (1 - p);
      return { q: `${Math.round(p * 100)}% of a job is parallel. Most speedup any number of cores can give?`, ans: +v.toFixed(2), why: `1 / (1 − ${p}) = ${fx(v, 2)}.` }; },
    little() { const l = pick([20, 50, 100, 200, 500]), w = pick([0.05, 0.1, 0.2, 0.5, 1.5]), v = l * w;
      return { q: `A service gets ${l} requests a second, each taking ${w} s. How many are in flight at once?`, ans: +v.toFixed(2), why: `L = λW = ${l} × ${w} = ${fx(v, 2)}.` }; },
    wrap8() { const a = ri(200, 255), b = ri(256 - a, 100), v = (a + b) % 256;
      return { q: `Rust, release build: a u8 holds ${a} and you add ${b} with +. What does it hold?`, ans: v, why: `${a + b} wraps: ${a + b} − 256 = ${v}. A debug build would panic.` }; },
    eulerexp() { const h = pick([0.5, 0.25, 0.2, 0.1, 0.05]), n = Math.round(1 / h), v = (1 + h) ** n;
      return { q: `Euler's method for y′ = y, y(0) = 1, step h = ${h}, to t = 1. What y does it give?`, ans: +v.toFixed(4), why: `(1 + ${h})^${n} = ${fx(v, 4)}, against e = 2.7183.` }; },
    newton() { const S = pick([2, 3, 5, 7, 10]), x = pick([1, 2, 3]), v = (x + S / x) / 2;
      return { q: `Newton's method for √${S}, starting from x = ${x}. What's the next x?`, ans: +v.toFixed(4), why: `(${x} + ${S}/${x}) / 2 = ${fx(v, 4)}; √${S} = ${fx(Math.sqrt(S), 4)}.` }; },
    energy() { const h = pick([0.1, 0.05, 0.2]), n = pick([10, 50, 100]), v = 0.5 * (1 + h * h) ** n;
      return { q: `Explicit Euler on x″ = −x with h = ${h} multiplies the energy by 1 + h² each step. Starting at 0.5, what is it after ${n} steps?`, ans: +v.toFixed(3), tol: Math.max(v * 0.002, 0.001), why: `0.5 × ${fx(1 + h * h, 4)}^${n} = ${fx(v)}. It should stay 0.5.` }; },
    contrast() { const hex = pick(["767676", "777777", "595959", "949494", "6b6b6b", "808080", "aaaaaa"]), g = parseInt(hex.slice(0, 2), 16), L = lum(g, g, g), v = 1.05 / (L + 0.05);
      return { q: `Grey text #${hex} on white. Contrast ratio, to 2 decimal places?`, ans: +v.toFixed(2), why: `Luminance ${fx(L, 4)}; (1 + 0.05) / (${fx(L, 4)} + 0.05) = ${fx(v, 2)}:1, which ${v >= 4.5 ? "passes" : "fails"} AA for normal text.` }; },
    cls() { const i = pick([0.25, 0.5, 0.75, 1]), d = pick([0.1, 0.2, 0.25, 0.4]), v = i * d;
      return { q: `A layout shift has an impact fraction of ${i} and a distance fraction of ${d}. Its score?`, ans: +v.toFixed(4), why: `${i} × ${d} = ${fx(v, 4)}${v <= 0.1 ? ", within the 0.1 good threshold" : ", above the 0.1 good threshold"}.` }; },
    downtime() { const s = pick([99, 99.5, 99.9, 99.95, 99.99]), [per, mins] = pick([["30 days", 43200], ["a 365-day year", 525600]]), v = (1 - s / 100) * mins;
      return { q: `SLO ${s}% over ${per}. Allowed downtime, in minutes?`, ans: +v.toFixed(2), why: `${fx(1 - s / 100, 4)} × ${n0(mins)} min = ${fx(v, 2)}.` }; },
    errbudget() { const r = pick([1e5, 1e6, 2.5e6, 1e7]), s = pick([99.9, 99.95, 99.99]), v = Math.round(r * (1 - s / 100));
      return { q: `${n0(r)} requests a day at a ${s}% SLO. How many may fail?`, ans: v, why: `${n0(r)} × ${fx(1 - s / 100, 4)} = ${n0(v)}.` }; },
    cfr() { const t = pick([20, 40, 50, 60, 80, 100]), f = ri(1, 8), v = (100 * f) / t;
      return { q: `${f} of ${t} deployments fail. Change fail rate, in %?`, ans: +v.toFixed(2), why: `${f} / ${t} = ${fx(v, 2)}%.` }; },
    cloudcost() { const p = pick([0.05, 0.1, 0.2, 0.4]), h = pick([24, 168, 720, 730]), v = p * h;
      return { q: `A made-up price of $${p} an hour, for ${h} hours. Cost in $?`, ans: +v.toFixed(2), why: `${p} × ${h} = $${fx(v, 2)}. Real prices vary; check the provider.` }; },
    cvss() { const s = pick([0.5, 2.1, 3.9, 4.0, 5.3, 6.9, 7.0, 7.5, 8.8, 9.0, 9.8, 10.0]), band = s < 4 ? "Low" : s < 7 ? "Medium" : s < 9 ? "High" : "Critical";
      return { q: `A CVSS v4.0 score of ${s.toFixed(1)} is which severity?`, a: mcOf(band, ["Low", "Medium", "High", "Critical"]), why: "Low 0.1–3.9, Medium 4.0–6.9, High 7.0–8.9, Critical 9.0–10.0." }; },
    confusion() {
      const TP = ri(20, 90), FP = ri(1, 30), FN = ri(1, 30), TN = ri(100, 900);
      const m = pick([["Precision", TP / (TP + FP), `${TP} / (${TP} + ${FP})`], ["Recall", TP / (TP + FN), `${TP} / (${TP} + ${FN})`], ["F1", (2 * TP) / (2 * TP + FP + FN), `2×${TP} / (2×${TP} + ${FP} + ${FN})`], ["Accuracy", (TP + TN) / (TP + FP + FN + TN), `(${TP} + ${TN}) / ${TP + FP + FN + TN}`]]);
      return { q: `TP ${TP}, FP ${FP}, FN ${FN}, TN ${TN}. ${m[0]}, to 3 decimal places?`, ans: +m[1].toFixed(3), why: `${m[2]} = ${fx(m[1])}.` };
    },
    gd() { const t = pick([2, 3, 4, 5, -2]), eta = pick([0.05, 0.1, 0.2, 0.25]), k = pick([1, 2, 3]); let w = 0; const seq = [0];
      for (let i = 0; i < k; i++) { w = w - eta * 2 * (w - t); seq.push(+w.toFixed(4)); }
      return { q: `L = (w − ${t < 0 ? `(${t})` : t})², learning rate ${eta}, w starts at 0. What's w after ${k} step${k > 1 ? "s" : ""}?`, ans: +w.toFixed(4), why: `w ← w − ${eta} × 2(w − ${t}): ${seq.join(" → ")}.` }; },
    mse() { const y = [ri(1, 9), ri(1, 9), ri(1, 9)], p = y.map((v) => v + ri(-2, 2)), e = y.map((v, i) => (v - p[i]) ** 2), v = (e[0] + e[1] + e[2]) / 3;
      return { q: `True values [${y.join(", ")}], predictions [${p.join(", ")}]. MSE?`, ans: +v.toFixed(4), why: `(${e.join(" + ")}) / 3 = ${fx(v, 4)}.` }; },
    logloss() { const p = pick([0.99, 0.9, 0.75, 0.5, 0.25, 0.1, 0.01]), v = -Math.log(p);
      return { q: `The model gave the true class a probability of ${p}. Log loss for this example, −ln p?`, ans: +v.toFixed(3), why: `−ln ${p} = ${fx(v)}. The more confident the miss, the bigger the loss.` }; },
    tokens() { const ti = pick([500, 1000, 2000, 8000]), to = pick([100, 250, 500, 1000]), pi = pick([1, 3, 5]), po = pick([5, 15, 25]), v = (ti * pi + to * po) / 1e6;
      return { q: `${n0(ti)} tokens in and ${to} out, at made-up prices of $${pi} and $${po} per million. Cost of one call, in $?`, ans: +v.toFixed(6), why: `${ti} × ${pi} / 10^6 + ${to} × ${po} / 10^6 = $${fx(v, 6)}.` }; },
  };
  const fresh = (q) => {
    if (!q.g || !GEN[q.g]) return q;
    const n = GEN[q.g](q);
    return n && n.q ? { ...q, ...n } : q;
  };
  const hash = (s) => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return h >>> 0; };

  // ---------- formulas as code ----------
  const C = (lhs, expr, vars, q, hint, why) => ({ k: "code", lhs, expr, vars, q, hint, why });
  const CODE = {
    s1: [C("biggest", "2^(n - 1) - 1", { n: [4, 30] }, "Write the largest signed n-bit value as code, using `n`. Write powers with ^ or **.", "2 to the power (n − 1), then minus 1. Bracket the power.", "biggest = 2^(n - 1) - 1."),
      C("gib", "bytes / 2^30", { bytes: [1e9, 1e13] }, "Write bytes-to-GiB as code, from `bytes`.", "A GiB is 2^30 bytes.", "gib = bytes / 2^30.")],
    s6: [C("coverage", "executed / total * 100", { executed: [1, 50], total: [50, 200] }, "Write statement coverage in % as code, from `executed` and `total`.", "Divide, then times 100.", "coverage = executed / total * 100.")],
    s8: [C("fresh", "maxage - age", { maxage: [3600, 604800], age: [0, 3600] }, "Write how long a cached response stays fresh, from `maxage` and `age`.", "Take the age away.", "fresh = maxage - age.")],
  };
  const CODE_BR = {
    game: [C("budget", "1000 / fps", { fps: [20, 240] }, "Write the frame budget in ms as code, from `fps`.", "1000 ms divided by frames a second.", "budget = 1000 / fps."),
      C("alpha", "acc / dt", { acc: [0, 0.01], dt: [0.01, 0.02] }, "Write the blend factor as code, from the leftover `acc` and the step `dt`.", "What's left over, divided by the step.", "alpha = acc / dt.")],
    math3d: [C("d", "ax * bx + ay * by + az * bz", { ax: [-5, 5], ay: [-5, 5], az: [-5, 5], bx: [-5, 5], by: [-5, 5], bz: [-5, 5] }, "Write the dot product of a and b as code, using `ax`, `ay`, `az`, `bx`, `by` and `bz`.", "Multiply matching parts and add.", "d = ax * bx + ay * by + az * bz."),
      C("len", "sqrt(x^2 + y^2 + z^2)", { x: [-5, 5], y: [-5, 5], z: [-5, 5] }, "Write a vector's length as code, from `x`, `y` and `z`. Use `sqrt()`.", "Square each, add, then sqrt.", "len = sqrt(x^2 + y^2 + z^2).")],
    render: [C("mib", "w * h * 4 / 2^20", { w: [64, 4096], h: [64, 4096] }, "Write an RGBA8 texture's size in MiB as code, from `w` and `h`.", "4 bytes a pixel; a MiB is 2^20 bytes.", "mib = w * h * 4 / 2^20."),
      C("stored", "c^(1 / 2.2)", { c: [0.01, 1] }, "Write the rough gamma 2.2 encode as code, from the linear value `c`.", "Raise c to 1/2.2, in brackets.", "stored = c^(1 / 2.2).")],
    gamesafe: [C("royalty", "0.05 * (gross - 1000000)", { gross: [1e6, 1e8] }, "Write Unreal's royalty as code for a `gross` above $1,000,000.", "5% of what's above the first million.", "royalty = 0.05 * (gross - 1000000)."),
      C("red", "R / (R + G + B)", { R: [1, 255], G: [1, 255], B: [1, 255] }, "Write XAG 118's red ratio as code, from `R`, `G` and `B`.", "Bracket the sum.", "red = R / (R + G + B).")],
    sys: [C("speedup", "1 / ((1 - p) + p / n)", { p: [0.1, 0.99], n: [2, 64] }, "Write Amdahl's law as code, from `p` and `n`.", "1 over ((1 − p) + p / n).", "speedup = 1 / ((1 - p) + p / n)."),
      C("L", "lambda * W", { lambda: [1, 500], W: [0.01, 2] }, "Write Little's law as code, from `lambda` and `W`.", "Multiply.", "L = lambda * W.")],
    num: [C("next", "(x + S / x) / 2", { x: [0.5, 5], S: [1, 20] }, "Write one Newton step for √S as code, from `x` and `S`.", "Average x and S / x.", "next = (x + S / x) / 2.")],
    web: [C("ratio", "(lighter + 0.05) / (darker + 0.05)", { lighter: [0.5, 1], darker: [0, 0.4] }, "Write the WCAG contrast ratio as code, from the luminances `lighter` and `darker`.", "Add 0.05 to each, then divide.", "ratio = (lighter + 0.05) / (darker + 0.05)."),
      C("score", "impact * distance", { impact: [0, 1], distance: [0, 1] }, "Write a layout shift score as code, from `impact` and `distance`.", "Multiply.", "score = impact * distance.")],
    sre: [C("downtime", "(1 - slo) * minutes", { slo: [0.9, 0.9999], minutes: [1000, 600000] }, "Write allowed downtime as code, from `slo` (a fraction like 0.999) and `minutes`.", "The share allowed to fail, times the period.", "downtime = (1 - slo) * minutes."),
      C("errors", "requests * (1 - slo)", { requests: [1e4, 1e8], slo: [0.9, 0.9999] }, "Write the error budget in requests as code, from `requests` and `slo`.", "Requests times the share allowed to fail.", "errors = requests * (1 - slo).")],
    cloud: [C("cost", "price * hours", { price: [0.01, 5], hours: [1, 1000] }, "Write a running cost as code, from `price` an hour and `hours`.", "Multiply.", "cost = price * hours.")],
    ml: [C("precision", "tp / (tp + fp)", { tp: [1, 100], fp: [1, 100] }, "Write precision as code, from `tp` and `fp`.", "Bracket the bottom.", "precision = tp / (tp + fp)."),
      C("recall", "tp / (tp + fn)", { tp: [1, 100], fn: [1, 100] }, "Write recall as code, from `tp` and `fn`.", "Bracket the bottom.", "recall = tp / (tp + fn)."),
      C("f1", "2 * tp / (2 * tp + fp + fn)", { tp: [1, 100], fp: [1, 100], fn: [1, 100] }, "Write F1 as code, from `tp`, `fp` and `fn`.", "2 * tp over (2 * tp + fp + fn).", "f1 = 2 * tp / (2 * tp + fp + fn).")],
    ai: [C("cost", "tin / 1000000 * pin + tout / 1000000 * pout", { tin: [100, 1e5], pin: [0.1, 10], tout: [10, 1e4], pout: [0.5, 50] }, "Write one call's cost as code: `tin` and `tout` tokens, `pin` and `pout` dollars per million.", "Each side: tokens / 1000000 * price. Add them.", "cost = tin / 1000000 * pin + tout / 1000000 * pout.")],
  };
  for (const u of CORE) if (CODE[u.id]) u.qs.push(...CODE[u.id]);
  for (const [b, qs] of Object.entries(CODE_BR)) if (BR[b]) BR[b].qs.push(...qs);

  // ---------- role track ----------
  // Five units for the lessons screen, built from the kit's own facts and questions: the
  // field and the role, the role's main branch with Git, everyday core skills, testing and
  // security, and one task in order.
  const TRACK_KEY = (role) => "track:software:" + slug(role);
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
        if (p.gap) out.push({ id: id(), kind: "learn", gap: true, prompt: `Not sourced yet: ${p.title.toLowerCase()}`, explain: p.gap });
        const qs = [];
        for (const q of p.qs) { const e = convert(q, id); if (e) qs.push(e); }
        out.push(...shuffle(qs));
      }
      for (const q of extra) { const e = convert(q, id, q.step); if (e) out.push(e); }
      return out;
    };
    const roleFacts = { title: role, facts: ru.facts, qs: ru.qs.slice(0, 2), gap: ru.gap };
    const used = new Set(["s1", "s2", "s5", "s6", "s7"]);
    const daily = [...new Set(br.flatMap((b) => b.core || []))].filter((c) => !used.has(c)).slice(0, 2).map((c) => core[c]);
    if (!daily.length) daily.push(core.s4);
    const firstQ = (u) => { const c = core[u].qs; return c[hash(role + u) % c.length]; };
    const steps = [["s5", "Branch the code"], ["s4", "Pick the approach"], ["s2", "Check the numbers"], ["s6", "Test it"], ["s7", "Ship it safely"]]
      .map(([u, s]) => ({ ...firstQ(u), step: s }));
    const job = { title: "One task, start to finish", facts: [
      ["This unit takes one change through the work in order: branch the code, pick the approach, check the numbers, test it and ship it safely. Each step asks a question from the earlier units.", SRC.rep],
      [`It ends with the work a ${role} does day to day: ${ru.facts[1][0].replace(/^Day to day: /, "").replace(/\.$/, "")}.`, ru.facts[1][1]],
    ], qs: [] };
    return { key, units: [
      build(0, [roleFacts, core.s1, core.s2]),
      build(1, [br[0], core.s5].filter(Boolean)),
      build(2, [...daily, ...br.slice(1, 2)]),
      build(3, [core.s6, core.s7]),
      build(4, [job, ...br.slice(2)], [...steps, { ...ru.qs[2], step: `What a ${role} adds` }]),
    ] };
  }
  // ---------- "Before you start": the basics from scratch, for people new to software ----------
  // Three short units that explain every word and symbol the core units then use.
  const BEGIN = [
    { title: "Bits and bytes", sub: "What a computer stores, and how binary counts", facts: [
      ["A computer stores everything as bits. A bit is the smallest piece of data: it is either 0 or 1. Eight bits make a byte.", "IEC 80000-13 (bit; byte as 8 bits)"],
      ["Binary is counting with only 0 and 1. In everyday numbers each place is worth ten times the one to its right (1, 10, 100). In binary each place is worth twice as much: 1, 2, 4, 8, 16 and so on.", "Worked from place value"],
      ["Worked example: binary 1011 has a 1 in the 8, 2 and 1 places, and a 0 in the 4 place. 8 + 0 + 2 + 1 = 11. So 1011 in binary is 11.", "Worked from place value"],
      ["2^8 means 2 multiplied by itself 8 times: 2 × 2 × 2 × 2 × 2 × 2 × 2 × 2 = 256. The ^ sign means \"to the power of\". These lessons and many languages write it that way.", "Worked from the definition of a power"],
      ["Each extra bit doubles the number of patterns, so n bits give 2^n of them. One byte has 2^8 = 256 patterns, so it can count from 0 to 255. That is 2^n − 1: the 1 is taken off because counting starts at 0.", "The Rust Book, 3.2"],
      ["Sizes: 1 kB (kilobyte) is 1000 bytes, and 1 KiB (kibibyte) is 1024 bytes, which is 2^10. The two are easy to mix up, so the letters matter.", "NIST: prefixes for binary multiples"],
    ], qs: [
      { k: "mc", q: "What values can one bit have?", a: ["0 or 1", "0 to 9", "0 to 255", "Any number"], why: "A bit is the smallest piece of data: 0 or 1." },
      { k: "num", q: "How many bits are in one byte?", ans: 8, tol: 0, unit: "bits", why: "A byte is 8 bits." },
      { k: "num", q: "What is binary 101 as an everyday number? (The places are worth 4, 2 and 1.)", ans: 5, tol: 0, why: "A 1 in the 4 place and the 1 place: 4 + 0 + 1 = 5." },
      { k: "num", q: "What is binary 1100 as an everyday number? (The places are worth 8, 4, 2 and 1.)", ans: 12, tol: 0, why: "8 + 4 + 0 + 0 = 12." },
      { k: "num", q: "What is 2^4? (2 multiplied by itself 4 times.)", ans: 16, tol: 0, why: "2 × 2 × 2 × 2 = 16." },
      { k: "num", q: "One byte can count from 0 up to what?", ans: 255, tol: 0, why: "8 bits give 2^8 = 256 patterns. Starting at 0, the last is 256 − 1 = 255." },
      { k: "mc", q: "Which is more bytes: 1 KiB or 1 kB?", a: ["1 KiB, 1024 bytes against 1000", "1 kB", "They are the same", "It depends on the computer"], why: "Kilo (k) means 1000. Kibi (Ki) means 2^10 = 1024." },
    ] },
    { title: "Negative numbers and hex", sub: "Signed numbers, two's complement and 0x", facts: [
      ["An unsigned number can't be negative: 8 bits run from 0 to 255. A signed number can be negative, so the same 8 bits must cover both sides of zero.", "The Rust Book, 3.2"],
      ["Most computers store signed numbers in a way called two's complement. The top (leftmost) bit counts as a negative amount. In 8 bits it is worth −128 instead of +128. The other places stay positive.", "The Rust Book, 3.2 (two's complement); the top bit's weight is worked from it"],
      ["Worked example: 11111011 in 8 bits. The top bit is −128. The rest are 64 + 32 + 16 + 8 + 0 + 2 + 1 = 123. −128 + 123 = −5. Read as unsigned, the same bits are 128 + 123 = 251.", "Worked from two's complement"],
      ["So a signed 8-bit number runs from −128 to 127. For n bits the rule is −2^(n−1) to 2^(n−1) − 1. Brackets are worked out first, so for 8 bits: 2^7 = 128.", "The Rust Book, 3.2"],
      ["Hexadecimal (hex) counts in sixteens. It uses 0 to 9, then A to F for 10 to 15. Code marks a hex number with 0x in front, such as 0xFF.", "The Rust Book, 3.2 (integer literals)"],
      ["One hex digit is exactly 4 bits, because 2^4 = 16. So a byte is always two hex digits: 0xFF is 1111 1111, which is 255.", "Worked from place value"],
    ], qs: [
      { k: "mc", q: "What does unsigned mean?", a: ["The number can't be negative", "The number has no size limit", "The number is a decimal", "The number is in hex"], why: "Unsigned numbers start at 0. Signed ones can go below zero." },
      { k: "mc", q: "In 8-bit two's complement, what is the top bit worth?", a: ["−128", "+128", "−1", "+1"], why: "The top bit counts as negative: −2^7 = −128." },
      { k: "num", q: "What is the smallest signed 8-bit number?", ans: -128, tol: 0, why: "−2^(8−1) = −2^7 = −128." },
      { k: "num", q: "What is the largest signed 8-bit number?", ans: 127, tol: 0, why: "2^(8−1) − 1 = 128 − 1 = 127." },
      { k: "num", q: "In hex, what number does the digit A stand for?", ans: 10, tol: 0, why: "Hex uses 0 to 9, then A = 10, B = 11, up to F = 15." },
      { k: "num", q: "How many bits does one hex digit stand for?", ans: 4, tol: 0, unit: "bits", why: "2^4 = 16, and a hex digit has 16 values." },
      { k: "mc", q: "What does the 0x in 0x1F mean?", a: ["The number after it is in hex", "Zero times the number", "The number is negative", "It is an error"], why: "0x marks a hexadecimal number." },
    ] },
    { title: "Text and decimals", sub: "How letters and fractions are stored", facts: [
      ["Text is stored as numbers too. Unicode gives every character its own number, called a code point. The capital letter A is U+0041, which is 65. The U+ means a Unicode number written in hex.", "The Unicode Standard (Basic Latin chart)"],
      ["UTF-8 is the usual way to store those numbers as bytes. Letters such as A to Z take 1 byte each. Other characters take 2, 3 or 4 bytes: é takes 2 and € takes 3.", "RFC 3629"],
      ["Numbers with a decimal point are usually stored as floating point numbers. Most decimal fractions can't be stored exactly in binary, just as 1/3 can't be written exactly as a decimal: 0.3333 goes on for ever.", "Python tutorial: floating point"],
      ["So 0.1 is stored as a number very close to 0.1, not exactly 0.1. In Python, 0.1 + 0.1 + 0.1 == 0.3 gives False. == asks whether two values are exactly equal.", "Python tutorial: floating point"],
      ["That is why code compares decimals with a tolerance, a small allowed difference, instead of ==. Python's math.isclose() does that.", "Python tutorial: floating point"],
    ], qs: [
      { k: "mc", q: "How does a computer store the letter A?", a: ["As a number: code point 65", "As a picture of the letter", "As the bit pattern A", "It can't store letters"], why: "Unicode gives A the number U+0041, which is 65." },
      { k: "num", q: "In UTF-8, how many bytes does the letter A take?", ans: 1, tol: 0, unit: "bytes", why: "Characters up to U+007F, which includes A to Z, take 1 byte." },
      { k: "num", q: "In UTF-8, how many bytes does the word cat take?", ans: 3, tol: 0, unit: "bytes", why: "Each of c, a and t takes 1 byte: 1 + 1 + 1 = 3." },
      { k: "mc", q: "In Python, what does 0.1 + 0.1 + 0.1 == 0.3 give?", a: ["False", "True", "An error", "0.3"], why: "0.1 is stored as a number very close to it, so the sum is not exactly 0.3." },
      { k: "mc", q: "Why can't 0.1 be stored exactly?", a: ["In binary it goes on for ever, like 1/3 in decimal", "Computers can only store whole numbers", "0.1 is too small", "Python rounds every number"], why: "Most decimal fractions have no exact binary form." },
      { k: "mc", q: "How should code check whether two decimals are equal?", a: ["Allow a small difference, as math.isclose() does", "Use ==", "Compare them as text", "It can't be done"], why: "Tiny storage errors make == unreliable for decimals." },
    ] },
  ];
  const BEGIN_KEY = "begin:software";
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
    if (q.k === "num") {
      return { id: id(), kind: "type", prompt, num: q.ans, tol: q.tol, unit: q.unit, answers: [`${q.ans}${q.unit ? " " + q.unit : ""}`],
        label: "Answer", term: q.unit ? `answer (${q.unit})` : "answer", explain: q.why };
    }
    return null;
  }

  // ---------- calculators ----------
  // Fields: [key, label, default, options, lowest]. lowest 0 allows zero; otherwise above 0.
  const CALC = [
    { id: "frame", name: "Frame budget and fixed timestep", src: "budget = 1000/fps; accumulator steps, 0.25 s clamp and alpha from Gaffer On Games", f: [["fps", "Target fps", 60], ["dt", "Physics step dt (s)", 0.01], ["ft", "This frame's time (s)", 0.035], ["acc", "Left in the accumulator (s)", 0, null, 0]],
      run: (v) => { const t = Math.min(v.ft, 0.25), a = v.acc + t, n = Math.floor(a / v.dt + 1e-9), left = a - n * v.dt;
        return [`Budget: 1000 / ${v.fps} = ${fx(1000 / v.fps, 2)} ms a frame`, `${v.ft > 0.25 ? `Frame clamped from ${v.ft} s to 0.25 s. ` : ""}${n} physics step${n === 1 ? "" : "s"} run`, `Left over ${fx(left, 4)} s, so alpha = ${fx(left / v.dt, 3)}`]; } },
    { id: "tex", name: "Texture memory", src: "w × h × bytes per pixel; Unity: mipmaps add 33%", f: [["w", "Width (px)", 2048], ["h", "Height (px)", 2048], ["b", "Format", 4, [[1, "R8 (1 byte)"], [4, "RGBA8 (4 bytes)"], [8, "RGBA16F (8 bytes)"], [16, "RGBA32F (16 bytes)"]]], ["m", "Mipmaps", 1, [[1, "Full mip chain"], [0, "None"]], 0]],
      run: (v) => { const base = (v.w * v.h * v.b) / 2 ** 20; return [`Base level: ${fx(base, 3)} MiB`, v.m ? `With mips (× 4/3): ${fx((base * 4) / 3, 3)} MiB` : "No mip chain", `Doubling both sides would make it ${fx(base * 4, 2)} MiB`]; } },
    { id: "slo", name: "SLO and error budget", src: "(1 − SLO) × period. Google SRE book: Embracing Risk", f: [["s", "SLO (%)", 99.9], ["d", "Period (days)", 30], ["r", "Requests a day", 2500000]],
      run: (v) => { if (v.s >= 100) return ["An SLO below 100% leaves an error budget; 100% leaves none."]; const f = 1 - v.s / 100;
        return [`Allowed downtime: ${fx(f * v.d * 1440, 2)} minutes in ${v.d} days`, `Error budget: ${n0(Math.round(f * v.r))} failed requests a day`, `A year at this SLO: ${fx(f * 525600, 2)} minutes`]; } },
    { id: "scale", name: "Amdahl's and Little's laws", src: "S = 1/((1 − p) + p/n); L = λW. Formulas not re-checked against their primary sources this cycle", f: [["p", "Parallel share p (0 to 1)", 0.9], ["n", "Cores n", 8], ["l", "Arrivals a second (λ)", 100], ["w", "Time each (W, s)", 0.2]],
      run: (v) => v.p > 1 ? ["p is a share: enter 0 to 1."] : [`Speedup ${fx(1 / (1 - v.p + v.p / v.n), 3)}× on ${v.n} cores`, v.p < 1 ? `No core count gets past ${fx(1 / (1 - v.p), 2)}×` : "Fully parallel: no limit from Amdahl", `In flight: L = ${fx(v.l * v.w, 2)}`] },
    { id: "contrast", name: "Colour contrast (WCAG 2.2)", src: "(L1 + 0.05)/(L2 + 0.05), relative luminance per W3C WCAG 2.2", f: [["fr", "Text red (0–255)", 118, null, 0], ["fg", "Text green", 118, null, 0], ["fb", "Text blue", 118, null, 0], ["br", "Background red", 255, null, 0], ["bg", "Background green", 255, null, 0], ["bb", "Background blue", 255, null, 0]],
      run: (v) => { if ([v.fr, v.fg, v.fb, v.br, v.bg, v.bb].some((x) => x > 255)) return ["Each channel is 0 to 255."];
        const a = lum(v.fr, v.fg, v.fb), b = lum(v.br, v.bg, v.bb), r = (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
        return [`Contrast ${fx(r, 2)}:1`, `Normal text, AA (4.5:1): ${r >= 4.5 ? "passes" : "fails"}`, `Large text and UI parts, AA (3:1): ${r >= 3 ? "passes" : "fails"}`]; } },
    { id: "class", name: "Classifier scores", src: "Precision, recall and F1 from Google ML Crash Course", f: [["tp", "True positives", 40, null, 0], ["fp", "False positives", 10, null, 0], ["fn", "False negatives", 20, null, 0], ["tn", "True negatives", 930, null, 0]],
      run: (v) => { const all = v.tp + v.fp + v.fn + v.tn, d = (x, y) => (y ? fx(x / y, 3) : "undefined (divides by 0)");
        return [`Accuracy ${d(v.tp + v.tn, all)}`, `Precision ${d(v.tp, v.tp + v.fp)} · Recall ${d(v.tp, v.tp + v.fn)}`, `F1 ${d(2 * v.tp, 2 * v.tp + v.fp + v.fn)}`]; } },
    { id: "ints", name: "Integer ranges", src: "Two's complement ranges. The Rust Book, 3.2; JLS 4.2", f: [["n", "Bits", 32, [[8, "8"], [16, "16"], [32, "32"], [64, "64"]]]],
      run: (v) => { const n = BigInt(v.n), lo = -(2n ** (n - 1n)), hi = 2n ** (n - 1n) - 1n, u = 2n ** n - 1n;
        return [`Signed: ${lo.toLocaleString("en-US")} to ${hi.toLocaleString("en-US")}`, `Unsigned: 0 to ${u.toLocaleString("en-US")}`, `${v.n / 4} hex digits; max unsigned is 0x${u.toString(16).toUpperCase()}`]; } },
  ];
  // ---------- mount ----------
  function mount(eng, host, opt) {
    const P = (eng.project.software ||= {});
    P.done ||= {};
    P.calc ||= "frame";
    const side = host.querySelector(".eng-side");
    const guide = side?.querySelector(".eng-guide");
    const save = () => eng.dirty(true, "software");
    const wrap = document.createElement("div");
    wrap.innerHTML = `
      <section class="gd-card cnc-card"><div class="gd-card__body cnc-lessons"></div></section>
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
      [["swlessons", "Lessons"], ["swcalc", "Calculators"]].forEach(([id, label], i) => eng.addTab(id, label, panes[i], i === 0));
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
      for (const [k, label, , , lo] of c.f) {
        const n = parseFloat($(`[data-mf="${k}"]`).value);
        if (!isFinite(n) || (lo === 0 ? n < 0 : n <= 0)) { $(".mech-out").textContent = `Enter a number ${lo === 0 ? "of zero or more" : "above zero"} for "${label}".`; return; }
        v[k] = n;
      }
      $(".mech-out").innerHTML = c.run(v).map(esc).join("<br>");
    }
    on("change", (ev) => {
      if (ev.target.dataset.mc === "pick") { P.calc = ev.target.value; renderCalc(); save(); sfx("select"); }
      else if (ev.target.dataset.mf) calc();
    });
    on("input", (ev) => { if (ev.target.dataset.mf) calc(); });

    // ---------- lessons card ----------
    function renderLessons() {
      const units = unitsFor(opt.role), done = units.filter((u) => P.done[u.id] != null).length;
      $(".cnc-lessons").innerHTML = `
        <h2 class="gd-card__title t-heading">Lessons for ${esc(opt.role)}</h2>
        <div class="gd-progress" role="progressbar" aria-valuemin="0" aria-valuemax="${units.length}" aria-valuenow="${done}" aria-label="Units done"><div class="gd-progress__fill" style="width:${(done / units.length) * 100}%"></div></div>
        <p class="t-small">${done} of ${units.length} units done. Your role's unit first, then the core every software role shares, then your branches. Numbers in worked questions change each time.</p>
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
  window.Engine.kits.software = {
    name: "Software kit",
    tool: "the calculators",
    research: "software engineering",
    next: "Next, the Lessons tab on the right: your role's unit first, then the core every software role shares. The Calculators tab works frame budgets, texture memory, error budgets and more with your own numbers.",
    mount,
    unitsFor,
    trackUnits,
    // The role to suggest when a learner is unsure: it covers the field as a whole.
    general: "Software Engineer",
    // "Before you start" for new learners: three units from scratch. No film yet, so no video.
    beginner: { key: BEGIN_KEY, length: "", blurb: "including how binary counts and how text and decimals are stored",
      titles: BEGIN.map((u) => [u.title, u.sub]), units: beginnerUnits },
    _test: { CODE, CODE_BR, unitsFor, trackUnits, ROLES, CORE, BR, GEN, CALC, fresh, OCC, BEGIN, beginnerUnits },
  };
})();
