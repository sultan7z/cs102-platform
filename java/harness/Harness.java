import com.sun.tools.javac.api.ClientCodeWrapper;
import com.sun.tools.javac.api.JavacTaskImpl;
import com.sun.tools.javac.api.JavacTool;
import com.sun.tools.javac.util.RichDiagnosticFormatter;
import cs102run.Guard;
import cs102run.Instrumenter;
import cs102run.Workspace;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.DataInputStream;
import java.io.DataOutputStream;
import java.io.EOFException;
import java.io.File;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.io.PrintStream;
import java.lang.reflect.InvocationTargetException;
import java.lang.reflect.Method;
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

/** Compiles and runs batches of small programs on a real JDK 8. Reads jobs from stdin, writes results to stdout. */
public class Harness {
    private static final int RECORD = 1;
    private static final int GUARD = 2;
    private static final long LIMIT_MS = 3000;
    private static final PrintStream REAL_OUT = System.out;
    private static File folder;

    public static void main(String[] args) throws Exception {
        folder = new File(args[0]).getCanonicalFile();
        if (!folder.equals(new File("").getCanonicalFile()) || folder.list().length > 0) {
            throw new IllegalArgumentException("Start the harness inside a new, empty folder");
        }
        DataInputStream in = new DataInputStream(System.in);
        ByteArrayOutputStream buffer = new ByteArrayOutputStream();
        DataOutputStream out = new DataOutputStream(buffer);
        while (true) {
            String id;
            try {
                id = read(in);
            } catch (EOFException e) {
                break;
            }
            int mode = in.readInt();
            Map<String, String> files = new HashMap<>();
            int fileCount = in.readInt();
            for (int i = 0; i < fileCount; i++) {
                files.put(read(in), read(in));
            }
            int runCount = in.readInt();
            String[][] runs = new String[runCount][];
            for (int i = 0; i < runCount; i++) {
                runs[i] = new String[] {read(in), read(in)};
            }
            write(out, id);
            Map<String, byte[]> classes = compile(files, out);
            out.writeInt(classes == null ? 0 : runCount);
            if (classes != null) {
                for (String[] run : runs) {
                    execute(classes, run[0], run[1], mode, out);
                }
            }
        }
        REAL_OUT.write(buffer.toByteArray());
        REAL_OUT.flush();
        System.exit(0);
    }

    private static Map<String, byte[]> compile(Map<String, String> files, DataOutputStream out) throws IOException {
        List<JavaFileObject> units = new ArrayList<>();
        for (final Map.Entry<String, String> file : files.entrySet()) {
            units.add(new SimpleJavaFileObject(URI.create("string:///" + file.getKey()), JavaFileObject.Kind.SOURCE) {
                @Override
                public CharSequence getCharContent(boolean ignoreEncodingErrors) {
                    return file.getValue();
                }
            });
        }
        final Map<String, ByteArrayOutputStream> compiled = new HashMap<>();
        JavacTool javac = JavacTool.create();
        DiagnosticCollector<JavaFileObject> found = new DiagnosticCollector<>();
        JavaFileManager memory = new ForwardingJavaFileManager<JavaFileManager>(javac.getStandardFileManager(found, Locale.ENGLISH, StandardCharsets.UTF_8)) {
            @Override
            public JavaFileObject getJavaFileForOutput(Location location, final String name, JavaFileObject.Kind kind, FileObject sibling) {
                return new SimpleJavaFileObject(URI.create("memory:///" + name.replace('.', '/') + kind.extension), kind) {
                    @Override
                    public OutputStream openOutputStream() {
                        ByteArrayOutputStream bytes = new ByteArrayOutputStream();
                        compiled.put(name, bytes);
                        return bytes;
                    }
                };
            }
        };
        JavacTaskImpl task = (JavacTaskImpl) javac.getTask(null, memory, found, Arrays.asList("-g", "-proc:none"), null, units);
        RichDiagnosticFormatter formatter = RichDiagnosticFormatter.instance(task.getContext());
        boolean ok = task.call();
        List<Diagnostic<? extends JavaFileObject>> errors = new ArrayList<>();
        for (Diagnostic<? extends JavaFileObject> d : found.getDiagnostics()) {
            if (d.getKind() == Diagnostic.Kind.ERROR) {
                errors.add(d);
            }
        }
        out.writeInt(errors.size());
        for (Diagnostic<? extends JavaFileObject> d : errors) {
            write(out, d.getSource() == null ? "" : d.getSource().getName().replaceFirst("^/", ""));
            out.writeInt((int) d.getLineNumber());
            write(out, d.getCode());
            write(out, formatter.formatMessage(((ClientCodeWrapper.DiagnosticSourceUnwrapper) d).d, Locale.ENGLISH));
        }
        if (!ok) {
            return null;
        }
        Map<String, byte[]> classes = new HashMap<>();
        for (Map.Entry<String, ByteArrayOutputStream> entry : compiled.entrySet()) {
            classes.put(entry.getKey(), entry.getValue().toByteArray());
        }
        return classes;
    }

