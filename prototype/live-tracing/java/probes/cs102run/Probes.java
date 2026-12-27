package cs102run;

import com.sun.source.tree.CompilationUnitTree;
import com.sun.source.tree.ExpressionTree;
import com.sun.source.tree.VariableTree;
import com.sun.source.util.TreePathScanner;
import com.sun.source.util.Trees;
import com.sun.tools.javac.api.JavacTaskImpl;
import com.sun.tools.javac.api.JavacTool;
import com.sun.tools.javac.tree.JCTree;
import com.sun.tools.javac.tree.TreeMaker;
import com.sun.tools.javac.tree.TreeTranslator;
import com.sun.tools.javac.util.Context;
import com.sun.tools.javac.util.List;
import com.sun.tools.javac.util.Names;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.lang.ref.WeakReference;
import java.lang.reflect.Field;
import java.lang.reflect.InvocationTargetException;
import java.net.URI;
import java.util.Arrays;
import java.util.HashSet;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.TreeMap;
import javax.tools.Diagnostic;
import javax.tools.DiagnosticCollector;
import javax.tools.FileObject;
import javax.tools.ForwardingJavaFileManager;
import javax.tools.JavaFileManager;
import javax.tools.JavaFileObject;
import javax.tools.SimpleJavaFileObject;

import jdk.internal.org.objectweb.asm.Attribute;
import jdk.internal.org.objectweb.asm.ClassReader;
import jdk.internal.org.objectweb.asm.ClassWriter;
import jdk.internal.org.objectweb.asm.Label;
import jdk.internal.org.objectweb.asm.Opcodes;
import jdk.internal.org.objectweb.asm.tree.AbstractInsnNode;
import jdk.internal.org.objectweb.asm.tree.ClassNode;
import jdk.internal.org.objectweb.asm.tree.InsnNode;
import jdk.internal.org.objectweb.asm.tree.JumpInsnNode;
import jdk.internal.org.objectweb.asm.tree.LineNumberNode;
import jdk.internal.org.objectweb.asm.tree.LocalVariableNode;
import jdk.internal.org.objectweb.asm.tree.MethodInsnNode;
import jdk.internal.org.objectweb.asm.tree.MethodNode;
import jdk.internal.org.objectweb.asm.tree.VarInsnNode;

/**
 * Small experiments that decided the architecture of live tracing. Every one runs on JDK 8 and in the browser.
 * They are kept as evidence and are not used by the tracer.
 */
public class Probes {
    static final StringBuilder log = new StringBuilder();

    public static String run() {
        StringBuilder out = new StringBuilder();
        String[] names = {"identity", "weak", "weakAfterGc", "stackLines", "debugger", "memory", "reflection", "tree", "types", "ranges", "sameCode",
            "astSimple", "astIncrement", "astConstant", "astLoop", "bytecodeStores", "bytecodeIncrement", "bytecodeBlind", "nanos"};
        for (String name : names) {
            String result;
            try {
                result = String.valueOf(Probes.class.getDeclaredMethod(name).invoke(null));
            } catch (InvocationTargetException e) {
                result = "FAILED " + e.getCause();
            } catch (Throwable e) {
                result = "FAILED " + e;
            }
            out.append(name).append('\u0001').append(result).append('\u0002');
        }
        return out.toString();
    }

    // ---------- The runtime ----------

    static class Same {
        static int calls;

        @Override
        public boolean equals(Object o) {
            calls++;
            return true;
        }

        @Override
        public int hashCode() {
            calls++;
            return 1;
        }
    }

    /** Two objects that say they are equal must stay different, and their own methods must not run. */
    static String identity() {
        Same a = new Same();
        Same b = new Same();
        Set<Integer> codes = new HashSet<>();
        for (int i = 0; i < 1000; i++) {
            codes.add(System.identityHashCode(new Object()));
        }
        return "== tells them apart: " + (a != b) + ", own methods called: " + Same.calls + ", different identityHashCode for 1000 objects: " + codes.size();
    }

    static String weak() {
        Object a = new Object();
        WeakReference<Object> ref = new WeakReference<>(a);
        return "get() gives the same object: " + (ref.get() == a);
    }

    static String weakAfterGc() throws Exception {
        WeakReference<Object> ref = new WeakReference<Object>(new byte[1000]);
        for (int i = 0; i < 5 && ref.get() != null; i++) {
            System.gc();
            Thread.sleep(20);
        }
        return ref.get() == null ? "cleared after System.gc()" : "still there after System.gc()";
    }

    static String stackLines() {
        StackTraceElement e = new Throwable().getStackTrace()[0];
        return "line number in a stack trace: " + e.getLineNumber();
    }

