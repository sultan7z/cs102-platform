import com.sun.jdi.ArrayReference;
import com.sun.jdi.ArrayType;
import com.sun.jdi.BooleanValue;
import com.sun.jdi.Bootstrap;
import com.sun.jdi.CharValue;
import com.sun.jdi.ClassType;
import com.sun.jdi.Field;
import com.sun.jdi.LocalVariable;
import com.sun.jdi.Location;
import com.sun.jdi.Method;
import com.sun.jdi.ObjectReference;
import com.sun.jdi.PrimitiveValue;
import com.sun.jdi.ReferenceType;
import com.sun.jdi.StackFrame;
import com.sun.jdi.StringReference;
import com.sun.jdi.ThreadReference;
import com.sun.jdi.Value;
import com.sun.jdi.VirtualMachine;
import com.sun.jdi.VoidValue;
import com.sun.jdi.connect.Connector;
import com.sun.jdi.connect.LaunchingConnector;
import com.sun.jdi.event.BreakpointEvent;
import com.sun.jdi.event.ClassPrepareEvent;
import com.sun.jdi.event.Event;
import com.sun.jdi.event.EventSet;
import com.sun.jdi.event.ExceptionEvent;
import com.sun.jdi.event.MethodExitEvent;
import com.sun.jdi.event.ModificationWatchpointEvent;
import com.sun.jdi.event.StepEvent;
import com.sun.jdi.event.VMDeathEvent;
import com.sun.jdi.event.VMDisconnectEvent;
import com.sun.jdi.request.ClassPrepareRequest;
import com.sun.jdi.request.EventRequest;
import com.sun.jdi.request.EventRequestManager;
import com.sun.jdi.request.ExceptionRequest;
import com.sun.jdi.request.MethodExitRequest;
import com.sun.jdi.request.StepRequest;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.IOException;
import java.io.InputStream;
import java.io.PrintStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collections;
import java.util.Deque;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.TreeSet;

/**
 * Runs one program on a real JDK 8 under the standard debugger interface and writes down what happens.
 * The program itself is not changed. It stops before every bytecode instruction, so each change is seen on its own.
 * The result has two independent parts: the events, which follow from the instructions, and the memory after them,
 * which is read from the stopped machine. The verifier replays the events and compares the two.
 * Used only while content is written. The app never runs this.
 */
public class TraceRecorder {
    private static final int MAX_EVENTS = 6000;
    private static final int MAX_STEPS = 200_000;
    private static final String[] LIBRARY = {"java.*", "javax.*", "sun.*", "com.sun.*", "jdk.*"};

    /** What is known about one method call of the program. */
    private static class Call {
        int id;
        Method method;
        ObjectReference self;
        ClassFile.Code code;
        Location at;
        int opcode;
        /** The instructions since the last statement, newest last. They tell where a simple value came from. */
        final List<String> pushed = new ArrayList<>();
        final List<LocalVariable> shown = new ArrayList<>();
        final List<String> left = new ArrayList<>();
        final Deque<Map<String, Object>> unbound = new ArrayDeque<>();
        final Map<Integer, Integer> rounds = new HashMap<>();
    }

    private final File folder;
    private final SourceMap source;
    private final Map<String, ClassFile> classFiles = new HashMap<>();
    private final List<Map<String, Object>> events = new ArrayList<>();
    private final List<Map<String, Object>> snapshots = new ArrayList<>();
    /** The results of the calls, as the machine reported them when they ended. */
    private final List<Object> returns = new ArrayList<>();
    private final Deque<Call> calls = new ArrayDeque<>();
    private final Map<Long, String> labels = new HashMap<>();
    private final Map<String, ObjectReference> objects = new LinkedHashMap<>();
    private final Map<String, Object> lastView = new HashMap<>();
    private final Map<String, Integer> counters = new HashMap<>();
    private final Map<String, List<Map<String, Object>>> openStores = new HashMap<>();
    private final Map<String, ReferenceType> statics = new LinkedHashMap<>();
    private final ByteArrayOutputStream printed = new ByteArrayOutputStream();
    private VirtualMachine vm;
    private ThreadReference thread;
    private InputStream out;
    private int frames;
    private String flying;
    private ExceptionEvent thrown;
    private Value returned;
    private final List<ModificationWatchpointEvent> writes = new ArrayList<>();

    public static void main(String[] args) throws Exception {
        File folder = new File(args[0]);
        PrintStream result = new PrintStream(System.out, false, "UTF-8");
        TraceRecorder recorder = new TraceRecorder(folder);
        recorder.run();
        Map<String, Object> all = map("output", new String(recorder.printed.toByteArray(), StandardCharsets.UTF_8), "events", recorder.events, "snapshots", recorder.snapshots, "returns", recorder.returns);
        StringBuilder text = new StringBuilder();
        json(all, text);
        result.println(text);
        result.flush();
        System.exit(0);
    }

    private TraceRecorder(File folder) throws Exception {
        this.folder = folder;
        source = new SourceMap(folder, folder.listFiles((d, name) -> name.endsWith(".java")));
        for (File f : folder.listFiles((d, name) -> name.endsWith(".class"))) {
            classFiles.put(f.getName().replace(".class", ""), new ClassFile(Files.readAllBytes(f.toPath())));
        }
    }

    // ---------- Running ----------

