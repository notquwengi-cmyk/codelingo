"""Builds the "Before you start" video for one coding language as a HyperFrames project.

    python gen.py <language id>      writes index.html and compositions/ for that language

The facts per language live in langs.json, each with its source. Every language gets the
same film: its official hello world runs, then order, exactness, the frame around lessons'
lines (when the language has one), how its tool runs code, and comments.
"""
import html, json, os, sys

HERE = os.path.dirname(os.path.abspath(__file__))
INK, MUT, LN, PAP, P2, P3, RED, SUN, GRN, SKY = '#2e2a24', '#645b4e', '#8f8068', '#f4efe4', '#fffaf0', '#e6ddca', '#c22a3a', '#ffd75a', '#2b8411', '#0e4677'
E = html.escape

# Bundled Pixabay sound effects (media-use skill), measured with `hyperframes audio`:
# file length, peak time and the leading silence to trim, in seconds.
FX = {'click': (0.366, 0.073, 0), 'key-press': (0.4, 0.076, 0), 'pop': (0.72, 0.12, 0),
      'error': (1.62, 0.745, 0.58), 'typing': (1.5, 0.457, 0.43)}

CSS = f'''
#root{{position:absolute;inset:0;background:{PAP};font-family:Nunito;color:{INK};overflow:hidden}}
.line{{position:absolute;left:140px;top:104px;width:1640px;font:800 72px/1.12 Nunito;color:{INK}}}
.line span,.src span{{display:inline-block}}
.src{{position:absolute;left:140px;top:986px;width:1640px;font:800 30px/1.2 Nunito;color:{MUT}}}
.card{{position:absolute;left:140px;top:250px;width:1040px;background:{P2};border:6px solid {INK};border-radius:24px;box-shadow:0 6px 0 #d6c9ad}}
.cl{{font-variant-ligatures:none;position:absolute;left:40px;white-space:pre;font-family:"JetBrains Mono";font-weight:700;color:{INK}}}
.cl .s{{color:{GRN}}} .cl .c{{color:{MUT}}}
.hlbar{{position:absolute;left:14px;right:14px;border-radius:10px;background:rgba(255,215,90,0.6)}}
.out{{position:absolute;left:1240px;top:250px;width:540px;height:300px;background:{P3};border:6px solid {INK};border-radius:24px}}
.out .lab{{position:absolute;left:32px;top:22px;font:800 30px Nunito;color:{MUT}}}
.out .tx{{position:absolute;left:32px;top:84px;white-space:pre;font:700 40px/1.4 "JetBrains Mono";color:{INK}}}
.box{{position:absolute;background:{P2};border:6px solid {INK};border-radius:24px;font:800 44px/1.2 Nunito;color:{INK};display:flex;align-items:center;justify-content:center;text-align:center;padding:0 28px}}
.arrow{{position:absolute;height:8px;background:{INK};border-radius:4px}}
.arrow::after{{content:"";position:absolute;right:-6px;top:-14px;border-left:28px solid {INK};border-top:18px solid transparent;border-bottom:18px solid transparent}}
.squig{{position:absolute;height:6px;background:{RED};border-radius:3px}}
'''


def hilite(text, cm):
    """Colours strings and a trailing comment. Plain enough for hello-world sized code."""
    out, i, n = [], 0, len(text)
    while i < n:
        if text.startswith(cm, i):
            out.append(f'<span class="c">{E(text[i:])}</span>'); break
        ch = text[i]
        if ch == '"':
            j = text.find('"', i + 1)
            j = n - 1 if j < 0 else j
            out.append(f'<span class="s">{E(text[i:j + 1])}</span>'); i = j + 1; continue
        out.append(E(ch)); i += 1
    return ''.join(out)