    static String debugger() {
        StringBuilder found = new StringBuilder();
        for (String name : new String[] {"com.sun.jdi.Bootstrap", "sun.jvmti.AgentLoader", "java.lang.instrument.Instrumentation", "sun.instrument.InstrumentationImpl"}) {
            try {
                Class.forName(name);
                found.append(name).append(": class exists. ");
            } catch (Throwable e) {
                found.append(name).append(": ").append(e.getClass().getSimpleName()).append(". ");
            }
        }
        return found.toString();
    }

    static String memory() {
        Runtime r = Runtime.getRuntime();
        long before = r.totalMemory() - r.freeMemory();
        byte[][] keep = new byte[20][];
        for (int i = 0; i < keep.length; i++) {
            keep[i] = new byte[1 << 20];
        }
        return "used memory grows by " + (r.totalMemory() - r.freeMemory() - before) / 1024 + " kB after 20480 kB were allocated, max " + r.maxMemory() / 1024 + " kB" + (keep.length > 0 ? "" : ".");
    }

    static String reflection() throws Exception {
        Field classes = Launcher.class.getDeclaredField("classes");
        classes.setAccessible(true);
        Object old = classes.get(null);
        classes.set(null, old);
        return "private field of the launcher can be read and set: " + (old instanceof Map);
    }

    // ---------- Compiling ----------

    static class Compiled {
        final Map<String, ByteArrayOutputStream> classes = new TreeMap<>();
        final DiagnosticCollector<JavaFileObject> found = new DiagnosticCollector<>();
        JavacTaskImpl task;

        Compiled(final String text, String... options) {
            JavacTool javac = JavacTool.create();
            JavaFileManager memory = new ForwardingJavaFileManager<JavaFileManager>(javac.getStandardFileManager(found, Locale.ENGLISH, null)) {
                @Override
                public JavaFileObject getJavaFileForOutput(Location location, final String name, JavaFileObject.Kind kind, FileObject sibling) {
                    return new SimpleJavaFileObject(URI.create("memory:///" + name + ".class"), kind) {
                        @Override
                        public OutputStream openOutputStream() {
                            ByteArrayOutputStream bytes = new ByteArrayOutputStream();
                            classes.put(name, bytes);
                            return bytes;
                        }
                    };
                }
            };
            JavaFileObject source = new SimpleJavaFileObject(URI.create("string:///Main.java"), JavaFileObject.Kind.SOURCE) {
                @Override
                public CharSequence getCharContent(boolean ignore) {
                    return text;
                }
            };
            java.util.List<String> all = new java.util.ArrayList<>(Arrays.asList("-g", "-proc:none", "-XDignore.symbol.file"));
            all.addAll(Arrays.asList(options));
            task = (JavacTaskImpl) javac.getTask(null, memory, found, all, null, Arrays.asList(source));
        }

        String errors() {
            StringBuilder text = new StringBuilder();
            for (Diagnostic<? extends JavaFileObject> d : found.getDiagnostics()) {
                if (d.getKind() == Diagnostic.Kind.ERROR) {
                    text.append("line ").append(d.getLineNumber()).append(": ").append(d.getMessage(Locale.ENGLISH).split("\n")[0]).append(". ");
                }
            }
            return text.toString();
        }

        ClassNode main(int flags, Attribute... attributes) {
            ClassNode node = new ClassNode();
            new ClassReader(classes.get("Main").toByteArray()).accept(node, attributes, flags);
            return node;
        }
    }

    static final String COPY = body("int a = 10;", "int b = a;", "b = 20;", "System.out.println(a + b);");
    static final String INCREMENT = body("int a = 1;", "int b = a++;", "System.out.println(a + b);");

    static String body(String... lines) {
        return "public class Main {\n    public static void main(String[] args) {\n        " + String.join("\n        ", lines) + "\n    }\n}\n";
    }

    /** The class loader of an experiment. The classes also go through the protections of the app. */
    static String execute(final Map<String, byte[]> classes) throws Exception {
        log.setLength(0);
        Guard.start(3000, 1000, classes.keySet());
        ClassLoader loader = new ClassLoader(Probes.class.getClassLoader()) {
            @Override
            protected Class<?> findClass(String name) throws ClassNotFoundException {
                byte[] bytes = classes.get(name);
                if (bytes == null) {
                    throw new ClassNotFoundException(name);
                }
                byte[] ready = Instrumenter.instrument(bytes);
                return defineClass(name, ready, 0, ready.length);
            }
        };
        java.io.PrintStream out = System.out;
        System.setOut(new java.io.PrintStream(new ByteArrayOutputStream()));
        try {
            loader.loadClass("Main").getMethod("main", String[].class).invoke(null, (Object) new String[0]);
        } finally {
            System.setOut(out);
        }
        return log.toString();
    }