    private void run() throws Exception {
        LaunchingConnector connector = Bootstrap.virtualMachineManager().defaultConnector();
        Map<String, Connector.Argument> options = connector.defaultArguments();
        options.get("main").setValue("Main");
        options.get("options").setValue("-Dfile.encoding=UTF-8 -Xint -cp " + folder.getCanonicalPath());
        vm = connector.launch(options);
        out = vm.process().getInputStream();
        EventRequestManager requests = vm.eventRequestManager();
        for (String name : classFiles.keySet()) {
            ClassPrepareRequest prepare = requests.createClassPrepareRequest();
            prepare.addClassFilter(name);
            prepare.enable();
        }
        ExceptionRequest exceptions = requests.createExceptionRequest(null, true, true);
        MethodExitRequest exits = requests.createMethodExitRequest();
        for (String library : LIBRARY) {
            exceptions.addClassExclusionFilter(library);
            exits.addClassExclusionFilter(library);
        }
        int stops = 0;
        for (boolean alive = true; alive;) {
            EventSet set = vm.eventQueue().remove();
            for (Event event : set) {
                if (event instanceof VMDeathEvent || event instanceof VMDisconnectEvent) {
                    alive = false;
                } else if (event instanceof ClassPrepareEvent) {
                    prepared(((ClassPrepareEvent) event).referenceType(), requests);
                } else if (event instanceof BreakpointEvent) {
                    thread = ((BreakpointEvent) event).thread();
                    StepRequest steps = requests.createStepRequest(thread, StepRequest.STEP_MIN, StepRequest.STEP_INTO);
                    for (String library : LIBRARY) {
                        steps.addClassExclusionFilter(library);
                    }
                    steps.enable();
                    exceptions.enable();
                    exits.enable();
                    begin();
                } else if (event instanceof ModificationWatchpointEvent) {
                    writes.add((ModificationWatchpointEvent) event);
                } else if (event instanceof ExceptionEvent && sameThread(((ExceptionEvent) event).thread())) {
                    thrown = (ExceptionEvent) event;
                } else if (event instanceof MethodExitEvent && sameThread(((MethodExitEvent) event).thread())) {
                    returned = ((MethodExitEvent) event).returnValue();
                    if (!(returned instanceof VoidValue)) {
                        returns.add(value(returned));
                    }
                    if (calls.size() == 1) {
                        requests.deleteAllBreakpoints();
                        requests.deleteEventRequests(new ArrayList<>(requests.stepRequests()));
                        requests.deleteEventRequests(new ArrayList<>(requests.methodExitRequests()));
                        finish();
                    }
                } else if (event instanceof StepEvent) {
                    if (++stops > MAX_STEPS || events.size() > MAX_EVENTS) {
                        throw new IllegalStateException("The program is too long for a trace");
                    }
                    stopped();
                }
            }
            set.resume();
        }
        if (!calls.isEmpty()) {
            throw new IllegalStateException("The program did not end normally");
        }
        String rest = read(true);
        if (!rest.isEmpty()) {
            throw new IllegalStateException("Output after the end: " + rest);
        }
    }

    private boolean sameThread(ThreadReference t) {
        return thread != null && thread.equals(t);
    }

    private void prepared(ReferenceType type, EventRequestManager requests) {
        if (type.name().equals("Main")) {
            Method main = type.methodsByName("main").get(0);
            requests.createBreakpointRequest(main.location()).enable();
            for (Method method : type.methods()) {
                if (method.isStaticInitializer()) {
                    throw new IllegalStateException("Static fields of Main are not supported, because they start before main");
                }
            }
        }
        for (Field field : type.fields()) {
            requests.createModificationWatchpointRequest(field).enable();
        }
    }

    private void begin() throws Exception {
        Location at = thread.frame(0).location();
        emit("program-start", headerPlace(at.method()));
        Call main = enter(thread.frame(0));
        add("frame-push", headerPlace(at.method()), "frame", frame(main, thread.frame(0)));
        main.at = at;
        main.opcode = opcode(at);
        snapshot();
    }

    private void finish() throws Exception {
        Call main = calls.peek();
        add("method-return", place(main), "runs", name(main.method));
        add("frame-pop", place(main), "id", main.id);
        calls.pop();
        emit("program-end", place(main));
        snapshots.add(map("after", events.size() - 1, "state", state(Collections.<StackFrame>emptyList())));
    }

    // ---------- One stop: the instruction before it has now run ----------

    private void stopped() throws Exception {
        List<StackFrame> stack = stack();
        int before = events.size();
        String text = read(false);
        StackFrame top = stack.get(0);
        if (thrown != null) {
            fly(stack);
        } else if (stack.size() > calls.size()) {
            if (stack.size() != calls.size() + 1 || top.location().codeIndex() != 0) {
                throw new IllegalStateException("A call from library code into the program is not supported, at " + top.location());
            }
            call(top);
        } else {
            if (stack.size() < calls.size()) {
                if (stack.size() != calls.size() - 1) {
                    throw new IllegalStateException("Several frames ended at once at " + top.location());
                }
                leave();
            }
            effect(calls.peek(), top);
        }
        if (!text.isEmpty()) {
            Call call = calls.peek();
            add("output", place(call), "text", text);
        }
        Call call = calls.peek();
        scope(call, top, before);
        call.at = top.location();
        call.opcode = opcode(call.at);
        if (events.size() > before) {
            snapshot();
        }
    }

