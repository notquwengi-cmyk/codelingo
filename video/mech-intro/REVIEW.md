# Review

## Creative calls
- Built storyline A, "The wrench": one ink drawing on Codelingo paper that rebuilds itself. B (first shift) and C (dive into a bike) are in STORYLINES.md.
- No narration and no music: there is no music source on this machine. Large lines carry the words, and every number has its source on screen.
- 69 s, 1920 x 1080 at 30 fps; the app ships 1280 x 720 copies in `static/videos/`: WebM (VP9) for every platform and H.264 MP4 as the fallback.

## Measured
- `hyperframes check`: no errors. Warnings kept on purpose:
  - `film_silent`: silent by choice (see above). The app labels the video "no sound".
  - `timeline_track_too_dense`: 4 to 9 timed elements per scene, kept so each scene stays one file.
  - Reading holds over 3 s carry `data-hold`.
- Snapshots looked at: 0.5, 2, 6, 17, 22, 30, 32.5, 36, 39, 49, 55, 59, 60, 62, 66 and 68.75 s.
- Fixed after the first look: the shrunken wrench covered the RUN light; the gauge needle overshot zero; tag text was under the 28 px floor.

## Not checked
- Nothing was heard (there is no sound). Not watched on a phone.

## Weakest shot
- 4.6 to 8.6 s: the O*NET line plays over a still wrench. With more time, the drawing would show one of the O*NET tasks (a blueprint) there.

## Sources on screen
- O*NET 17-2141.00. OpenStax University Physics Vol. 1, 5.4 (1 N = 1 kg.m/s2, w = mg, g = 9.80 m/s2) and 10.7 (moment).
- NIST SI prefixes. OSHA 29 CFR 1910.147.
- "Computed" marks 98 N (10 x 9.80) and 50 x 0.50 = 25.
