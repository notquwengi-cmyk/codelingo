Review of the rendered film (static/videos/cnc-intro.*).

- hyperframes check: clean after two fixes: data-hold on text clips that sat still too long, and a
  butt cap on a hidden dashed line that had a round cap.
- Snapshot review: the cutter first came apart from the spindle on the rapid. Fixed by grouping the
  spindle with the tool and making the G00 move vertical (y -60 changed to y 70).
- Numbers checked against their sources: 25.4 mm (NIST, exact), 50.8 mm (computed), 49.7-50.3 mm
  (ISO 2768-1 m, computed), +/-0.02 mm (Mitutoyo), 4584 RPM (12 x 600 / (pi x 0.5) = 4583.7, rounded).
- Output: WebM 587,360 bytes, 68.008 s, audio peak -1.5 dB; MP4 562,682 bytes; poster frame at 37 s.
- Re-cut on 2026-11-29 (68 s to 72 s): plain lines under the symbols, in red bold where the symbol is.
  units 10-26 adds "± means plus or minus"; measure 26-35 adds "±0.02 mm: the true size can be up to
  0.02 mm bigger or smaller"; cut 35-50 holds the speed beat 2 s longer for "RPM is turns per minute.
  SFM is how fast the cutting edge moves" and "D is the cutter's diameter, π is about 3.14". Safety
  starts at 50, the ending at 66. Snapshots at 23, 31, 37.5, 39.5, 46 and 71.75 s: no overlaps.
  New output: MP4 72.0 s, WebM 72.008 s. The old poster frame is kept.
- In the app (first cut): the Before you start card said "1 min 8 s video and 6 short lessons", the WebM loads and
  plays, and "Read it instead" shows the same lines with the same sources.
- Played only on Windows (WebView2). The MP4 is there for webviews without WebM; not tested there.