    /** What the last instruction of this call did, seen now that it is complete. */
    private void effect(Call call, StackFrame frame) throws Exception {
        int op = call.opcode;
        int bci = (int) call.at.codeIndex();
        byte[] code = call.method.bytecodes();
        ClassFile file = classFiles.get(call.method.declaringType().name());
        if (!writes.isEmpty()) {
            for (ModificationWatchpointEvent write : writes) {
                write(call, write);
            }
            writes.clear();
        } else if (op >= 54 && op <= 78 || op == 132) {
            int slot = op == 132 || op <= 58 ? code[bci + 1] & 0xff : (op - 59) % 4;
            store(call, frame, bci + (op == 132 ? 3 : op <= 58 ? 2 : 1), slot, op == 132 ? null : origin(call, 1));
        } else if (op >= 79 && op <= 86) {
            storeElement(call);
        } else if (op == 187) {
            String type = file.className(index(code, bci));
            if (classFiles.containsKey(type)) {
                allocate(call, type, fresh(type), "object");
            } else {
                call.unbound.push(map("library", type));
            }
        } else if (op == 188 || op == 189) {
            String type = op == 188 ? primitive(code[bci + 1]) : simple(file.className(index(code, bci)));
            allocate(call, type + "[]", map(), "array");
        } else if (op >= 182 && op <= 185) {
            libraryCall(call, file.member(index(code, bci)));
        } else if (op >= 153 && op <= 166 || op == 198 || op == 199) {
            decide(call, bci, frame.location().codeIndex() != bci + 3);
        } else if (op == 186 || op == 197 || op == 170 || op == 171 || op == 196 || op == 194) {
            throw new IllegalStateException("Not supported in a trace (instruction " + op + ") at " + call.at);
        }
        remember(call, op, code, bci, file);
    }

    private void write(Call call, ModificationWatchpointEvent event) throws Exception {
        Field field = event.field();
        boolean first = source.initialisesField(call.at.sourceName(), call.at.lineNumber());
        Map<String, Object> facts = map("field", field.name(), "value", value(event.valueToBe()));
        if (field.isStatic()) {
            facts.put("class", simple(field.declaringType().name()));
        } else {
            facts.put("id", ((Map<?, ?>) value(event.object())).get("id"));
        }
        String from = origin(call, 1);
        if (from != null) {
            facts.put("from", from);
        }
        emit(first ? "field-init" : "field-write", place(call)).putAll(facts);
    }

    private void store(Call call, StackFrame frame, int next, int slot, String from) throws Exception {
        LocalVariable variable = null;
        for (LocalVariable v : call.method.variables()) {
            if (slot(v) == slot && starts(v) <= next && next < ends(v)) {
                variable = v;
            }
        }
        if (variable == null) {
            return;
        }
        boolean known = call.shown.contains(variable);
        Map<String, Object> event = emit(known ? "assign" : "declare", place(call));
        event.put("name", variable.name());
        event.put("type", type(variable.genericSignature(), variable.typeName()));
        event.put("value", value(frame.getValue(variable)));
        if (from != null) {
            event.put("from", from);
        }
        if (!known) {
            call.shown.add(variable);
        }
    }

    private void storeElement(Call call) throws Exception {
        for (Map<String, Object> open : call.unbound) {
            if (open.containsKey("array")) {
                List<Map<String, Object>> stores = openStores.get(open.get("id"));
                Map<String, Object> event = emit("element-write", place(call));
                event.put("id", open.get("id"));
                event.put("index", stores.size());
                event.put("value", null);
                stores.add(event);
                return;
            }
        }
        for (Map.Entry<String, ObjectReference> entry : new ArrayList<>(objects.entrySet())) {
            if (!(entry.getValue() instanceof ArrayReference)) {
                continue;
            }
            List<?> old = (List<?>) ((Map<?, ?>) lastView.get(entry.getKey())).get("elements");
            Map<String, Object> now = view(entry.getKey(), entry.getValue());
            List<?> elements = (List<?>) now.get("elements");
            for (int i = 0; i < elements.size(); i++) {
                if (!elements.get(i).equals(old.get(i))) {
                    lastView.put(entry.getKey(), now);
                    Map<String, Object> event = emit("element-write", place(call));
                    event.put("id", entry.getKey());
                    event.put("index", i);
                    event.put("value", elements.get(i));
                    String from = origin(call, 1);
                    if (from != null) {
                        event.put("from", from);
                    }
                    return;
                }
            }
        }
        throw new IllegalStateException("An element got the value that it already had, so the change cannot be seen, at " + call.at);
    }

    /** A new object. Its label counts the objects of its class in the order of `new`. */
    private void allocate(Call call, String type, Map<String, Object> view, String shape) throws Exception {
        String id = label(simple(type));
        view.put("id", id);
        view.put("type", simple(type));
        view.put("shape", shape);
        Map<String, Object> open = map("id", id, "type", type, "view", view);
        if (shape.equals("array")) {
            open.put("array", true);
            openStores.put(id, new ArrayList<Map<String, Object>>());
        }
        call.unbound.push(open);
        emit("array".equals(shape) ? "allocate-array" : "allocate", place(call)).put("object", view);
    }

    /** The fields of a new object before any constructor has run: zero, false or null. */
    private Map<String, Object> fresh(String type) {
        List<Object> fields = new ArrayList<>();
        for (Field field : instanceFields(vm.classesByName(type).get(0))) {
            Map<String, Object> f = describe(field);
            f.put("value", zero(field.typeName()));
            fields.add(f);
        }
        return map("fields", fields);
    }