class Scene:
    def __init__(s, sid, dur):
        s.id, s.dur, s.html, s.js, s.sfx = sid, dur, [], [], []

    def fx(s, name, t, vol=0.35, dur=None):
        """A sound effect from assets/sfx/, at scene time t. Played from the root composition."""
        s.sfx.append((name, t, vol, dur))

    def line(s, name, text, t, d, cls='line', out=True):
        i = f'{s.id}-{name}'
        hold = ' data-hold' if d >= 3.5 else ''
        s.html.append(f'<div id="{i}" class="clip {cls}"{hold} data-start="{t}" data-duration="{d}"><span>{text}</span></div>')
        s.js.append(f'tl.fromTo("#{i} span",{{clipPath:"inset(-20% 100% -20% 0%)"}},{{clipPath:"inset(-20% 0% -20% 0%)",duration:0.5,ease:"power3.out"}},{t});')
        if out:
            s.js.append(f'tl.to("#{i} span",{{opacity:0,duration:0.2,ease:"power1.in"}},{round(t + d - 0.24, 2)});')

    def tw(s, code):
        s.js.append(code)

    def write(s, D):
        open(f'{D}/compositions/{s.id}.html', 'w', encoding='utf-8').write(f'''<template>
<style>{CSS}</style>
<div id="root" data-composition-id="{s.id}" data-width="1920" data-height="1080">
{chr(10).join(s.html)}
</div>
<script>
const tl = gsap.timeline({{ paused: true }});
{chr(10).join(s.js)}
window.__timelines["{s.id}"] = tl;
</script>
</template>
''')


