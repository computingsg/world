const orchidRunner=String.raw`
import ast
import json

def _check(source, level, inputs):
    custom = level==5
    workshop = custom and inputs.get('workshop') in ('g3','h2')
    echo = level==9
    radar = level in (8,9)
    mail = level in (6,7,8,9)
    if radar:
        name, arity = ('echo' if echo else 'pilot'), 0
        tools = ('right','up','clear_right','docked')
        cases = inputs['maps']
        if len(cases)!=5 or any(m['start']!=40 or m['end'] not in (4,14,24,34,44)
                                or len(m['rocks'])>25 for m in cases):
            raise ValueError('Unknown channel.')
    elif level==7:
        name, arity = 'deliver', 1
        tools = ('up','right','down','left')
        cases = [(gap,) for gap in range(1,6)]
    elif mail:
        repeats = inputs['laps']
        if type(repeats)!=int or not 1<=repeats<=3:
            raise ValueError('Unknown delivery.')
        name, arity = 'deliver', int(repeats>1)
        tools = ('up','right','down','left')
        cases = [(repeats,), (0,), (1,)] if arity else [()]
    elif custom:
        name = inputs['name']
        pairs = inputs['tests']
        if not (name.isalpha() and 1<=len(pairs)<=6):
            raise ValueError('Unknown exercise.')
        cases = [tuple(row[0]) for row in pairs]
        arity = len(cases[0])
        if not 1<=arity<=6 or any(len(row)!=arity or any(type(x)!=int or abs(x)>1000 for x in row) for row in cases):
            raise ValueError('Invalid exercise inputs.')
        answers = {tuple(args):answer for args,answer in pairs}
        tools = ()
    else:
        name, arity, cases, tools = [
            ('radio', 0, [()], ('scan','lock','send')),
            ('charge', 2, [(3,2),(4,0),(1,5),(0,7)], ()),
            ('ready', 1, [(7,),(8,),(9,),(0,)], ()),
            ('ignite', 1, [(3,),(1,),(4,),(0,)], ('light',)),
            ('count', 1, [(3,),(1,),(0,),(5,)], ('ping',))
        ][level]
        scans = 1
        if inputs is not None:
            bounds = [[(1,3)],[(0,12),(0,12)],[(0,16)],[(0,8)],[(0,8)]][level]
            if (type(inputs)!=list or len(inputs)!=len(bounds) or
                    any(type(v)!=int or not lo<=v<=hi for v,(lo,hi) in zip(inputs,bounds))):
                raise ValueError('Choose a practice input within the displayed range.')
            if level==0:
                scans = inputs[0]
            else:
                first = tuple(inputs)
                cases = [first]+[v for v in cases if v!=first]
    if len(source)>1500:
        raise ValueError('Keep this function within 1,500 characters.')
    tree = ast.parse(source, '<editor>')
    if len(tree.body)!=1 or not isinstance(tree.body[0], ast.FunctionDef):
        raise ValueError('Write one function. The tests call it for you.')
    fn = tree.body[0]
    if fn.name!=name or len(fn.args.args)!=arity:
        raise ValueError('Keep the original function name and parameters. Reset restores the starter.')
    args = fn.args
    if (args.defaults or args.kwonlyargs or args.posonlyargs or args.vararg or args.kwarg
            or fn.decorator_list or fn.returns or getattr(fn, 'type_params', [])
            or any(a.annotation or a.arg.startswith('_') for a in args.args)):
        raise ValueError('Use a simple function header like the starter.')
    allowed = (ast.Module,ast.arguments,ast.arg,ast.Expr,ast.Name,ast.Load,ast.Store,
               ast.Constant,ast.Call,ast.Return,ast.Assign,ast.AugAssign,ast.If,ast.IfExp,
               ast.For,ast.While,ast.Break,ast.Continue,ast.Pass,ast.Compare,ast.BoolOp,
               ast.And,ast.Or,ast.Eq,ast.NotEq,ast.Lt,ast.Gt,ast.LtE,ast.GtE,
               ast.UnaryOp,ast.USub,ast.UAdd,ast.Not,ast.BinOp,ast.Add,ast.Sub,
               ast.Mult,ast.FloorDiv,ast.Mod)
    basics = {'range':range,'min':min,'max':max,'abs':abs,'len':len}
    if custom and name in ('near','wait'):
        basics['middle'] = lambda a,b,c,d,e: sorted([a,b,c,d,e])[2]
    calls = [name,*tools,*basics,'print']
    for node in ast.walk(tree):
        if node is fn:
            continue
        prefix = 'Line '+str(getattr(node,'lineno',1))+'. '
        if not isinstance(node,allowed):
            raise ValueError(prefix+'Use simple arithmetic, variables, conditions, loops and function calls here.')
        if isinstance(node,ast.Name) and node.id.startswith('_'):
            raise ValueError(prefix+'Start names with a letter.')
        if isinstance(node,ast.Constant) and (type(node.value) not in (int,bool) or abs(node.value)>10000):
            raise ValueError(prefix+'Use True, False or whole numbers up to 10,000. Try print(n) to trace n.')
        if isinstance(node,ast.Call) and (not isinstance(node.func,ast.Name) or node.func.id not in calls):
            raise ValueError(prefix+'Available calls are '+', '.join(calls)+'.')
    # Bound intermediate products even when an accidental loop squares its counter.
    class Products(ast.NodeTransformer):
        def visit_BinOp(self, node):
            self.generic_visit(node)
            if isinstance(node.op,ast.Mult):
                return ast.copy_location(ast.Call(ast.Name('_times',ast.Load()),[node.left,node.right],[]),node)
            return node
        def visit_AugAssign(self, node):
            if isinstance(node.op,ast.Mult):
                raise ValueError('Use x = x * y in place of x *= y.')
            return self.generic_visit(node)
    def times(a,b):
        if type(a)!=int or type(b)!=int or abs(a*b)>1000000:
            raise ValueError('Keep products within a million.')
        return a*b
    if echo:
        # Preserve the source line of each return, including alternative solutions.
        for node in ast.walk(fn):
            if isinstance(node,ast.Return):
                node.value = ast.copy_location(ast.Call(ast.Name('_return_at',ast.Load()),
                    [node.value or ast.Constant(None),ast.Constant(node.lineno)],[]),node)
    if workshop:
        # Inject probes only after the ordinary language checks. No learner-supplied
        # expression can address these names. Keep the original line numbers.
        class Steps(ast.NodeTransformer):
            def visit(self, node):
                node = super().visit(node)
                if not isinstance(node, ast.stmt) or node is fn:
                    return node
                args = [ast.Constant(node.lineno),ast.Constant(isinstance(node,(ast.For,ast.While)))]
                tick = ast.Expr(ast.Call(ast.Name('_step',ast.Load()),args,[]))
                if isinstance(node,ast.Return):
                    node.value = ast.Call(ast.Name('_returned',ast.Load()),
                        [ast.Constant(node.lineno),node.value or ast.Constant(None)],[])
                return [ast.copy_location(tick,node),node]
        Steps().visit(tree)
    program = compile(ast.fix_missing_locations(Products().visit(tree)), '<editor>', 'exec')
    def test(values):
        output, signals, calls = [], [], []
        frames, trace = [], []
        used_loop = nested = False
        moves = []
        returns = []
        if radar:
            pos, dock, rocks = values['start'], values['end'], set(values['rocks'])
            def clear_right():
                return pos%10<4 and pos+1 not in rocks
            def docked():
                return pos==dock
            class Collision(Exception):
                pass
        def command(direction):
            # Record the calling line in the student's editor for playback.
            import sys
            def send():
                nonlocal pos
                if echo and (returns or len(calls)!=len(moves)+1):
                    raise ValueError('Move once per call, then call echo() before moving again.')
                if echo and docked():
                    raise ValueError('Already at the dock. Return a count here without moving.')
                if len(moves)>=13:
                    raise ValueError('Too many moves. Check when your loop stops.')
                moves.append([direction, sys._getframe(1).f_lineno])
                if radar:
                    target = pos + (1 if direction=='R' else -10)
                    if target<0 or target%10>4 or target in rocks:
                        raise Collision()
                    pos = target
            return send
        def record(*items):
            if len(output)<8:
                output.append(' '.join(str(x)[:60] for x in items)[:100])
        def emit(x):
            if len(signals)>=10:
                raise ValueError('Too many signals. Check when to stop.')
            if level>=3 and type(x)!=int:
                raise ValueError('Send a whole number.')
            signals.append(x)
        ns = {'__builtins__':basics,'print':record,'_times':times}
        if radar:
            ns.update(right=command('R'), up=command('U'), clear_right=clear_right, docked=docked)
        elif mail:
            ns.update({key:command(key[0].upper()) for key in tools})
        elif custom:
            want = answers[values]
        elif level==0:
            ns.update(scan=lambda:emit('scan'),lock=lambda:emit('lock'),send=lambda:emit('send'))
            want = ['scan']*scans+['lock','send']
        elif level==1:
            want = sum(values)
        elif level==2:
            want = values[0]>=8
        elif level==3:
            ns['light'] = emit
            want = list(range(values[0]))
        else:
            ns['ping'] = emit
            want = list(range(values[0],-1,-1))
        def display(value):
            if isinstance(value,list):
                return ' → '.join(map(str,value)) or 'no signals'
            return str(value)[:100]
        ok = False
        try:
            exec(program,ns)
            original = ns[name]
            if workshop:
                import sys
                def capture(line,event,frame):
                    if len(trace)>=250:
                        raise ValueError('Step limit reached. Check progress towards the stopping condition.')
                    local = {k[:32]:str(v)[:24] for k,v in list(frame.f_locals.items())[:10]
                             if type(v) in (int,bool)}
                    trace.append([line,event,len(frames),local])
                def step(line,loop):
                    nonlocal used_loop
                    used_loop |= loop
                    capture(line,'Before',sys._getframe(1))
                def returned(line,value):
                    capture(line,'Return '+str(value)[:24],sys._getframe(1))
                    return value
                def enter(*args):
                    nonlocal nested
                    if frames:
                        if inputs['workshop']=='g3' or inputs.get('method')=='loop':
                            raise ValueError('Use a loop or direct steps instead of calling the function again.')
                        nested=True
                    if len(frames)>=24:
                        raise ValueError('Call limit reached. Check the base case and the next argument.')
                    frames.append(1)
                    try:
                        return original(*args)
                    finally:
                        frames.pop()
                ns.update(_step=step,_returned=returned)
                ns[name]=enter
            if level==4:
                def countdown(n):
                    if type(n)!=int or n<0 or (calls and n>=calls[-1]):
                        raise ValueError('Each call must move closer to zero without skipping past it.')
                    calls.append(n)
                    return original(n)
                ns[name] = countdown
            if radar:
                if echo:
                    def return_at(value,line):
                        if type(value)!=int or abs(value)>10000:
                            raise ValueError('Return a whole number from every call to echo().')
                        returns.append([value,line])
                        return value
                    def counted():
                        if returns or len(calls)!=len(moves):
                            raise ValueError('Move once before calling echo() again. At the dock, return without another call.')
                        calls.append(pos)
                        result=original()
                        if result is None:
                            raise ValueError('A call ended without a value. Check both return lines.')
                        return result
                    ns.update(echo=counted,_return_at=return_at)
                try:
                    ns[name]()
                except Collision:
                    pass  # Replay the attempted move so students see where they hit.
                if echo:
                    return {'moves':moves,'returns':returns,'output':'\n'.join(output)}
                return {'moves':moves, 'output':'\n'.join(output)}
            result = ns[name](*values)
            if mail:
                return {'moves':moves, 'output':'\n'.join(output)}
            actual = result if custom or level in (1,2) else signals
            got = display(actual)
            ok = type(actual)==type(want) and actual==want
            if level==4 and ok and calls!=want:
                ok,got = False,'Use count to call itself for each smaller number.'
            elif actual is None:
                got = 'None. Did you return a value?'
        except Exception as exc:
            tb = exc.__traceback__
            while tb.tb_next:
                tb = tb.tb_next
            line = 'Line '+str(tb.tb_lineno)+'. ' if tb.tb_frame.f_code.co_filename=='<editor>' else ''
            got = line+str(exc)[:160]
            if mail:
                return {'error':got, 'output':'\n'.join(output)}
        return {'name':name+'('+', '.join(map(str,values))+')','expected':display(want),
                'got':got,'pass':ok,'output':'\n'.join(output),
                **({'trace':trace,'loop':used_loop,'nested':nested} if workshop else {})}
    return {'rows':[test(v) for v in cases]}

try:
    _answer = _check(_student,_level,json.loads(_practice))
except SyntaxError as _err:
    _answer = {'error':'Line '+str(_err.lineno)+'. '+_err.msg}
except Exception as _err:
    _answer = {'error':str(_err)[:200]}
_result = json.dumps(_answer)
_result

`;
function orchidWorker(){
 let runtime;
 self.onmessage=async({data})=>{
  try{
   if(!runtime){
    const base='https://computing.sg/bettercomputing/lib/pyodide/';
    importScripts(base+'pyodide.js');
    runtime=await loadPyodide({indexURL:base})
   }
   self.postMessage({kind:'ready'});
   runtime.globals.set('_student',data.code);
   runtime.globals.set('_level',data.id);
   runtime.globals.set('_practice',JSON.stringify(data.args??null));
   const result=runtime.runPython(orchidRunner);
   self.postMessage({kind:'done',...JSON.parse(result)})
  }catch(e){console.warn('Orchid Python',String(e).slice(-240));self.postMessage({kind:'error'})}
 }
}

orchidWorker();