    private void libraryCall(Call call, String[] member) throws Exception {
        if (member[1].equals("<init>") && !call.unbound.isEmpty() && member[0].equals(call.unbound.peek().get("library"))) {
            String type = (String) call.unbound.pop().get("library");
            Map<String, Object> view = map("library", true);
            // Java 8 joins strings with a builder that the program does not mention.
            if (!type.equals("java.lang.StringBuilder")) {
                allocate(call, type, view, shape(type));
            }
            return;
        }
        List<Object> changed = new ArrayList<>();
        String owner = null;
        for (Map.Entry<String, ObjectReference> entry : new ArrayList<>(objects.entrySet())) {
            if (!(entry.getValue() instanceof ArrayReference) && !classFiles.containsKey(entry.getValue().referenceType().name())) {
                Map<String, Object> now = view(entry.getKey(), entry.getValue());
                if (!now.equals(lastView.get(entry.getKey()))) {
                    if (!lastView.containsKey(entry.getKey()) || !Boolean.TRUE.equals(now.get("internal"))) {
                        owner = entry.getKey();
                    }
                    changed.add(now);
                }
            }
        }
        if (changed.isEmpty()) {
            return;
        }
        // Nodes that appeared while the list was read are new objects of the list.
        for (Map.Entry<String, ObjectReference> entry : objects.entrySet()) {
            if (!lastView.containsKey(entry.getKey())) {
                Map<String, Object> node = view(entry.getKey(), entry.getValue());
                if (!changed.contains(node)) {
                    changed.add(node);
                }
            }
        }
        for (Object o : changed) {
            Map<?, ?> view = (Map<?, ?>) o;
            lastView.put((String) view.get("id"), view);
        }
        Map<String, Object> event = emit("collection", place(call));
        event.put("id", owner);
        event.put("call", simple(member[0]) + "." + member[1] + parameters(member[2]));
        event.put("objects", changed);
    }

    private void decide(Call call, int bci, boolean jumped) throws Exception {
        ClassFile.Range range = range(call, bci);
        SourceMap.Condition condition = source.condition(call.at.sourceName(), range.line, range.column);
        if (condition == null) {
            return;
        }
        boolean result = condition.kind.equals("do") == jumped;
        Map<String, Object> at = where(condition.place);
        Map<String, Object> event = emit(condition.kind.equals("branch") ? "branch" : "loop", at);
        event.put("condition", condition.text);
        event.put("result", result);
        if (condition.kind.equals("each")) {
            event.put("each", true);
        }
        if (!condition.kind.equals("branch")) {
            Integer round = call.rounds.get(bci);
            call.rounds.put(bci, result ? (round == null ? 1 : round + 1) : 0);
            event.put("round", round == null ? 1 : round + 1);
        }
    }

    // ---------- Calls ----------

    private void call(StackFrame top) throws Exception {
        Call caller = calls.peek();
        Method method = top.location().method();
        Map<String, Object> from = place(caller);
        if (method.isStaticInitializer()) {
            ReferenceType type = method.declaringType();
            statics.put(simple(type.name()), type);
            add("class-init", from, "class", staticView(type));
            Map<String, Object> event = events.get(events.size() - 1);
            for (Object f : (List<?>) ((Map<?, ?>) event.get("class")).get("fields")) {
                asMap(f).put("value", zero((String) asMap(f).get("type")));
            }
            Call call = enter(top);
            add("frame-push", where(source.type(simple(type.name()))), "frame", frame(call, top));
            begin(call, top);
            return;
        }
        String[] member = classFiles.get(caller.method.declaringType().name()).member(index(caller.method.bytecodes(), (int) caller.at.codeIndex()));
        Map<String, Object> event;
        if (method.isConstructor()) {
            ObjectReference self = top.thisObject();
            boolean chained = labels.containsKey(self.uniqueID());
            if (!chained) {
                bind(caller.unbound.pop(), self);
            }
            event = emit("constructor-enter", from);
            event.put("id", labels.get(self.uniqueID()));
            event.put("via", !chained ? "new" : method.declaringType().equals(caller.method.declaringType()) ? "this" : "super");
            if (chained && !source.callsConstructor(caller.at.sourceName(), caller.at.lineNumber())) {
                event.put("implicit", true);
            }
        } else {
            // For example, println(Object) calls toString of the program.
            if (!member[1].equals(method.name()) || !classFiles.containsKey(member[0].replace('/', '.'))) {
                throw new IllegalStateException("A call from library code into the program is not supported: " + member[1] + " calls " + name(method));
            }
            event = emit("method-call", from);
            event.put("compiled", simple(member[0]) + "." + member[1] + parameters(member[2]));
            if (!method.isStatic()) {
                event.put("receiver", value(top.thisObject()));
            }
        }
        event.put("runs", name(method));
        List<LocalVariable> parameters = method.arguments();
        List<String> origins = new ArrayList<>();
        for (int i = parameters.size(); i > 0; i--) {
            origins.add(origin(caller, i));
        }
        Call call = enter(top);
        SourceMap.Header header = source.header(top.location().sourceName(), top.location().lineNumber());
        add("frame-push", headerPlace(method), "frame", frame(call, top));
        for (int i = 0; i < parameters.size(); i++) {
            LocalVariable p = parameters.get(i);
            Map<String, Object> bound = emit("bind", where(header.parameters.get(p.name())));
            bound.put("name", p.name());
            bound.put("type", type(p.genericSignature(), p.typeName()));
            bound.put("value", value(top.getValue(p)));
            if (origins.get(i) != null) {
                bound.put("from", origins.get(i));
            }
            call.shown.add(p);
        }
        begin(call, top);
    }

