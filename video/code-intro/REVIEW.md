# Review

## Creative calls
- Storyline A, "One program, broken and fixed" (see STORYLINES.md): one template, 11 films, so every
  language teaches the same four ideas in the same order.
- Sound effects, no voice or music. Big lines carry the words. Each sound has a cause on screen: a click when
  the program runs, a key press as the highlight steps or a quote goes, a buzz under "Error on line N", typing
  when a line types in, a pop as each box of the runs scene arrives. 14 sounds in 52 s.
- The app ships 1280 x 720 copies: WebM (VP9, crf 44) first and MP4 (H.264, crf 26) second.

## Choices made where official sources differ (details in SOURCES.md)
- **Java:** the Oracle tutorial's class form (`System.out.println("Hello World!")`), not the JDK 25
  `void main() { IO.println(...) }` form from dev.java. The class form runs on every JDK and matches the
  `System.out.println` the lessons use.
- **Python:** python.org's own sample, `print("Hello, I'm Python!")`. docs.python.org has no hello program.
- **JavaScript:** `console.log("Hello world");`, MDN's Console API example with the string written in
  place of its variable. MDN never shows the exact one-line form.
- **Rust:** `println!("Hi");` in the order scene, not the lessons' `println!("{}", "Hi");`. Both are valid;
  the short form is the Rust Book's.
- **Ruby:** the only official hello is typed into IRB. The film shows the same line as a file.
- **Swift:** the tool is "the Swift compiler", because no page checked names `swiftc`.
- **Capitalisation of "Hello, world"** follows each language's own page.

## Measured
- `hyperframes check`: no errors for any of the 11. Kept warning: `timeline_track_too_dense`.
- Looked at frame sheets for all 11 (every 5 s). Fixed after the first look: "bytecode for the JVM" and
  "the Python interpreter" touched their box edges (boxes now have 28 px inner padding); JetBrains Mono
  drew C++'s `<<` as a ligature that read like a guillemet (ligatures now off in code).

- Sound placement: each sound starts so its measured peak lands one frame after its picture. All 22 shipped
  files (11 MP4, 11 WebM) were measured with `hyperframes audio`: every one has its sound groups at the cue times
  (52 s films: 1.0, 1.5, 10.4, 11.6, 17.4, 18.0, 25.2, 25.6, 27.8, 28.9, 30.0, 38.3 s; 60 s films shift the last
  four by 8 s), true peak -1.5 dBTP, no clipping.

## Not checked
- The sound was measured, not heard.
- Played only in WebView2 on Windows. The WebM/MP4 pair is untested on macOS, Linux, iOS and Android.
- Not watched by a beginner.

## Sound sources
- click, key-press, error, pop and typing from the media-use skill's bundled set, all from Pixabay under the
  Pixabay Content License (commercial use, no attribution needed). The license forbids sharing the files on
  their own, so `assets/sfx/*.mp3` is gitignored; they ship only mixed into the films.

## Weakest shot
- The runs scene is three boxes and two arrows. It says what happens but shows nothing happening inside the tool.
