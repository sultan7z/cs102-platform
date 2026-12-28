package cs102run;

import com.sun.tools.javac.api.ClientCodeWrapper;
import com.sun.tools.javac.api.JavacTaskImpl;
import com.sun.tools.javac.api.JavacTool;
import com.sun.tools.javac.util.RichDiagnosticFormatter;
import com.sun.tools.javac.util.SharedNameTable;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.io.PrintStream;
import java.lang.reflect.InvocationTargetException;
import java.lang.reflect.Method;
import java.lang.reflect.Modifier;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import javax.tools.Diagnostic;
import javax.tools.DiagnosticCollector;
import javax.tools.FileObject;
import javax.tools.ForwardingJavaFileManager;
import javax.tools.JavaFileManager;
import javax.tools.JavaFileObject;
import javax.tools.SimpleJavaFileObject;

public class Launcher {
    private static final String FIELD = "\u0001";
    private static final String RECORD = "\u0002";
    private static final int PRINTED_CALLS = 10;
    /** CheerpJ reports its own stack overflow as an ArithmeticException without a message. */
    private static final int NATIVE_OVERFLOW_DEPTH = 200;
    private static Map<String, ByteArrayOutputStream> classes = new HashMap<>();

    public static String compile(String packed) throws IOException {
        List<JavaFileObject> units = new ArrayList<>();
        for (String record : packed.split(RECORD)) {
            String[] parts = record.split(FIELD, 2);
            units.add(new Source(parts[0], parts[1]));
        }
        classes = new HashMap<>();
        JavacTool javac = JavacTool.create();
        DiagnosticCollector<JavaFileObject> found = new DiagnosticCollector<>();
        RichDiagnosticFormatter formatter;
        try (Memory files = new Memory(javac.getStandardFileManager(found, Locale.ENGLISH, StandardCharsets.UTF_8))) {
            JavacTaskImpl task = (JavacTaskImpl) javac.getTask(null, files, found, Arrays.asList("-g", "-proc:none", "-Xlint:unchecked"), null, units);
            formatter = RichDiagnosticFormatter.instance(task.getContext());
            task.call();
        } finally {
            // javac keeps the table of names of every compile for the next one, but never takes it. This takes it out.
            SharedNameTable.create(null);
        }
        StringBuilder out = new StringBuilder();
        for (Diagnostic<? extends JavaFileObject> d : found.getDiagnostics()) {
            String file = d.getSource() == null ? "" : d.getSource().getName().replaceFirst("^/", "");
            out.append(d.getKind()).append(FIELD).append(file).append(FIELD).append(d.getLineNumber()).append(FIELD)
                    .append(d.getColumnNumber()).append(FIELD).append(d.getCode()).append(FIELD)
                    .append(formatter.formatMessage(((ClientCodeWrapper.DiagnosticSourceUnwrapper) d).d, Locale.ENGLISH)).append(RECORD);
        }
        return out.toString();
    }

    public static native void emit(int stream, String text);

    public static String run(String mainClass, String stdin, int limitMillis, int depthLimit) throws Exception {
        PrintStream out = System.out;
        PrintStream err = System.err;
        InputStream in = System.in;
        System.setIn(new ByteArrayInputStream(stdin.getBytes(StandardCharsets.UTF_8)));
        System.setOut(new PrintStream(new Pipe(1), true, "UTF-8"));
        System.setErr(new PrintStream(new Pipe(2), true, "UTF-8"));
        Workspace.clear(new File(System.getProperty("user.dir")));
        Guard.start(limitMillis, depthLimit, classes.keySet());
        try {
            Method main = Class.forName(mainClass, true, new Loader(classes)).getMethod("main", String[].class);
            if (!Modifier.isStatic(main.getModifiers())) {
                System.err.println("Error: Main method is not static in class " + mainClass);
                return "exception" + FIELD + FIELD + FIELD;
            }
            main.setAccessible(true);
            main.invoke(null, (Object) new String[0]);
            return "ok" + FIELD + FIELD + FIELD + Guard.deepest();
        } catch (NoSuchMethodException e) {
            System.err.println("Error: Main method not found in class " + mainClass);
            return "exception" + FIELD + FIELD + FIELD;
        } catch (ClassNotFoundException e) {
            System.err.println("Error: Could not find or load main class " + mainClass);
            return "exception" + FIELD + FIELD + FIELD;
        } catch (InvocationTargetException e) {
            return report(e.getCause());
        } catch (ExceptionInInitializerError | Guard.TimeLimit | Guard.Exit e) {
            return report(e);
        } finally {
            System.out.flush();
            System.err.flush();
            System.setOut(out);
            System.setErr(err);
            System.setIn(in);
        }
    }

