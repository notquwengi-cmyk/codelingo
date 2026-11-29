# Codelingo

Learn to code in any language, a few minutes a day. Codelingo is a desktop app: a Rust server (tiny_http) holds the course, the spaced-repetition scheduler and your progress, and a native window (wry/tao) shows a Gumdrop-styled UI.

## Run

    cargo run --release

This opens the Codelingo window. The UI is also served at http://localhost:8137. Progress is saved in `data/progress.json`.

- `PORT`: the port to listen on (default 8137)
- `CODELINGO_DATA`: the data folder (default `data`)
- `ANTHROPIC_API_KEY`: optional. Turns on "any other language": the Claude API writes a syntax table for the language, and the same curriculum renders from it. Generated languages are saved in `data/langs/`.

If you build inside a very deep folder on Windows and hit "The system cannot find the path specified", set `CARGO_TARGET_DIR` to a short path.

## App language

The globe button switches the language the app talks to you in. Code, numbers and units stay as they are.

- Built in, no key needed: Chinese (Simplified), Turkish, Greek, Spanish, Arabic and Russian. These cover the screens and the Start here lesson.
- Any other language, and the lessons themselves: set `ANTHROPIC_API_KEY`. Claude translates each piece of text the first time it appears, and it's saved in `data/i18n/`.
- Right-to-left languages such as Arabic flip the layout. Code stays left to right.

The translations were made by a model and haven't been checked by native speakers.

## Teaching methods built in

- Worked example first, then faded practice: predict the output, fill the blank, build the code (Parsons problems), and typed and written answers.
- Retrieval practice with immediate, elaborated feedback. The correct answer is always shown.
- Mastery: a missed question comes back later in the same lesson.
- New examples on replay: replaying a language lesson gives new values (numbers, words, list items, loop counts) and a different extra question per unit, so you practise the idea, not the answer.
- Spaced repetition (SM-2 style) with interleaved review across units.
- Small lessons and gentle motivation: a daily streak with its own screen after the first lesson of each day, a daily XP goal, hearts you earn back by practising, and gems. A lesson pays 5 gems and a hint costs 3.
- Placement check for people who already code.

## For complete beginners

- **Start here:** a free nine-step first lesson (no hearts) that explains what a program is, what quotes and comments do, and how lessons work, before Unit 1.
- **Before you start:** in the CNC, mechanical and software engines, people who say they are new get short free lessons on the field's basics first (CNC and mechanical with an intro film). Every symbol is explained the first time it appears, and worked answers show each step.
- **Tap a word to see what it means.** Code and engineering terms in a lesson are underlined, up to four per screen, with a one-line plain meaning.
- **One free retry on a near miss.** If a typed answer is only a little off (a stray quote, a capital letter), you get another go without losing a heart.
- **50/50:** on questions with four or more options, spend a hint's worth of gems to remove two wrong ones.
- **Comments are ignored** when written code is checked.
- **Formulas as code.** The mechanical and software lessons ask you to write formulas such as `stress = F / A` as code. The checker works your formula out at random inputs, so any correct arrangement passes, and it explains missing `*`, wrong capitals and brackets.

## Rewards

- **Answers in a row:** a run of three or more shows a chip. A best run of 5 or 10 in a lesson adds bonus XP.
- **Done screen recap:** the questions you missed, with their answers, under "Worth another look".
- **Profile:** your stats, 14 badges, and a shop. Gems buy a heart refill (10) or a streak freeze (20, hold up to 2). Each freeze covers one missed day. Gems are only earned, never sold.
- **Dark mode follows the system** until you pick one in the app.
- **Engine undo and redo** (Ctrl+Z, Ctrl+Y) for scene edits.

## Engines