    private Call enter(StackFrame frame) {
        Call call = new Call();
        call.id = ++frames;
        call.method = frame.location().method();
        call.code = classFiles.get(call.method.declaringType().name()).code(call.method.name(), call.method.signature());
        calls.push(call);
        return call;
    }

    private void begin(Call call, StackFrame frame) {
        call.at = frame.location();
        call.opcode = opcode(call.at);
    }

    private void leave() throws Exception {
        Call call = calls.peek();
        if (!call.method.isStaticInitializer()) {
            Map<String, Object> event = emit(call.method.isConstructor() ? "constructor-exit" : "method-return", place(call));
            event.put("runs", name(call.method));
            if (call.method.isConstructor()) {
                event.put("id", labels.get(call.self.uniqueID()));
            } else if (returned != null && !(returned instanceof VoidValue)) {
                event.put("value", value(returned));
            }
        }
        add("frame-pop", place(call), "id", call.id);
        calls.pop();
        returned = null;
    }

    /** An exception was thrown by the last instruction. It ends every call that has no handler for it. */
    private void fly(List<StackFrame> stack) throws Exception {
        Call call = calls.peek();
        ObjectReference exception = thrown.exception();
        if (!labels.containsKey(exception.uniqueID()) && !hasOpen(call, exception)) {
            Map<String, Object> view = map("library", true, "implicit", true);
            allocate(call, exception.referenceType().name(), view, "object");
        }
        String id = (String) asMap(value(exception)).get("id");
        if (!id.equals(flying)) {
            add("throw", place(call), "id", id);
            flying = id;
        }
        while (calls.size() > stack.size()) {
            Call ended = calls.peek();
            add("propagate", place(ended), "id", id);
            events.get(events.size() - 1).put("runs", name(ended.method));
            add("frame-pop", place(ended), "id", ended.id);
            calls.pop();
        }
        Call handler = calls.peek();
        Location at = stack.get(0).location();
        ClassFile.Handler found = null;
        for (ClassFile.Handler h : handler.code.handlers) {
            if (h.pc == at.codeIndex() && (found == null || found.type == null)) {
                found = h;
            }
        }
        if (found == null) {
            throw new IllegalStateException("No handler at " + at);
        }
        handler.at = at;
        Map<String, Object> event = emit(found.type == null ? "finally" : "catch", lineOf(at));
        event.put("id", id);
        if (found.type != null) {
            event.put("type", simple(found.type));
            flying = null;
        }
        handler.pushed.clear();
        thrown = null;
        returned = null;
        writes.clear();
    }

    private boolean hasOpen(Call call, ObjectReference exception) {
        for (Map<String, Object> open : call.unbound) {
            if (exception.referenceType().name().equals(open.get("type"))) {
                return true;
            }
        }
        return false;
    }

    // ---------- Where a value came from ----------

    /** Keeps the instructions that only put a variable or a constant on the operand stack. Everything else ends the list. */
    private void remember(Call call, int op, byte[] code, int bci, ClassFile file) throws Exception {
        String push = null;
        if (op >= 1 && op <= 20) {
            push = "";
        } else if (op >= 21 && op <= 45) {
            int slot = op <= 25 ? code[bci + 1] & 0xff : (op - 26) % 4;
            push = "";
            for (LocalVariable v : call.method.variables()) {
                if (slot(v) == slot && starts(v) <= bci && bci < ends(v)) {
                    push = v.name();
                }
            }
            if (slot == 0 && !call.method.isStatic()) {
                push = "this";
            }
        } else if (op == 180 && !call.pushed.isEmpty() && !last(call).isEmpty()) {
            push = call.pushed.remove(call.pushed.size() - 1) + "." + file.member(index(code, bci))[1];
        } else if (op == 178) {
            String[] member = file.member(index(code, bci));
            push = classFiles.containsKey(member[0]) ? simple(member[0]) + "." + member[1] : "";
        }
        if (push == null) {
            call.pushed.clear();
        } else {
            call.pushed.add(push);
        }
    }

    private static String last(Call call) {
        return call.pushed.get(call.pushed.size() - 1);
    }

    /** The variable that the value was copied from, if it was copied and not calculated. 1 is the newest value. */
    private static String origin(Call call, int fromEnd) {
        int at = call.pushed.size() - fromEnd;
        return at < 0 || call.pushed.get(at).isEmpty() ? null : call.pushed.get(at);
    }

    private void scope(Call call, StackFrame top, int before) throws Exception {
        List<LocalVariable> visible = top.location().method().variables().isEmpty() ? Collections.<LocalVariable>emptyList() : top.visibleVariables();
        for (LocalVariable v : new ArrayList<>(call.shown)) {
            if (!visible.contains(v)) {
                call.shown.remove(v);
                call.left.add(v.name());
            }
        }
        if (!call.left.isEmpty() && events.size() > before) {
            Map<String, Object> last = events.get(events.size() - 1);
            last.put("gone", new ArrayList<Object>(call.left));
            call.left.clear();
        }
    }

    // ---------- Values and objects ----------

