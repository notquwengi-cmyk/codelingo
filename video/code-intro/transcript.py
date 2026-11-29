"""Writes static/videos/code-intro.json: for each language, the video's length and a text
version of what it shows (the app's "Read it instead"). It reads the same langs.json as gen.py,
so the text always matches the film. Usage: python transcript.py"""
import json, os

H = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(H, '..', '..', 'static', 'videos', 'code-intro.json')
langs = json.load(open(os.path.join(H, 'langs.json'), encoding='utf-8'))

# Words the film uses that a complete beginner may not know, in the order they come up.
# Only the ones a language's film actually says are listed under its video.
WORDS = [
    ('program', r'\bprogram\b', 'A list of instructions a computer follows, one after another.'),
    ('prints', r'\bprints?\b', 'Shows text on the screen. What a program shows is its output.'),
    ('general-purpose', r'general-purpose', 'Usable for almost any kind of program.'),
    ('systems', r'\bsystems\b', 'Software that other software runs on, such as operating systems and servers.'),
    ('scalable', r'scalable', 'Able to keep working well as it grows to more users or more data.'),
    ('the cloud', r'\bthe cloud\b', 'Computers you rent and reach over the internet.'),
    ('JVM', r'\bJVM\b', 'The Java Virtual Machine: the program that runs Java and Kotlin bytecode on any computer.'),
    ('native', r'\bnative\b', "Running directly on the computer's processor, as machine code."),
    ('scripting language', r'scripting language', 'A language for short programs that control another program, such as a game.'),
    ('error', r'\berror\b', "A message saying the program can't run, usually naming the line to fix."),
    ('frame', r'\bframe around them\b', 'The lines every program in this language needs around your code, such as main. Lessons leave them out.'),
    ('interpreter', r'interpreter', "A program that reads your code and runs it straight away. You don't build a separate program file first."),
    ('engine', r'\bengine\b', 'In JavaScript, the program inside a web browser or Node.js that runs the code.'),
    ('compile', r'(?i)\bcompil', 'To turn your code into a form the computer can run. Some tools do it all before the program runs, others bit by bit as it runs.'),
    ('ahead of time', r'ahead of time', 'Before the program runs, not while it runs.'),
    ('executable', r'executable', 'A file the computer can run as a program.'),
    ('bytecode', r'bytecode', 'Compact instructions made from your code. A virtual machine runs them, not the processor directly.'),
    ('VM', r'\bVM\b', 'Virtual machine: a program that runs bytecode, like a computer inside the computer.'),
    ('IL', r'\bIL\b', 'Intermediate language: the bytecode .NET runs. It is turned into machine code as it runs.'),
    ('.NET', r'\.NET\b', "Microsoft's free platform that runs C# programs."),
    ('machine code', r'machine code', 'The instructions a processor runs directly, stored as numbers.'),
    ('output', r'\boutput\b', 'What a program shows when it runs.'),
    ('comment', r'notes for people', 'A note in the code for people to read. The computer skips it.'),
]
import re
def words_for(L, steps):
    text = ' '.join(t for k, t in steps if k == 'p')
    out = [[w, d] for w, rx, d in WORDS if re.search(rx, text)]
    tool = L['tool']
    if re.match(r'^[a-z][a-z ]*$', tool) and tool not in ('the Python interpreter', 'the Ruby interpreter', 'a JavaScript engine', 'a C++ compiler', 'the Swift compiler'):
        out.append([tool, f"The {L['name']} tool that " + ('compiles' if L['compiled'] else 'runs') + ' your code.'])
    return out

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
    res[id] = {'name': L['name'], 'length': f'{secs // 60} min' + (f' {secs % 60} s' if secs % 60 else '') if secs >= 60 else f'{secs} s', 'steps': steps, 'words': words_for(L, steps)}

json.dump(res, open(OUT, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(len(res), 'languages', os.path.getsize(OUT), 'bytes')
