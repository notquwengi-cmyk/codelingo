GOAL:    someone who has never coded can say what a program is: exact instructions, run top to bottom,
         turned into something the computer runs, with comments for people. One film per built-in language.
OUTPUT:  HyperFrames, 1920 x 1080, 30 fps. The app ships 1280 x 720 copies: WebM (VP9) first and MP4 (H.264)
         second, because wry uses a different webview on each platform. Text version in static/videos/code-intro.json.
BUILD:   one template (gen.py) and one data file (langs.json). `python gen.py <id>` writes index.html and
         compositions/ for that language; transcript.py writes the text versions from the same data, and a "Words and symbols in the video" list for each language (only the words that film says).
TIME:    52 s, or 60 s for languages whose hello program has wrapper lines (Rust, Java, C++, Go, Kotlin). Sound effects on visible actions; no voice or music.
LOOK:    the Codelingo (Gumdrop) paper, as in mech-intro: ground #f4efe4, ink #2e2a24, muted #645b4e,
         card #fffaf0 with a 6 px ink border, output panel #e6ddca. Highlight sun #ffd75a at 60%. Errors cherry #c22a3a.
         Nunito 800: lines 72 px at x = 140, y = 104; sources 30 px at y = 986. Code in JetBrains Mono, size fitted
         to the longest line (40 px at most).
SHOTS:   hook 9 s: the official hello program and its output; "This is a whole X program"; what the language is for.
         order 7.5 s: Hi and Bye print in turn as the highlight steps down.
         exact 11 s: the closing quote goes, a red squiggle, "Error on line N"; the quote comes back and it runs.
         frame 8 s (wrapper languages only): the wrapper lines dim; "Lessons show just the lines that matter".
         runs 10 s: hello.ext -> tool -> product ("which you can then run") or -> output.
         comment 8.5 s: a comment line types in; the output does not change.
         ending 6 s: "Exact instructions, run in order. That's a program."; "Next: the Start here lesson in X".
RULES:   no install or run commands on screen (they differ by OS and version). The error text is generic, with a
         caption that every tool words errors its own way. "The frame around them" makes no claim that every
         program needs a class or main (Java 25 compact files, C# top-level statements and Swift need neither).
SOURCES: every "for", "runs" and comment line names its page on screen. Notes and quotes:
         SOURCES.md in this folder (official pages, checked 2026-11-28).
