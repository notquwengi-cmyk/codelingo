Review of the rendered film (static/videos/cnc-intro.*).

- hyperframes check: clean after two fixes: data-hold on text clips that sat still too long, and a
  butt cap on a hidden dashed line that had a round cap.
- Snapshot review: the cutter first came apart from the spindle on the rapid. Fixed by grouping the
  spindle with the tool and making the G00 move vertical (y -60 changed to y 70).
- Numbers checked against their sources: 25.4 mm (NIST, exact), 50.8 mm (computed), 49.7-50.3 mm
  (ISO 2768-1 m, computed), +/-0.02 mm (Mitutoyo), 4584 RPM (12 x 600 / (pi x 0.5) = 4583.7, rounded).
- Output: WebM 587,360 bytes, 68.008 s, audio peak -1.5 dB; MP4 562,682 bytes; poster frame at 37 s.
- In the app: the Before you start card says "1 min 8 s video and 6 short lessons", the WebM loads and
  plays, and "Read it instead" shows the same lines with the same sources.
- Played only on Windows (WebView2). The MP4 is there for webviews without WebM; not tested there.
