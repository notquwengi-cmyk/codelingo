# Review

## Creative calls
- Built storyline A, "The wrench": one ink drawing on Codelingo paper that rebuilds itself. B (first shift) and C (dive into a bike) are in STORYLINES.md.
- Sound effects, no narration or music. Large lines carry the words, and every number has its source on screen.
  14 sounds, each on a visible action: whooshes as arrows, the dimension line and the handle move; clicks as the
  wrench stops, the light goes off, the lever reaches OFF and the padlock lands; a low thud for the 10 kg weight;
  pops on the two answers; a dull key press on the start button that starts nothing.
- 75 s, 1920 x 1080 at 30 fps; the app ships 1280 x 720 copies in `static/videos/`: WebM (VP9) for every platform and H.264 MP4 as the fallback.

## Measured
- `hyperframes check`: no errors. Warnings kept on purpose:
  - `timeline_track_too_dense`: 4 to 9 timed elements per scene, kept so each scene stays one file.
  - Reading holds over 3 s carry `data-hold`.
- Sound: both shipped files measured with `hyperframes audio`. Clicks, thud, pops and the key press have onsets at
  1.5, 3.8, 21.5, 30.3, 36.5, 52.7, 54.7, 55.8 and 58.6 s. The five whooshes have soft attacks the onset finder
  skips, so their windows were checked with ffmpeg: about -8 dB each, against -91 dB in a quiet stretch.
  True peak -1.5 dBTP, no clipping.
- Snapshots looked at: 0.5, 2, 6, 17, 22, 30, 32.5, 36, 39, 49, 55, 59, 60, 62, 66 and 68.75 s.
- Fixed after the first look: the shrunken wrench covered the RUN light; the gauge needle overshot zero; tag text was under the 28 px floor.

## Not checked
- The sound was measured, not heard. Not watched on a phone.

## Sound sources
- whoosh-short, click, key-press, pop and impact-bass-1 from the media-use skill's bundled Pixabay set
  (Pixabay Content License; not shared on their own, so `assets/sfx/*.mp3` is gitignored).

## Weakest shot
- 4.6 to 8.6 s: the O*NET line plays over a still wrench. With more time, the drawing would show one of the O*NET tasks (a blueprint) there.

## Sources on screen
- O*NET 17-2141.00. OpenStax University Physics Vol. 1, 5.4 (1 N = 1 kg.m/s2, w = mg, g = 9.80 m/s2) and 10.7 (moment).
- NIST SI prefixes. OSHA 29 CFR 1910.147.
- "Computed" marks 98 N (10 x 9.80) and 50 x 0.50 = 25.

## Re-cut (2026-11-29)
- The force scene grew from 22 s to 28 s. Under each symbol a plain line says what it means: m/s2 (how fast speed changes), w = mg (weight = mass x g, g about 9.8), 10^-3 (one thousandth, so 1 mm = 0.001 m) and N.m (how hard a push turns the bolt).
- Every later scene and sound effect moved 6 s; each sound still peaks one frame after its picture.
- Checked: `hyperframes check` 0 errors (the same 5 density warnings as before); frames at 19, 25, 31, 37.5 and 41 s show no overlaps.
