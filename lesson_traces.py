"""Generate offline traces from the fixed, reviewed Python lessons. No user code."""
import json
import sys
from pathlib import Path

# Template, inputs, expected printed values, teaching question.
LESSONS = {
    'g3': [
        ("""price = @
fee = 2
total = price + fee
print(total)""", (4, 10, 0), (6, 12, 2), 'Which values must exist before the total can be calculated?'),
        ("""points = @
points = points + 3
points = points * 2
print(points)""", (5, 0, 9), (16, 6, 24), 'Which value is doubled? What if you reverse the two updates?'),
        ("""score = @
if score >= 8:
    bonus = 2
else:
    bonus = 0
print(score + bonus)""", (8, 7, 9), (10, 7, 11), 'Try the boundary and its neighbours. Which input would expose a missing equals sign?'),
        ("""stop = @
total = 0
for i in range(1, stop):
    total = total + i
print(total)""", (4, 1, 6), (6, 0, 15), 'Which number is excluded? Can the loop body run zero times?'),
        ("""data = @
count = 0
for i in range(len(data)):
    x = data[i]
    if x % 2 == 0:
        count += 1
print(count)""", ([3, 6, 8], [1, 5], [0, 2, 4]), (2, 0, 3), 'At which indices does count change? Explain what happens for zero.'),
        ("""data = @
total = 0
for i in range(len(data)):
    x = data[i]
    if x > 3:
        total += x
print(total)""", ([4, 3, 6], [2, 1], [5, 8, 4]), (10, 0, 17), 'How would adding one instead of x change the output?')
    ],
    'h2': [
        ("""def count(n):
    if n == 0:
        return 0
    return 1 + count(n - 1)

result = count(@)
print(result)""", (2, 0, 4), (2, 0, 4), 'When does the function return without creating another frame?'),
        ("""def size(items):
    if not items:
        return 0
    rest = items[1:]
    return 1 + size(rest)

result = size(@)
print(result)""", ([5, 8], [], [3, 1, 9]), (2, 0, 3), 'Which call is waiting when the empty list reaches the base case?'),
        ("""def grow(n):
    if n == 0:
        return 1
    small = grow(n - 1)
    return 2 * small

result = grow(@)
print(result)""", (3, 1, 0), (8, 2, 1), 'Read the return values from the deepest frame upwards. When is each multiplication done?'),
        ("""def hops(n):
    if n <= 0:
        return 0
    return 1 + hops(n - 2)

result = hops(@)
print(result)""", (5, 4, 0), (3, 2, 0), 'Try an odd input. Why would stopping only at zero fail?'),
        ("""def add_steps(n):
    total = 1
    for i in range(n):
        total += 2
    return total

result = add_steps(@)
print(result)""", (3, 0, 2), (7, 1, 5), 'Compare with f(0) = 1 and f(n) = 2 + f(n - 1). Why is only one function frame needed here?'),
        ("""def sum_to(n):
    if n == 0:
        return 0
    smaller = sum_to(n - 1)
    return n + smaller

result = sum_to(@)
print(result)""", (4, 0, 2), (10, 0, 3), 'Which value of n belongs to each waiting call? How would you multiply the integers instead?')
    ]
}


def capture(source):
    """Record completed lines, caller suspension, entry and return for a trusted example."""
    lines = source.splitlines()
    filename = '<world-lesson>'
    output, pending = [], {}
    events = []

    def state(frame, line, kind, detail=None, predict=None):
        stack = []
        while frame.f_code.co_filename == filename:
            values = {k: v for k, v in frame.f_locals.items()
                      if not k.startswith('_') and isinstance(v, (int, list))}
            stack.append([frame.f_code.co_name, values])
            frame = frame.f_back
        events.append([line, kind, detail, stack[::-1], output[:], predict])

    def trace(frame, event, arg):
        if frame.f_code.co_filename != filename:
            return None
        name = frame.f_code.co_name
        if event == 'call':
            if name == '<module>':
                state(frame, 0, 'Ready')
            else:
                state(frame, frame.f_code.co_firstlineno, 'Call', name)
            return trace
        if event not in ('line', 'return'):
            return trace
        line = pending.pop(frame, None)
        if line:
            statement = lines[line - 1].strip()
            if statement.startswith('return '):
                state(frame.f_back, line, 'Return', [name, arg], ['What value returns to the caller?', arg])
            elif statement.startswith('if '):
                result = frame.f_lineno == line + 1
                state(frame, line, 'Decision', result, ['Is the condition true?', result])
            elif statement.startswith('for '):
                more = frame.f_lineno == line + 1
                state(frame, line, 'Loop', more, ['Will the loop body run now?', more])
            elif statement.startswith('print('):
                state(frame, line, 'Output', output[-1], ['What number is printed?', output[-1]])
            elif statement.startswith('def '):
                state(frame, line, 'Define', statement[4:].split('(')[0])
            else:
                var = statement.split()[0]
                value = frame.f_locals[var]
                question = ['What will ' + var + ' hold?', value] if isinstance(value, int) and line > 1 else None
                state(frame, line, 'Store', var, question)
        if event == 'line':
            pending[frame] = frame.f_lineno
        return trace

    program = compile(source, filename, 'exec')
    previous = sys.gettrace()
    try:
        sys.settrace(trace)
        exec(program, {'__builtins__': {'print': output.append, 'len': len, 'range': range}})
    finally:
        sys.settrace(previous)
    return events


def build():
    data = {}
    for course, lessons in LESSONS.items():
        data[course] = []
        for template, inputs, expected, question in lessons:
            examples = []
            for value, result in zip(inputs, expected, strict=True):
                source = template.replace('@', repr(value))
                frames = capture(source)
                if frames[-1][4] != [result] or frames[-1][1] != 'Output':
                    raise ValueError(source)
                examples.append([str(value), source.splitlines(), frames])
            data[course].append([question, examples])
    return data


def render():
    return json.dumps(build(), separators=(',', ':')).replace('<', r'\u003c')


if __name__ == '__main__':
    page = Path(__file__).with_name('atlas.html')
    start, end = 'const pyScenes=', '; // End Python scenes'
    before, rest = page.read_text(encoding='utf8').split(start)
    _, after = rest.split(end)
    page.write_text(before + start + render() + end + after, encoding='utf8')