    private static String report(Throwable error) {
        System.out.flush();
        String where = FIELD + Guard.file() + FIELD + Guard.line() + FIELD + Guard.deepest();
        if (error instanceof Guard.TimeLimit) {
            return "timeout" + where;
        }
        if (error instanceof Guard.Exit) {
            return "exit" + where;
        }
        Guard.record(error);
        if (error instanceof ArithmeticException && error.getMessage() == null && Guard.depth > NATIVE_OVERFLOW_DEPTH) {
            StackOverflowError overflow = new StackOverflowError();
            overflow.setStackTrace(error.getStackTrace());
            error = overflow;
        }
        StackTraceElement[] trace = error.getStackTrace();
        int more = trace.length - PRINTED_CALLS;
        if (more > PRINTED_CALLS) {
            error.setStackTrace(Arrays.copyOf(trace, PRINTED_CALLS));
        }
        System.err.print("Exception in thread \"main\" ");
        error.printStackTrace();
        if (more > PRINTED_CALLS) {
            System.err.println("\t... " + more + " more calls");
        }
        return "exception" + where;
    }

    private static class Pipe extends OutputStream {
        private final int stream;
        private final ByteArrayOutputStream pending = new ByteArrayOutputStream();

        Pipe(int stream) {
            this.stream = stream;
        }

        @Override
        public synchronized void write(int b) {
            pending.write(b);
        }

        @Override
        public synchronized void write(byte[] data, int from, int length) {
            pending.write(data, from, length);
        }

        @Override
        public synchronized void flush() {
            if (pending.size() > 0) {
                emit(stream, new String(pending.toByteArray(), StandardCharsets.UTF_8));
                pending.reset();
            }
        }
    }

    private static class Source extends SimpleJavaFileObject {
        private final String text;

        Source(String name, String text) {
            super(URI.create("string:///" + name), Kind.SOURCE);
            this.text = text;
        }

        @Override
        public CharSequence getCharContent(boolean ignoreEncodingErrors) {
            return text;
        }
    }

    private static class Memory extends ForwardingJavaFileManager<JavaFileManager> {
        Memory(JavaFileManager parent) {
            super(parent);
        }

        @Override
        public JavaFileObject getJavaFileForOutput(Location location, final String name, JavaFileObject.Kind kind, FileObject sibling) {
            return new SimpleJavaFileObject(URI.create("memory:///" + name.replace('.', '/') + kind.extension), kind) {
                @Override
                public OutputStream openOutputStream() {
                    ByteArrayOutputStream bytes = new ByteArrayOutputStream();
                    classes.put(name, bytes);
                    return bytes;
                }
            };
        }
    }

    private static class Loader extends ClassLoader {
        private final Map<String, ByteArrayOutputStream> compiled;

        Loader(Map<String, ByteArrayOutputStream> compiled) {
            this.compiled = compiled;
        }

        @Override
        protected Class<?> findClass(String name) throws ClassNotFoundException {
            ByteArrayOutputStream bytes = compiled.get(name);
            if (bytes == null) {
                throw new ClassNotFoundException(name);
            }
            byte[] guarded = Instrumenter.instrument(bytes.toByteArray());
            return defineClass(name, guarded, 0, guarded.length);
        }
    }
}
