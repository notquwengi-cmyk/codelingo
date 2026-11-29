GOAL:    a complete beginner can say what a force, a newton, a moment and lockout are, and why a long wrench is easier.
OUTPUT:  HyperFrames, 1920 x 1080, 30 fps; shipped in the app as a 1280 x 720 H.264 file.
TIME:    75 s x 30 = 2250 frames. Sound effects on visible actions; no voice or music.
LOOK:    the Codelingo (Gumdrop) paper: ground #f4efe4 flat, ink #2e2a24, muted ink #645b4e, construction lines #8f8068.
         Forces only in cherry #c22a3a. The answer number only on a sun #ffd75a highlight. Status light clover #44a61c.
         Nunito 800: lines 72 px, labels 44-56 px, sources 30 px in muted ink. Left-aligned at x = 140.
         Medium: an engineer's ink sketch on paper. Strokes 6 px ink, parts filled #fffaf0, recesses #e6ddca. No shadows, no grain.
OBJECTS: hex bolt (hexagon, recessed fill) in a box-end wrench ring; flat handle with a round end;
         force arrow (shaft and solid head); a 10 kg block on a string; dimension line with end ticks;
         a machine body with a status light, a pressure gauge, a start button; a disconnect box with an ON/OFF lever;
         a padlock (shackle and body) and a tag that says DO NOT OPERATE.
MOTION:  enter power3.out 15 f; lines wipe in left to right (clip-path) in 15 f; exits 6 f opacity.
         Strokes draw with dashoffset, 15-24 f. Weight drops on back.out(1.6). The answer lands with back.out(1.4) from 0.94.
SHOTS:   hook 0-12: wrench already drawn; arrow pushes, wrench turns 14 degrees and returns; question, then O*NET line.
         force 12-40: arrow + 100 N; newton; 10 kg weight = 98 N (computed); dimension 0.25 m = 250 mm; 100 x 0.25 = 25 N.m.
         Each symbol gets a plain line under it 0.5 s after its beat (m/s2, w = mg, 10^-3, N.m), and its beat holds 5-6 s to read it.
         longer 40-53: handle doubles, arrow halves to 50 N, equation swaps to 50 x 0.50 = 25 N.m; answers the hook.
         safety 53-69: drawing shrinks onto a machine; six OSHA steps play as actions; "A stop button is not a lock".
         end 69-75: "Measure the force. Check the units. Lock out first."
BANNED:  dark void, glow, particles, gradients, glass cards; serif display, italic accents, mono caps labels, pills;
         everything centred; fade-and-slide-up on every element; three cards in a row; bullet lists; icons in circles;
         a logo end card; any number without a source or a "Computed" mark.
QA:      t=0.5 (thumbnail: wrench + arrow), 6, 17, 30, 32.5, 38, 42, 55, 59, 66.
SOURCES: O*NET 17-2141.00 summary; OpenStax University Physics Vol. 1 5.4 (w = mg, g = 9.80 m/s2, 1 N = 1 kg.m/s2) and 10.7 (moment);
         NIST SI prefixes (milli = 10^-3); OSHA 29 CFR 1910.147 (six steps; push buttons are not energy-isolating devices).