    private static void execute(final Map<String, byte[]> classes, final String mainClass, String stdin, final int mode, DataOutputStream out) throws Exception {
        final ByteArrayOutputStream stdout = new ByteArrayOutputStream();
        final Throwable[] failure = new Throwable[1];
        InputStream realIn = System.in;
        System.setIn(new ByteArrayInputStream(stdin.getBytes(StandardCharsets.UTF_8)));
        System.setOut(new PrintStream(stdout, true, "UTF-8"));
        PrintStream realErr = System.err;
        System.setErr(new PrintStream(new ByteArrayOutputStream()));
        Workspace.clear(folder);
        LineRecorder.start(mode == RECORD ? stdout : null);
        Guard.start(LIMIT_MS, 5000, classes.keySet());
        Thread thread = new Thread(null, new Runnable() {
            @Override
            public void run() {
                try {
                    ClassLoader loader = new ClassLoader(Harness.class.getClassLoader()) {
                        @Override
                        protected Class<?> findClass(String name) throws ClassNotFoundException {
                            byte[] bytes = classes.get(name);
                            if (bytes == null) {
                                throw new ClassNotFoundException(name);
                            }
                            byte[] ready = mode == RECORD ? LineRecorder.instrument(bytes) : mode == GUARD ? Instrumenter.instrument(bytes) : bytes;
                            return defineClass(name, ready, 0, ready.length);
                        }
                    };
                    Method main = Class.forName(mainClass, true, loader).getMethod("main", String[].class);
                    main.setAccessible(true);
                    main.invoke(null, (Object) new String[0]);
                } catch (InvocationTargetException e) {
                    failure[0] = e.getCause();
                } catch (Throwable e) {
                    failure[0] = e;
                }
            }
        }, "main");
        thread.setDaemon(true);
        thread.start();
        thread.join(LIMIT_MS);
        boolean timedOut = thread.isAlive();
        System.setOut(REAL_OUT);
        System.setErr(realErr);
        System.setIn(realIn);
        write(out, new String(stdout.toByteArray(), StandardCharsets.UTF_8));
        write(out, timedOut ? "timeout" : failure[0] == null ? "" : failure[0].toString());
        write(out, LineRecorder.stop());
        write(out, trace(failure[0], mode, classes));
        if (timedOut) {
            thread.stop();
        }
    }

    private static String trace(Throwable failure, int mode, Map<String, byte[]> classes) {
        StringBuilder text = new StringBuilder();
        if (failure != null) {
            if (mode == GUARD) {
                Guard.record(failure);
            }
            for (StackTraceElement frame : failure.getStackTrace()) {
                if (classes.containsKey(frame.getClassName())) {
                    text.append(frame).append('\n');
                }
            }
        }
        return text.toString();
    }

    private static String read(DataInputStream in) throws IOException {
        byte[] bytes = new byte[in.readInt()];
        in.readFully(bytes);
        return new String(bytes, StandardCharsets.UTF_8);
    }

    private static void write(DataOutputStream out, String text) throws IOException {
        byte[] bytes = text.getBytes(StandardCharsets.UTF_8);
        out.writeInt(bytes.length);
        out.write(bytes);
    }
}