def build(L, D):
    os.makedirs(f'{D}/compositions', exist_ok=True)
    for f in os.listdir(f'{D}/compositions'):
        os.remove(f'{D}/compositions/{f}')
    name, cm = L['name'], L['comment']
    p = lambda t: L['print'].replace('$', f'"{t}"')
    pre, post, ind = L['pre'], L['post'], L['indent']
    hello = pre + [ind + L['hello_line']] + post
    two = pre + [ind + p('Hi'), ind + p('Bye')] + post
    rows = len(two) + 1
    longest = max(len(x) for x in hello + two + [ind + cm + ' says hello'])
    fs = min(40, int(960 / (longest * 0.6)))
    lh = int(fs * 1.55)
    top = 40
    card_h = top * 2 + lh * rows
    y = lambda k: top + k * lh
    body0 = len(pre)

    def card(sid, lines, extra='', hid=None, cid='card'):
        """lines: list of (text, element id suffix, style)"""
        h = [f'<div id="{sid}-{cid}" class="card" style="height:{card_h}px">']
        h.append(f'<div id="{sid}-hl" class="hlbar" style="top:{y(body0) - 6}px;height:{lh + 4}px;opacity:0"></div>')
        for k, (t, suf, st) in enumerate(lines):
            h.append(f'<div id="{sid}-{suf}" class="cl" style="top:{y(k)}px;font-size:{fs}px;line-height:{lh}px;{st}">{hilite(t, cm)}</div>')
        h.append(extra + '</div>')
        return ''.join(h)

    def outp(sid, texts):
        h = [f'<div id="{sid}-out" class="out"><div class="lab">Output</div>']
        for suf, t, st in texts:
            h.append(f'<div id="{sid}-{suf}" class="tx" style="{st}">{E(t)}</div>')
        return ''.join(h) + '</div>'

    hl = lambda sid, k, t: f'tl.to("#{sid}-hl",{{y:{(k - body0) * lh},opacity:1,duration:0.25,ease:"power2.out"}},{t});'
    shows = lambda sel, t: f'tl.fromTo("{sel}",{{opacity:0}},{{opacity:1,duration:0.2}},{t});'
    hides = lambda sel, t: f'tl.to("{sel}",{{opacity:0,duration:0.2}},{t});'
    typed = lambda sel, t, d=0.6: f'tl.fromTo("{sel}",{{clipPath:"inset(0% 100% 0% 0%)"}},{{clipPath:"inset(0% 0% 0% 0%)",duration:{d},ease:"steps(12)"}},{t});'
    scenes = []

    # ---------- hook ----------
    s = Scene('hook', 9)
    s.html.append(card('hook', [(t, f'c{k}', '') for k, t in enumerate(hello)]))
    s.html.append(outp('hook', [('o1', L['hello_out'], '')]))
    s.line('l1', f'This is a whole {E(name)} program', 0.15, 3.5)
    s.tw(hl('hook', body0, 1.0)); s.fx('click', 1.0, 0.7)
    s.tw(typed('#hook-o1', 1.5)); s.fx('typing', 1.5, 1.2, 0.6)
    s.line('l2', E(L['for']), 3.8, 5.2)
    s.line('s2', E(L['for_src']), 3.8, 5.2, cls='src')
    scenes.append(s)

    # ---------- order ----------
    s = Scene('order', 7.5)
    lines = [(t, f'c{k}', '') for k, t in enumerate(two)]
    s.html.append(card('order', lines))
    s.html.append(outp('order', [('o1', 'Hi', ''), ('o2', '\nBye', '')]))
    s.tw(f'tl.fromTo("#order-c{body0 + 1}",{{opacity:0,x:-30}},{{opacity:1,x:0,duration:0.35,ease:"power3.out"}},0.2);')
    for k in range(body0 + 2, len(two)):
        s.tw(f'tl.fromTo("#order-c{k}",{{y:{-lh}}},{{y:0,duration:0.35,ease:"power3.out"}},0.2);')
    s.line('l1', 'It runs from the top line down, in order', 0.3, 7.2, out=False)
    s.tw(hl('order', body0, 1.4)); s.tw(typed('#order-o1', 1.7, 0.3)); s.fx('click', 1.4, 0.7); s.fx('key-press', 1.7, 1.5)
    s.tw(hl('order', body0 + 1, 2.6)); s.tw(typed('#order-o2', 2.9, 0.4)); s.fx('click', 2.6, 0.6); s.fx('key-press', 2.9, 1.5)
    scenes.append(s)

    # ---------- exact ----------
    s = Scene('exact', 11)
    bad = two[body0 + 1]
    q = bad.rfind('"')
    broken = bad[:q] + bad[q + 1:]
    lines = [(t, f'c{k}', '') for k, t in enumerate(two)]
    lines.append((broken, 'bad', 'opacity:0'))
    # the broken copy sits on the Bye line; the squiggle runs under where the quote was
    cw = fs * 0.6
    sq = f'<div id="exact-sq" class="squig" style="left:{40 + int(cw * len(ind))}px;top:{y(body0 + 1) + lh - 8}px;width:{int(cw * (len(broken) - len(ind)))}px;opacity:0"></div>'
    h = card('exact', lines, extra=sq)
    h = h.replace(f'id="exact-bad" class="cl" style="top:{y(len(two))}px', f'id="exact-bad" class="cl" style="top:{y(body0 + 1)}px')
    s.html.append(h)
    s.html.append(outp('exact', [('o1', 'Hi\nBye', ''), ('err', f'Error on line {body0 + 2}', f'color:{RED};opacity:0')]))
    s.line('l1', 'Remove one quote, and it won&#8217;t run', 0.3, 4.0)
    s.tw(hides(f'#exact-c{body0 + 1}', 0.9)); s.tw(shows('#exact-bad', 0.9))
    s.tw(shows('#exact-sq', 1.3)); s.tw(hides('#exact-o1', 1.5)); s.tw(shows('#exact-err', 1.6))
    s.fx('key-press', 0.9, 1.6); s.fx('error', 1.6, 3.5)
    s.line('l2', 'The error usually says which line to fix', 4.5, 4.0)
    s.line('s2', 'Every tool words its errors in its own way', 4.5, 4.0, cls='src')
    s.tw(hides('#exact-bad', 8.7)); s.tw(shows(f'#exact-c{body0 + 1}', 8.7)); s.tw(hides('#exact-sq', 8.7))
    s.tw(hides('#exact-err', 9.0)); s.tw(shows('#exact-o1', 9.1))
    s.fx('key-press', 8.7, 1.6); s.fx('typing', 9.1, 1.2, 0.5)
    s.line('l3', 'Put it back, and it runs again', 8.7, 2.3, out=False)
    scenes.append(s)

    # ---------- frame (only when lessons drop wrapper lines) ----------
    if pre or post:
        s = Scene('frame', 8)
        s.html.append(card('frame', [(t, f'c{k}', '') for k, t in enumerate(two)]))
        s.html.append(outp('frame', [('o1', 'Hi\nBye', '')]))
        s.line('l1', 'Lessons show just the lines that matter', 0.3, 3.9)
        for k in list(range(body0)) + list(range(body0 + 2, len(two))):
            s.tw(f'tl.fromTo("#frame-c{k}",{{opacity:1}},{{opacity:0.28,duration:0.5}},0.8);')
        s.tw(f'tl.fromTo("#frame-hl",{{scaleY:1,opacity:0}},{{opacity:1,scaleY:{round((lh * 2 + 4) / (lh + 4), 4)},transformOrigin:"50% 0%",duration:0.4}},0.8);')
        s.line('l2', f'The rest is the frame around them', 4.4, 3.6, out=False)
        scenes.append(s)

    # ---------- runs ----------
    s = Scene('runs', 10)
    compiled = L['compiled']
    boxes = [('file', f'hello.{L["ext"]}', 140, 380), ('tool', L['tool'], 700, 440)]
    if compiled:
        boxes.append(('prog', L['product'], 1320, 460))
    else:
        boxes.append(('res', 'Hi\nBye', 1320, 460))
    for k, (suf, txt, x, w) in enumerate(boxes):
        mono = 'font-family:\'JetBrains Mono\';font-weight:700;font-size:40px;white-space:pre;' if suf in ('file', 'res') else ''
        bg = f'background:{P3};' if suf == 'res' else ''
        s.html.append(f'<div id="runs-{suf}" class="box" style="left:{x}px;top:440px;width:{w}px;height:200px;{mono}{bg}">{E(txt)}</div>')
    for k, x in enumerate([536, 1156]):
        s.html.append(f'<div id="runs-a{k}" class="arrow" style="left:{x}px;top:536px;width:130px"></div>')
    s.html.append(f'<div id="runs-lab" style="position:absolute;left:{1320}px;top:664px;width:460px;font:800 30px Nunito;color:{MUT};text-align:center">{"which you can then run" if compiled else "the output"}</div>')
    for k, (suf, _, _, _) in enumerate(boxes):
        s.tw(f'tl.fromTo("#runs-{suf}",{{opacity:0,y:30}},{{opacity:1,y:0,duration:0.35,ease:"power3.out"}},{0.3 + k * 1.1});')
    s.tw(f'tl.fromTo("#runs-a0",{{scaleX:0}},{{scaleX:1,transformOrigin:"0% 50%",duration:0.35,ease:"power2.out"}},0.9);')
    s.tw(f'tl.fromTo("#runs-a1",{{scaleX:0}},{{scaleX:1,transformOrigin:"0% 50%",duration:0.35,ease:"power2.out"}},2.0);')
    s.tw(shows('#runs-lab', 2.6))
    for k, (n, v) in enumerate([('pop', 0.6), ('click', 0.7), ('pop', 0.55)]):
        s.fx(n, 0.3 + k * 1.1, v)
    s.line('l1', E(L['runs']), 0.3, 9.7, out=False)
    s.line('s1', E(L['runs_src']), 0.3, 9.7, cls='src', out=False)
    scenes.append(s)

    # ---------- comment ----------
    s = Scene('comment', 8.5)
    withc = pre + [ind + cm + ' says hello'] + two[body0:]
    s.html.append(card('comment', [(t, f'c{k}', '') for k, t in enumerate(withc)]))
    s.html.append(outp('comment', [('o1', 'Hi\nBye', '')]))
    s.tw(f'tl.fromTo("#comment-card",{{opacity:0,y:30}},{{opacity:1,y:0,duration:0.4,ease:"power3.out"}},0);')
    s.tw(f'tl.fromTo("#comment-out",{{opacity:0}},{{opacity:1,duration:0.4}},0.1);')
    s.tw(typed(f'#comment-c{body0}', 0.8, 0.7)); s.fx('typing', 0.8, 1.2, 0.75)
    s.line('l1', f'Lines after {E(cm)} are notes for people', 0.3, 4.0)
    s.line('l2', 'The computer skips them', 4.5, 4.0, out=False)
    s.line('s1', E(L['comment_src']), 0.3, 8.2, cls='src', out=False)
    scenes.append(s)

    # ---------- ending ----------
    s = Scene('ending', 6)
    for k, (w, t) in enumerate([('Exact instructions,', 0.3), ('run in order.', 1.0), ('That&#8217;s a program.', 1.8)]):
        sid = f'ending-w{k}'
        s.html.append(f'<div id="{sid}" class="clip" data-start="{t}" data-duration="{round(6 - t, 2)}" style="position:absolute;left:140px;top:{330 + k * 120}px;font:800 96px/1.1 Nunito;color:{INK}"><span style="display:inline-block">{w}</span></div>')
        s.tw(f'tl.fromTo("#{sid} span",{{clipPath:"inset(-20% 100% -20% 0%)"}},{{clipPath:"inset(-20% 0% -20% 0%)",duration:0.5,ease:"power3.out"}},{t});')
    s.line('s1', f'Next: the Start here lesson in {E(name)}', 3.0, 3.0, cls='src', out=False)
    scenes.append(s)

    t = 0
    hosts = []
    audio = []
    for k, sc in enumerate(scenes):
        sc.write(D)
        for j, (n, at, vol, dur) in enumerate(sc.sfx):
            n = 'click' if n == 'click-soft' else n
            flen, peak, trim = FX[n]
            # the peak lands one frame after the picture it belongs to
            start = max(0, t + at + 1 / 30 - (peak - trim))
            d = dur or round(flen - trim, 3)
            fade = ' data-fade-out="0.12"' if dur else ''
            audio.append(f'<audio id="fx-{sc.id}-{j}" class="clip" src="assets/sfx/{n}.mp3" data-start="{round(start, 3)}" data-duration="{d}" data-media-start="{trim}"{fade} data-volume="{vol}" data-track-index="{20 + len(audio)}"></audio>')
        hosts.append(f'<div id="{sc.id}" data-composition-id="{sc.id}" data-composition-src="compositions/{sc.id}.html" data-start="{round(t, 2)}" data-duration="{sc.dur}" data-track-index="{k}" data-track-kind="graphics" data-width="1920" data-height="1080"></div>')
        t += sc.dur
    open(f'{D}/index.html', 'w', encoding='utf-8').write(f'''<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=1920, height=1080" />
<script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
<style>
*{{margin:0;padding:0;box-sizing:border-box}}
html,body{{margin:0;width:1920px;height:1080px;overflow:hidden;background:{PAP}}}
#root{{position:absolute;inset:0;background:{PAP}}}
</style>
</head>
<body>
<div id="root" data-composition-id="main" data-start="0" data-duration="{round(t, 2)}" data-width="1920" data-height="1080">
{chr(10).join(hosts)}
{chr(10).join(audio)}
</div>
<script>
const tl = gsap.timeline({{ paused: true }});
window.__timelines["main"] = tl;
</script>
</body>
</html>
''')
    return round(t, 2)


if __name__ == '__main__':
    langs = json.load(open(os.path.join(HERE, 'langs.json'), encoding='utf-8'))
    lid = sys.argv[1]
    print(build(langs[lid], HERE))