There is a learning engine for each of 12 fields (CNC, mechanical, CAD, electrical, embedded, software, automation, manufacturing, computer science, vehicles, testing and hybrid careers). In each engine you pick a role, switch between 2D and 3D views, and build and script small scenes or games. While a scene plays you can pause it and step it one frame at a time, scripts can use `world.random()` and `world.sound()`, arrow keys nudge the selected object and Ctrl+D copies it, and a scene can be saved and opened as a file or saved as a picture. "Full view" (or F) makes the view fill the screen. On touch screens, pinch zooms, two fingers pan and on-screen arrow and Space keys appear while a scene plays. The whole app can go full screen from a switch on the lessons screen, or with F11 in the desktop app.

The CNC engine adds a kit:

- A G-code simulator with a controller switch (Fanuc-style, Haas and LinuxCNC mills; Fanuc lathe systems A, B and C, Haas and LinuxCNC lathes). It checks for crashes, rapids into stock, missing feed rates and other common mistakes, and supports roughing, finishing and threading cycles.
- Lessons for all 37 CNC roles: a shared core (drawings, measurement, shop math, safety, G-code) plus specialist units, with multiple-choice, numeric, typed and simulator questions. Lessons that rest on gaps in the research are marked.
- A material model: the simulator carves the stock as the program runs, shows the result as a depth map (mill) or turned profile (lathe) and in 3D, and checks rapids against what's actually left.
- Part challenges: face, pocket, slot, holes and step on the mill; face, turn and two steps on the lathe. Your program is graded against the cut model, and wrong spots are marked.
- Playback with a block slider and speed control, cycle time with an optional rapid rate, a plain-language explanation of every line, and a library to save and load your programs.
- A speeds and feeds calculator.
- Your own machines: make a mill or lathe with its travel, max RPM, feed and tool count, and the simulator checks programs against them. Import an STL or OBJ model of your machine to see it in the 3D view, and export or import a machine as a file.

- Field tools above the view: machine, stock (mill blocks and plate, lathe bars), fixture and tool presets, and a "Facing job" button that sets up a 3 x 2 x 1 in block in a vise with a ready program. A new CNC project starts there.

The kit sits in tabs on the right side (Simulator, Machine, Lessons, Feeds and Objects), so there's no long scroll. The CNC engine has its own look: a graphite control panel with amber readouts.

The mechanical engine adds a kit too:

- Lessons for all 35 mechanical roles. A shared core of 15 beginner units (units and measuring, statics, materials, stress and strain, bending and buckling, motion, machine elements, drawings and GD&T, making parts, thermodynamics, fluids, hydraulics and pneumatics, heat transfer, the design process, safety and quality), then specialist branches such as reliability, lean production, robots, commissioning, validation, simulation, tooling and stress analysis. Every fact has a source, worked numbers say they were worked from the formula, and some questions ask you to spot a printed mistake in a textbook.
- Calculators for stress and stretch, beam deflection, column buckling, gear pairs, bearing life, hydraulic cylinders, bolt torque, heat through a wall, and OEE with availability.

- Parts you place from the toolbar: a beam, a gear pair, a shaft and a bolt. Select one and the Parts tab shows its numbers and live readouts (reactions, bending stress, factor of safety, gear ratio and speeds, shaft shear, bolt torque), each with its source. Drag a beam's load and the numbers change; press Play and the gears turn at 1/100 speed. A new project starts with a loaded beam and a gear pair.

The kit sits in Lessons, Parts, Calculators and Objects tabs on the left. The mechanical engine has its own look: a drafting table with a vellum sheet and a blue grid.

The software engine adds a kit, with game development first:

- Lessons for all 40 software roles. A shared core of 8 units (numbers in binary, floating point, text and data formats, what operations cost, Git and versions, testing, security, HTTP), then 19 branches: game loops, 3D maths and collisions, rendering, player safety and licences, memory and concurrency, compilers, languages, numerical methods, web, databases, mobile and desktop, architecture, testing, reliability, cloud, security, reverse engineering, machine learning and AI applications. Roles whose daily work has no official description are marked as research gaps.
- "Before you start" for people new to software: three short lessons, with no film yet, on bits and bytes, binary counting, negative numbers and hex, and how text and decimals are stored. Every symbol, such as ^ and 0x, is explained before it is used.
- Calculators for frame budget and fixed timestep, texture memory, SLO and error budget, Amdahl's and Little's laws, colour contrast (WCAG 2.2), classifier scores and integer ranges.

