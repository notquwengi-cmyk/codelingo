GOAL:    a complete beginner can say what CNC operators do, convert inches to millimetres, read a tolerance,
         trust a caliper only to its accuracy, say what G00 and G01 do, and why a stop button is not a lock.
OUTPUT:  HyperFrames, 1920 x 1080, 30 fps; shipped in the app as WebM (VP9/Opus) and MP4 (H.264), poster at 37 s.
TIME:    72 s x 30 = 2160 frames (re-cut on 2026-11-29 from 68 s). 11 sound effects on visible actions; no voice or music.
LOOK:    the same paper as mech-intro: ground #f4efe4, ink #2e2a24, muted ink #645b4e, construction lines #8f8068,
         parts #fffaf0, recesses #e6ddca. Danger only in cherry #c22a3a, the answer number only on sun #ffd75a,
         status light clover #44a61c. Nunito 800. No shadows, no grain.
SHOTS:   hook 0-10: a block and a cutter; "A CNC machine cuts metal by following numbers"; O*NET 51-9161.00.
         units 10-26: 1 in = 25.4 mm exactly (NIST); 2.000 in = 50.8 mm (computed); 50 +/- 0.3 mm (ISO 2768-1 m).
         measure 26-35: caliper shows 0.01 mm, accurate to +/-0.02 mm (Mitutoyo).
         cut 35-50: RPM = 12 x SFM / (pi x D), 600 SFM and 0.5 in = 4584 RPM (computed, UPenn formula);
                    Z along the spindle (ISO 841); G00 rapid in the air, G01 Z-0.1 F10. cuts (LinuxCNC).
                    The spindle and cutter move as one group; the rapid is vertical.
         safety 50-66: adapted from mech-intro without the wrench: stop button is not a lock; the six
                    OSHA 29 CFR 1910.147 steps; padlock and DO NOT OPERATE tag.
         ending 66-72: "Check the units. / Measure honestly. / Lock out first."
BANNED:  emoji, stock gradients, glow, a voice reading the screen, any number without its source line.