    private Object value(Value v) {
        if (v == null) {
            return map("kind", "null");
        }
        if (v instanceof PrimitiveValue) {
            String text = v instanceof CharValue ? String.valueOf(((CharValue) v).value()) : v instanceof BooleanValue ? String.valueOf(((BooleanValue) v).value()) : v.toString();
            return map("kind", "primitive", "type", v.type().name(), "text", text);
        }
        if (v instanceof StringReference) {
            return map("kind", "string", "text", ((StringReference) v).value());
        }
        ObjectReference object = (ObjectReference) v;
        String label = labels.get(object.uniqueID());
        if (label == null) {
            for (Call call : calls) {
                for (Map<String, Object> open : call.unbound) {
                    if (simple(object.referenceType().name()).equals(simple((String) open.get("type")))) {
                        call.unbound.remove(open);
                        bind(open, object);
                        return value(v);
                    }
                }
            }
            throw new IllegalStateException("Not supported in a trace: " + object.referenceType().name());
        }
        return map("kind", "reference", "id", label);
    }

    /** From now on the label means exactly this object of the running machine. */
    private void bind(Map<String, Object> open, ObjectReference object) {
        String id = (String) open.get("id");
        name(object, id);
        Map<String, Object> planned = asMap(open.get("view"));
        Map<String, Object> real = view(id, object);
        List<Map<String, Object>> stores = openStores.remove(id);
        if (stores != null) {
            List<Object> empty = new ArrayList<>();
            List<?> elements = (List<?>) real.get("elements");
            for (int i = 0; i < elements.size(); i++) {
                empty.add(i < stores.size() ? zero(((ArrayType) object.referenceType()).componentTypeName()) : elements.get(i));
            }
            planned.put("elements", empty);
            for (Map<String, Object> store : stores) {
                store.put("value", elements.get((Integer) store.get("index")));
            }
        } else if (planned.containsKey("library")) {
            planned.putAll(real);
        } else if (!planned.equals(real)) {
            throw new IllegalStateException("A new object does not start with empty fields: " + real);
        }
        lastView.put(id, real);
    }

    private void name(ObjectReference object, String id) {
        object.disableCollection();
        labels.put(object.uniqueID(), id);
        objects.put(id, object);
    }

    private String label(String type) {
        Integer count = counters.get(type);
        counters.put(type, count == null ? 1 : count + 1);
        return type + "#" + (count == null ? 1 : count + 1);
    }

    /** One object as it is drawn. For classes of the library only what the lesson needs, read from the real fields. */
    private Map<String, Object> view(String id, ObjectReference object) {
        String type = object.referenceType().name();
        Map<String, Object> view = map("id", id, "type", simple(type), "shape", object instanceof ArrayReference ? "array" : shape(type));
        if (object instanceof ArrayReference) {
            view.put("elements", values(((ArrayReference) object).getValues()));
            return view;
        }
        List<Object> fields = new ArrayList<>();
        if (classFiles.containsKey(type)) {
            for (Field field : instanceFields(object.referenceType())) {
                Map<String, Object> f = describe(field);
                f.put("value", value(object.getValue(field)));
                fields.add(f);
            }
        } else if (type.equals("java.util.ArrayList")) {
            view.put("library", true);
            fields.add(read(object, "size"));
            int size = Integer.parseInt((String) asMap(asMap(fields.get(0)).get("value")).get("text"));
            ArrayReference data = (ArrayReference) object.getValue(object.referenceType().fieldByName("elementData"));
            view.put("elements", size == 0 ? new ArrayList<>() : values(data.getValues(0, size)));
        } else if (type.equals("java.util.LinkedList")) {
            view.put("library", true);
            for (ObjectReference node = (ObjectReference) get(object, "first"); node != null; node = (ObjectReference) get(node, "next")) {
                if (!labels.containsKey(node.uniqueID())) {
                    name(node, label("Node"));
                }
            }
            fields.addAll(Arrays.asList(read(object, "size"), read(object, "first"), read(object, "last")));
        } else if (type.equals("java.util.LinkedList$Node")) {
            view.put("library", true);
            view.put("internal", true);
            fields.addAll(Arrays.asList(read(object, "item"), read(object, "next"), read(object, "prev")));
        } else if (object.referenceType() instanceof ClassType && isThrowable((ClassType) object.referenceType())) {
            view.put("library", true);
            Map<String, Object> message = read(object, "detailMessage");
            message.put("name", "message");
            fields.add(message);
        } else {
            throw new IllegalStateException("Not supported in a trace: " + type);
        }
        view.put("fields", fields);
        return view;
    }

    private static String shape(String type) {
        return type.equals("java.util.ArrayList") ? "list" : type.equals("java.util.LinkedList") ? "linked-list" : type.endsWith("LinkedList$Node") ? "node" : "object";
    }

    private static boolean isThrowable(ClassType type) {
        return type != null && (type.name().equals("java.lang.Throwable") || isThrowable(type.superclass()));
    }

    private static Value get(ObjectReference object, String field) {
        return object.getValue(object.referenceType().fieldByName(field));
    }

    private Map<String, Object> read(ObjectReference object, String name) {
        Field field = object.referenceType().fieldByName(name);
        String type = field.genericSignature() != null && field.genericSignature().startsWith("T") ? "E" : simple(field.typeName());
        return map("name", name, "type", type, "value", value(object.getValue(field)));
    }

    private List<Object> values(List<Value> values) {
        List<Object> all = new ArrayList<>();
        for (Value v : values) {
            all.add(value(v));
        }
        return all;
    }