    // ---------- Option A: the syntax tree ----------

    static String tree() throws Exception {
        final Compiled c = new Compiled(COPY);
        final StringBuilder text = new StringBuilder();
        for (final CompilationUnitTree unit : c.task.parse()) {
            new TreePathScanner<Void, Void>() {
                @Override
                public Void visitVariable(VariableTree v, Void none) {
                    long at = Trees.instance(c.task).getSourcePositions().getStartPosition(unit, v);
                    text.append(v.getName()).append(" at ").append(unit.getLineMap().getLineNumber(at)).append(':').append(unit.getLineMap().getColumnNumber(at)).append(' ');
                    return super.visitVariable(v, none);
                }
            }.scan(unit, null);
        }
        return text.toString();
    }

    static String types() throws Exception {
        final Compiled c = new Compiled(COPY);
        final StringBuilder text = new StringBuilder();
        Iterable<? extends CompilationUnitTree> units = c.task.parse();
        c.task.analyze();
        for (CompilationUnitTree unit : units) {
            new TreePathScanner<Void, Void>() {
                @Override
                public Void visitVariable(VariableTree v, Void none) {
                    ExpressionTree value = v.getInitializer();
                    if (value != null) {
                        text.append(value).append(" is ").append(((JCTree) value).type).append(", ");
                    }
                    return super.visitVariable(v, none);
                }
            }.scan(unit, null);
        }
        return text.toString();
    }

    public static int seen(int line, int value) {
        log.append(line).append('=').append(value).append(' ');
        return value;
    }

    public static boolean seen(int line, boolean value) {
        log.append(line).append('=').append(value).append(' ');
        return value;
    }

    /** Wraps every value that a variable gets, and every condition of a loop, in a call. This is how tree instrumentation sees values. */
    static String wrap(String program) throws Exception {
        final Compiled c = new Compiled(program);
        Context context = c.task.getContext();
        final TreeMaker make = TreeMaker.instance(context);
        final Names names = Names.instance(context);
        for (final CompilationUnitTree unit : c.task.parse()) {
            ((JCTree) unit).accept(new TreeTranslator() {
                private JCTree.JCExpression seen(JCTree.JCExpression value) {
                    make.at(value.pos);
                    JCTree.JCExpression owner = make.Select(make.Ident(names.fromString("cs102run")), names.fromString("Probes"));
                    return make.Apply(List.<JCTree.JCExpression>nil(), make.Select(owner, names.fromString("seen")),
                        List.of((JCTree.JCExpression) make.Literal((int) unit.getLineMap().getLineNumber(value.pos)), value));
                }

                @Override
                public void visitVarDef(JCTree.JCVariableDecl v) {
                    super.visitVarDef(v);
                    if (v.init != null) {
                        v.init = seen(v.init);
                    }
                }

                @Override
                public void visitAssign(JCTree.JCAssign a) {
                    super.visitAssign(a);
                    a.rhs = seen(a.rhs);
                }

                @Override
                public void visitWhileLoop(JCTree.JCWhileLoop w) {
                    super.visitWhileLoop(w);
                    w.cond = make.Parens(seen(w.cond));
                }
            });
        }
        c.task.generate();
        String errors = c.errors();
        if (!errors.isEmpty()) {
            return "does not compile any more: " + errors;
        }
        Map<String, byte[]> classes = new TreeMap<>();
        classes.put("Main", c.classes.get("Main").toByteArray());
        return "events (line=value): " + execute(classes);
    }

    static String astSimple() throws Exception {
        return wrap(COPY);
    }

    /** Two variables change in one expression. Wrapping the value shows only one of them. */
    static String astIncrement() throws Exception {
        return wrap(INCREMENT);
    }

    /** Correct Java: 10 fits into a byte because it is a constant. A call is no constant. */
    static String astConstant() throws Exception {
        return wrap(body("byte small = 10;", "System.out.println(small);"));
    }

    /** Correct Java: the end of the method cannot be reached. After wrapping it can. */
    static String astLoop() throws Exception {
        return wrap("public class Main {\n    static int f() {\n        while (true) {\n            return 1;\n        }\n    }\n    public static void main(String[] args) {\n        f();\n    }\n}\n");
    }

    // ---------- Option B: the compiled classes ----------

    /** Gives every instruction a label, so that places in the bytecode can be found again after a change. */
    static class Ranges extends Attribute {
        String text = "";

        Ranges() {
            super("CharacterRangeTable");
        }

