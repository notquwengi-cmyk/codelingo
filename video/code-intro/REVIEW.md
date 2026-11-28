# Review

## Creative calls
- Storyline A, "One program, broken and fixed" (see STORYLINES.md): one template, 11 films, so every
  language teaches the same four ideas in the same order.
- Silent, like mech-intro: there is no music or voice source on this machine. Big lines carry the words.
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
- `hyperframes check`: no errors for any of the 11. Kept warnings: `film_silent`, `timeline_track_too_dense`.
- Looked at frame sheets for all 11 (every 5 s). Fixed after the first look: "bytecode for the JVM" and
  "the Python interpreter" touched their box edges (boxes now have 28 px inner padding); JetBrains Mono
  drew C++'s `<<` as a ligature that read like a guillemet (ligatures now off in code).

## Not checked
- Played only in WebView2 on Windows. The WebM/MP4 pair is untested on macOS, Linux, iOS and Android.
- Not watched by a beginner.

## Weakest shot
- The runs scene is three boxes and two arrows. It says what happens but shows nothing happening inside the tool.
