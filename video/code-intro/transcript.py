"""Writes static/videos/code-intro.json: for each language, the video's length and a text
version of what it shows (the app's "Read it instead"). It reads the same langs.json as gen.py,
so the text always matches the film. Usage: python transcript.py"""
import json, os

H = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(H, '..', '..', 'static', 'videos', 'code-intro.json')
langs = json.load(open(os.path.join(H, 'langs.json'), encoding='utf-8'))

res = {}
for id, L in langs.items():
    pre, post, ind, cm = L['pre'], L['post'], L['indent'], L['comment']
    p = lambda t: L['print'].replace('$', f'"{t}"')
    hello = pre + [ind + L['hello_line']] + post
    two = pre + [ind + p('Hi'), ind + p('Bye')] + post
    body0 = len(pre)
    withc = pre + [ind + cm + ' says hello'] + two[body0:]
    secs = 52 + (8 if pre or post else 0)
    if L['compiled']:
        runs = f"In the picture, hello.{L['ext']} goes to {L['tool']}, which makes {L['product']} you can then run."
    else:
        runs = f"In the picture, hello.{L['ext']} goes to {L['tool']}, which shows the output."
    steps = [
        ['p', f"This is a whole {L['name']} program. It prints {L['hello_out']}"],
        ['code', '\n'.join(hello)],
        ['p', L['for'] + '.'], ['src', L['for_src']],
        ['p', 'It runs from the top line down, in order. This prints Hi, then Bye:'],
        ['code', '\n'.join(two)],
        ['p', "Remove one quote, and it won't run. The error usually says which line to fix. Put it back, and it runs again."],
        ['src', 'Every tool words its errors in its own way'],
    ]
    if pre or post:
        steps.append(['p', 'Lessons show just the lines that matter. The rest is the frame around them.'])
    steps += [
        ['p', L['runs'] + '. ' + runs], ['src', L['runs_src']],
        ['p', f"Lines after {cm} are notes for people. The computer skips them."],
        ['code', '\n'.join(withc)], ['src', L['comment_src']],
        ['p', "Exact instructions, run in order. That's a program."],
    ]
    res[id] = {'name': L['name'], 'length': f'{secs // 60} min' + (f' {secs % 60} s' if secs % 60 else '') if secs >= 60 else f'{secs} s', 'steps': steps}

json.dump(res, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(len(res), 'languages', os.path.getsize(OUT), 'bytes')