    private static List<Field> instanceFields(ReferenceType type) {
        List<Field> fields = new ArrayList<>();
        ClassType parent = ((ClassType) type).superclass();
        if (parent != null && !parent.name().startsWith("java.")) {
            fields.addAll(instanceFields(parent));
        }
        for (Field field : type.fields()) {
            if (!field.isStatic() && !field.isSynthetic()) {
                fields.add(field);
            }
        }
        return fields;
    }

    private static Map<String, Object> describe(Field field) {
        return map("name", field.name(), "type", type(field.genericSignature(), field.typeName()), "owner", simple(field.declaringType().name()));
    }

    private Map<String, Object> staticView(ReferenceType type) {
        List<Object> fields = new ArrayList<>();
        for (Field field : type.fields()) {
            if (field.isStatic() && !field.isSynthetic()) {
                Map<String, Object> f = map("name", field.name(), "type", type(field.genericSignature(), field.typeName()));
                f.put("value", value(type.getValue(field)));
                fields.add(f);
            }
        }
        return map("name", simple(type.name()), "fields", fields);
    }

    private static Object zero(String type) {
        switch (type) {
            case "boolean": return map("kind", "primitive", "type", type, "text", "false");
            case "char": return map("kind", "primitive", "type", type, "text", "\0");
            case "double": case "float": return map("kind", "primitive", "type", type, "text", "0.0");
            case "byte": case "short": case "int": case "long": return map("kind", "primitive", "type", type, "text", "0");
            default: return map("kind", "null");
        }
    }

    // ---------- The memory of the stopped machine ----------

    private Map<String, Object> frame(Call call, StackFrame frame) {
        Method m = call.method;
        String kind = m.isStaticInitializer() ? "initializer" : m.isConstructor() ? "constructor" : m.isStatic() ? "static" : "method";
        Map<String, Object> result = map("id", call.id, "kind", kind, "class", simple(m.declaringType().name()), "method", name(m));
        if (!m.isStatic()) {
            call.self = frame.thisObject();
            result.put("self", value(frame.thisObject()));
        }
        return result;
    }

    private List<StackFrame> stack() throws Exception {
        List<StackFrame> mine = new ArrayList<>();
        for (StackFrame f : thread.frames()) {
            if (classFiles.containsKey(f.location().declaringType().name())) {
                mine.add(f);
            }
        }
        return mine;
    }

    private void snapshot() throws Exception {
        snapshots.add(map("after", events.size() - 1, "state", state(stack())));
    }

    /** Read from the machine only. The events are not used here, except for the names of the objects. */
    private Map<String, Object> state(List<StackFrame> stack) throws Exception {
        List<Object> all = new ArrayList<>();
        for (int i = stack.size() - 1; i >= 0; i--) {
            StackFrame f = stack.get(i);
            Method m = f.location().method();
            List<Object> variables = new ArrayList<>();
            if (!m.variables().isEmpty()) {
                for (LocalVariable v : sorted(f.visibleVariables())) {
                    if (!(m.name().equals("main") && v.isArgument())) {
                        variables.add(map("name", v.name(), "type", type(v.genericSignature(), v.typeName()), "value", value(f.getValue(v))));
                    }
                }
            }
            Map<String, Object> one = map("method", name(m), "class", simple(m.declaringType().name()), "variables", variables);
            if (!m.isStatic()) {
                one.put("self", value(f.thisObject()));
            }
            all.add(one);
        }
        List<Object> heap = new ArrayList<>();
        for (Map.Entry<String, ObjectReference> entry : new ArrayList<>(objects.entrySet())) {
            heap.add(view(entry.getKey(), entry.getValue()));
        }
        List<Object> classes = new ArrayList<>();
        for (ReferenceType type : statics.values()) {
            classes.add(staticView(type));
        }
        return map("frames", all, "heap", heap, "classes", classes, "printed", new String(printed.toByteArray(), StandardCharsets.UTF_8));
    }

    private static List<LocalVariable> sorted(List<LocalVariable> variables) {
        List<LocalVariable> list = new ArrayList<>(variables);
        list.sort((a, b) -> slot(a) - slot(b));
        return list;
    }

    // ---------- Places in the source ----------

    private Map<String, Object> place(Call call) throws Exception {
        ClassFile.Range range = range(call, (int) call.at.codeIndex());
        Map<String, Object> at = lineOf(call.at);
        if (range != null && range.line == range.endLine && range.line == call.at.lineNumber()) {
            at.put("from", range.column);
            at.put("to", range.endColumn);
        }
        return at;
    }

    private static Map<String, Object> lineOf(Location at) throws Exception {
        return map("file", at.sourceName(), "line", at.lineNumber());
    }

    private static Map<String, Object> where(SourceMap.Place place) {
        Map<String, Object> at = map("file", place.file, "line", place.line);
        if (place.endColumn > place.column) {
            at.put("from", place.column);
            at.put("to", place.endColumn);
        }
        return at;
    }

    private Map<String, Object> headerPlace(Method method) throws Exception {
        SourceMap.Header header = source.header(method.location().sourceName(), method.location().lineNumber());
        return where(header == null ? source.type(simple(method.declaringType().name())) : header.name);
    }

    /** The smallest piece of source that the compiler gave this instruction. */
    private static ClassFile.Range range(Call call, int bci) {
        ClassFile.Range best = null;
        for (ClassFile.Range r : call.code.ranges) {
            if (r.from <= bci && bci <= r.to && (best == null || r.to - r.from < best.to - best.from)) {
                best = r;
            }
        }
        return best;
    }

    // ---------- Names ----------