Each of the 11 built-in languages has a short intro film on the course path, made with HyperFrames: its official hello program runs, breaks on one missing quote and runs again, then the film shows how that language's tool runs code and what comments are. Every fact names its source on screen. The films ship as WebM and MP4 so each platform's webview can play one, and "Read it instead" gives the same content as text. A "Words and symbols in the video" list under each film explains the words it uses, such as compile, interpreter and bytecode.

Learners who say they are new to CNC start with their own "Before you start": a 72-second film (units, tolerances, measuring, speed, the first G-code lines and lockout) and six beginner lessons, including putting a micrometer reading and the lockout steps in order. The film says on screen what ±, RPM, SFM, D and π mean, a word list sits under it, every term in the lessons is explained before it is used, and worked answers show each step. In the engine, a four-step guide has beginners load a program, run it, step through one line and change a number.

Learners who say they are new to mechanical engineering start with "Before you start": a 75-second motion design video made with HyperFrames (sound effects, no voice, every number with its source, every symbol explained on screen) and six beginner lessons that explain units, powers of ten, how to read a formula, forces, turning effects, stress and lockout from scratch, each with worked examples. They are written for someone of about 14 with no engineering: every term and symbol is explained the first time it appears, and a word list under the video covers the symbols it uses. In the engine, a four-step guide has beginners move a beam's load and push it past its factor of safety, with each readout saying what the number means. Students see it folded as a refresher, and people who work in the field get every role-track unit open.

CNC, mechanical and software roles also get a playable role track on the lessons screen: five units (field basics, tools of the role, everyday tasks, safety and quality, and one job from print to measured part) built from the same research, with a source under every fact. They play in the main lesson player, so they use hearts, mastery re-asks and the SRS. Worked-math questions get new numbers every time (the formula and stated constants stay as sourced), questions come in a new order, and about a third of multiple-choice questions ask you to judge one given answer instead. Practice mixes due track cards in with language cards and draws the rest at random, weighted toward shaky ones, so two sessions in a row differ.

The simulator is for learning. Always prove out a program on a real machine following its manual.

## Workshop

The Workshop (from the Engines screen) keeps CNC programs (.nc, .tap, .gcode, .ngc, .txt), STL and OBJ models, engine scenes and CNC machine files on this computer, in `data/workshop`. Add files with an optional note, then open one: programs go into the CNC simulator, models and machines into the CNC Machine tab, and scenes into the engine you picked. You can also drop files onto the page, or save a scene or CNC program straight from an engine with "Save to workshop". There are no accounts and no server: to share, tick files and save them as one `.clws` file, and whoever gets it adds it with Import.

## Discord status

While Discord is running, Codelingo can show what you're doing as your Discord status, for example "Lesson: Say hello · Learning Python". Switch it off with **Show on Discord** at the bottom of the lessons screen.

It talks to Discord's local pipe directly and needs a Discord application id. Set `CODELINGO_DISCORD_ID` when building (`cargo build --release` bakes it in) or when running the app. With no id the toggle is hidden and nothing is sent. For the status image, upload `assets/icon-512.png` to the Discord application as an art asset named `codelingo`.

## App icon

The icon is Tab, the mascot, on a paper tile. `assets/icon.svg` is drawn for 48 px and up, and `assets/icon-small.svg` drops the braces and mouth so 16 to 32 px stay readable. `assets/codelingo.ico` holds both at 16 to 256 px, and `build.rs` links it into the Windows exe with `windres` (or `rc` on MSVC). Without either tool the app builds without an icon.

## Third-party code

Three.js (MIT) is vendored in `static/vendor/` with its licence.

## Licence

MIT. See `LICENSE`.