        @Override
        protected Attribute read(ClassReader in, int at, int length, char[] buffer, int code, Label[] labels) {
            for (int i = 0; i < labels.length; i++) {
                if (labels[i] == null) {
                    labels[i] = new Label();
                }
            }
            for (int i = 0, p = at + 2; i < in.readUnsignedShort(at); i++, p += 14) {
                int start = in.readInt(p + 4);
                int end = in.readInt(p + 8);
                text += (start >>> 10) + ":" + (start & 0x3ff) + "-" + (end & 0x3ff) + " ";
            }
            return new Ranges();
        }
    }

    static String ranges() throws Exception {
        Compiled c = new Compiled(COPY, "-Xjcov");
        c.task.generate();
        Ranges ranges = new Ranges();
        ClassNode main = c.main(0, ranges);
        int instructions = 0;
        int labelled = 0;
        for (AbstractInsnNode n : main.methods.get(1).instructions.toArray()) {
            if (n.getOpcode() >= 0) {
                instructions++;
                if (n.getPrevious() != null && n.getPrevious().getOpcode() < 0) {
                    labelled++;
                }
            }
        }
        return "source ranges from the compiler: " + ranges.text + ", " + labelled + " of " + instructions + " instructions found by their place";
    }

    /** The option that adds source ranges must not change the program itself. */
    static String sameCode() throws Exception {
        String[] text = new String[2];
        for (int i = 0; i < 2; i++) {
            Compiled c = i == 0 ? new Compiled(INCREMENT) : new Compiled(INCREMENT, "-Xjcov");
            c.task.generate();
            StringBuilder ops = new StringBuilder();
            for (Object m : c.main(0).methods) {
                for (AbstractInsnNode n : ((MethodNode) m).instructions.toArray()) {
                    ops.append(n.getOpcode()).append(' ');
                }
            }
            text[i] = ops.toString();
        }
        return "same instructions with and without -Xjcov: " + text[0].equals(text[1]);
    }

    /** After each instruction that stores into a variable, reports the variable. The program is otherwise untouched. */
    static String stores(String program) throws Exception {
        Compiled c = new Compiled(program);
        c.task.generate();
        ClassNode main = c.main(ClassReader.EXPAND_FRAMES);
        for (MethodNode m : main.methods) {
            int line = 0;
            for (AbstractInsnNode n : m.instructions.toArray()) {
                if (n instanceof LineNumberNode) {
                    line = ((LineNumberNode) n).line;
                }
                int slot = n.getOpcode() == Opcodes.ISTORE ? ((VarInsnNode) n).var : n.getOpcode() == Opcodes.IINC ? ((jdk.internal.org.objectweb.asm.tree.IincInsnNode) n).var : -1;
                if (slot >= 0) {
                    MethodInsnNode call = new MethodInsnNode(Opcodes.INVOKESTATIC, "cs102run/Probes", "seen", "(II)I", false);
                    m.instructions.insert(n, new InsnNode(Opcodes.POP));
                    m.instructions.insert(n, call);
                    m.instructions.insert(n, new VarInsnNode(Opcodes.ILOAD, slot));
                    m.instructions.insert(n, new jdk.internal.org.objectweb.asm.tree.IntInsnNode(Opcodes.SIPUSH, line));
                }
            }
        }
        ClassWriter out = new ClassWriter(ClassWriter.COMPUTE_MAXS);
        main.accept(out);
        Map<String, byte[]> classes = new TreeMap<>();
        classes.put("Main", out.toByteArray());
        return "events (line=value): " + execute(classes);
    }

    static String bytecodeStores() throws Exception {
        return stores(COPY);
    }

    static String bytecodeIncrement() throws Exception {
        return stores(INCREMENT);
    }

    /** What the compiled class alone cannot say: the condition as it was written, if or while, and variables that no instruction uses. */
    static String bytecodeBlind() throws Exception {
        Compiled c = new Compiled(body("int n = 1;", "if (n > 0) { int lost = 5; }", "while (n > 0) { n--; }"));
        c.task.generate();
        MethodNode m = c.main(0).methods.get(1);
        StringBuilder text = new StringBuilder("variables in the class: ");
        for (LocalVariableNode v : m.localVariables) {
            text.append(v.name).append(' ');
        }
        text.append("- jumps: ");
        for (AbstractInsnNode n : m.instructions.toArray()) {
            if (n instanceof JumpInsnNode) {
                text.append(n.getOpcode()).append(' ');
            }
        }
        return text + "(153 to 166 are conditions, if and while look the same)";
    }

    static String nanos() {
        long start = System.nanoTime();
        for (int i = 0; i < 100_000; i++) {
            seen(i & 7, i);
            if (log.length() > 10_000) {
                log.setLength(0);
            }
        }
        return (System.nanoTime() - start) / 100_000 + " ns for one reported value";
    }
}