    private static String name(Method m) {
        List<String> types = new ArrayList<>();
        for (String type : m.argumentTypeNames()) {
            types.add(simple(type));
        }
        String type = simple(m.declaringType().name());
        String parameters = m.name().equals("main") ? "" : String.join(", ", types);
        return m.isStaticInitializer() ? type : m.isConstructor() ? type + "(" + parameters + ")" : type + "." + m.name() + "(" + parameters + ")";
    }

    private static String simple(String type) {
        return type.replaceAll("[\\w.]*[.$](?=\\w)", "");
    }

    /** "(ILjava/lang/Object;)V" as "(int, Object)". */
    private static String parameters(String descriptor) {
        List<String> types = new ArrayList<>();
        int[] at = {1};
        while (descriptor.charAt(at[0]) != ')') {
            types.add(signature(descriptor, at));
        }
        return "(" + String.join(", ", types) + ")";
    }

    private static String type(String generic, String plain) {
        return generic == null ? simple(plain) : signature(generic, new int[] {0});
    }

    private static String signature(String text, int[] at) {
        char c = text.charAt(at[0]++);
        int start = at[0];
        switch (c) {
            case 'I': return "int";
            case 'Z': return "boolean";
            case 'C': return "char";
            case 'D': return "double";
            case 'F': return "float";
            case 'J': return "long";
            case 'S': return "short";
            case 'B': return "byte";
            case '[': return signature(text, at) + "[]";
            case 'T':
                at[0] = text.indexOf(';', start) + 1;
                return text.substring(start, at[0] - 1);
            default:
                while (text.charAt(at[0]) != ';' && text.charAt(at[0]) != '<') {
                    at[0]++;
                }
                StringBuilder name = new StringBuilder(simple(text.substring(start, at[0]).replace('/', '.')));
                if (text.charAt(at[0]) == '<') {
                    at[0]++;
                    List<String> arguments = new ArrayList<>();
                    while (text.charAt(at[0]) != '>') {
                        arguments.add(signature(text, at));
                    }
                    at[0]++;
                    name.append('<').append(String.join(", ", arguments)).append('>');
                }
                at[0]++;
                return name.toString();
        }
    }

    private static String primitive(int code) {
        return new String[] {"boolean", "char", "float", "double", "byte", "short", "int", "long"}[code - 4];
    }

    private static int opcode(Location at) {
        return at.method().bytecodes()[(int) at.codeIndex()] & 0xff;
    }

    private static int index(byte[] code, int bci) {
        return (code[bci + 1] & 0xff) << 8 | code[bci + 2] & 0xff;
    }

    /** The debugger interface knows the slot and the range of a variable, but only its implementation offers them. */
    private static int slot(LocalVariable v) {
        return (Integer) hidden(v, "slot");
    }

    private static long starts(LocalVariable v) {
        return ((Location) hidden(v, "scopeStart")).codeIndex();
    }

    /** One past the last instruction where the variable exists. */
    private static long ends(LocalVariable v) {
        return ((Location) hidden(v, "scopeEnd")).codeIndex() + 1;
    }

    private static Object hidden(LocalVariable v, String field) {
        try {
            java.lang.reflect.Field f = v.getClass().getDeclaredField(field);
            f.setAccessible(true);
            return f.get(v);
        } catch (ReflectiveOperationException e) {
            throw new IllegalStateException(e);
        }
    }

    // ---------- Output and writing ----------

    private String read(boolean all) throws IOException {
        ByteArrayOutputStream now = new ByteArrayOutputStream();
        if (all) {
            for (int b = out.read(); b >= 0; b = out.read()) {
                now.write(b);
            }
        } else {
            while (out.available() > 0) {
                now.write(out.read());
            }
        }
        now.writeTo(printed);
        return new String(now.toByteArray(), StandardCharsets.UTF_8);
    }

    private Map<String, Object> emit(String kind, Map<String, Object> at) {
        Map<String, Object> event = map("kind", kind, "at", at);
        events.add(event);
        return event;
    }

    private void add(String kind, Map<String, Object> at, String key, Object fact) {
        emit(kind, at).put(key, fact);
    }

    @SuppressWarnings("unchecked")
    private static Map<String, Object> asMap(Object o) {
        return (Map<String, Object>) o;
    }

    private static Map<String, Object> map(Object... pairs) {
        Map<String, Object> map = new LinkedHashMap<>();
        for (int i = 0; i < pairs.length; i += 2) {
            map.put((String) pairs[i], pairs[i + 1]);
        }
        return map;
    }

    private static void json(Object o, StringBuilder out) {
        if (o instanceof Map) {
            out.append('{');
            String comma = "";
            for (Map.Entry<?, ?> e : ((Map<?, ?>) o).entrySet()) {
                out.append(comma);
                json(e.getKey(), out);
                out.append(':');
                json(e.getValue(), out);
                comma = ",";
            }
            out.append('}');
        } else if (o instanceof List) {
            out.append('[');
            String comma = "";
            for (Object item : (List<?>) o) {
                out.append(comma);
                json(item, out);
                comma = ",";
            }
            out.append(']');
        } else if (o instanceof String) {
            out.append('"');
            for (char c : ((String) o).toCharArray()) {
                if (c == '"' || c == '\\') {
                    out.append('\\').append(c);
                } else if (c < ' ') {
                    out.append(String.format("\\u%04x", (int) c));
                } else {
                    out.append(c);
                }
            }
            out.append('"');
        } else {
            out.append(o);
        }
    }
}
