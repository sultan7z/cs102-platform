package cs102run;

import com.sun.tools.javac.api.JavacTaskImpl;
import com.sun.tools.javac.api.JavacTool;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.lang.reflect.Field;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.TreeMap;
import javax.tools.DiagnosticCollector;
import javax.tools.FileObject;
import javax.tools.ForwardingJavaFileManager;
import javax.tools.JavaFileManager;
import javax.tools.JavaFileObject;
import javax.tools.SimpleJavaFileObject;

/**
 * The prototype of live tracing. It compiles a program, adds reports to its classes and lets the launcher of the app run
 * them, with the same protections as every other program. The launcher itself is not changed.
 */
public class Tracer {
    private static final int DEPTH_LIMIT = 1000;
    private static Map<String, byte[]> original = new TreeMap<>();
    private static Map<String, byte[]> woven;
    private static List<Site> sites;

    /** Compiles, checks and weaves. The answer says "ready" or lists what is wrong, each with its place in the source of the program. */
    public static String prepare(String packed) {
        original = new TreeMap<>();
        woven = null;
        sites = null;
        List<String> problems = new ArrayList<>();
        long[] times = {System.currentTimeMillis(), 0, 0};
        String state = "ready";
        try {
            Meaning meaning = compile(packed, problems);
            times[1] = System.currentTimeMillis();
            if (!problems.isEmpty()) {
                state = "compile-error";
            } else if (!meaning.refused.isEmpty()) {
                state = "unsupported";
                for (Unsupported u : meaning.refused) {
                    problems.add(problem(u.code, u.getMessage(), u.file, u.line, u.column));
                }
            } else {
                List<Site> found = new ArrayList<>();
                woven = Weaver.weave(original, meaning, found);
                sites = found;
            }
        } catch (Unsupported u) {
            state = "unsupported";
            problems.add(problem(u.code, u.getMessage(), u.file, u.line, u.column));
        } catch (Exception | LinkageError | AssertionError e) {
            state = "internal";
            problems.add(problem("internal", String.valueOf(e), "", 0, 0));
        }
        times[2] = System.currentTimeMillis();
        long before = 0;
        long after = 0;
        for (String name : original.keySet()) {
            before += original.get(name).length;
            after += woven == null ? 0 : woven.get(name).length;
        }
        return "{\"state\":\"" + state + "\",\"problems\":" + problems + ",\"compileMs\":" + (times[1] - times[0]) + ",\"weaveMs\":" + (times[2] - Math.max(times[1], times[0]))
            + ",\"classBytes\":" + before + ",\"wovenBytes\":" + after + "}";
    }

    /** Runs the prepared program. Its output goes to the console of the app, and its events only into this answer. */
    public static String run(int run, String mainClass, String stdin, String limits) throws Exception {
        if (woven == null) {
            return "{\"run\":" + run + ",\"end\":\"not-ready\"}";
        }
        Limits most = new Limits(limits);
        give(woven);
        Live.start(sites, most);
        try {
            String[] end = Launcher.run(mainClass, stdin, most.millis, DEPTH_LIMIT).split("\u0001", -1);
            String stopped = Live.stopped();
            return "{\"run\":" + run + ",\"end\":\"" + (stopped == null ? end[0] : stopped.startsWith("internal") ? "internal" : "limit") + "\",\"limit\":" + (stopped == null ? "null" : Json.text(stopped))
                + ",\"file\":" + Json.text(end[1]) + ",\"line\":" + (end[2].isEmpty() ? "0" : end[2]) + ",\"numbers\":" + Live.numbers() + ",\"events\":" + Live.events() + "}";
        } finally {
            Live.clear();
        }
    }

    /** Lets the launcher run the classes of the program without any report in them. */
    public static void useOriginal() throws ReflectiveOperationException {
        give(original);
    }

    /** The launcher runs what its own compile method left in this field. */
    private static void give(Map<String, byte[]> classes) throws ReflectiveOperationException {
        Map<String, ByteArrayOutputStream> streams = new HashMap<>();
        for (Map.Entry<String, byte[]> c : classes.entrySet()) {
            ByteArrayOutputStream bytes = new ByteArrayOutputStream();
            bytes.write(c.getValue(), 0, c.getValue().length);
            streams.put(c.getKey(), bytes);
        }
        Field field = Launcher.class.getDeclaredField("classes");
        field.setAccessible(true);
        field.set(null, streams);
    }

    /** The options are those of the launcher, and -Xjcov, which only adds a table of source places. */
    private static Meaning compile(String packed, List<String> problems) throws IOException {
        List<JavaFileObject> units = new ArrayList<>();
        for (String record : packed.split("\u0002")) {
            final String[] parts = record.split("\u0001", 2);
            units.add(new SimpleJavaFileObject(URI.create("string:///" + parts[0]), JavaFileObject.Kind.SOURCE) {
                @Override
                public CharSequence getCharContent(boolean ignoreEncodingErrors) {
                    return parts[1];
                }
            });
        }
        final Map<String, ByteArrayOutputStream> classes = new TreeMap<>();
        JavacTool javac = JavacTool.create();
        DiagnosticCollector<JavaFileObject> found = new DiagnosticCollector<>();
        JavaFileManager files = new ForwardingJavaFileManager<JavaFileManager>(javac.getStandardFileManager(found, Locale.ENGLISH, StandardCharsets.UTF_8)) {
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
        JavacTaskImpl task = (JavacTaskImpl) javac.getTask(null, files, found, Arrays.asList("-g", "-proc:none", "-Xlint:unchecked", "-Xjcov"), null, units);
        Meaning meaning = new Meaning(task, found);
        if (meaning.refused.isEmpty() && !Meaning.failed(found)) {
            task.generate();
        }
        if (Meaning.failed(found)) {
            explain(packed, problems);
            return meaning;
        }
        for (Map.Entry<String, ByteArrayOutputStream> c : classes.entrySet()) {
            original.put(c.getKey(), c.getValue().toByteArray());
        }
        return meaning;
    }

    /** The app compiles the same program once more, so the messages and places are the ones that students know. */
    private static void explain(String packed, List<String> problems) throws IOException {
        for (String record : Launcher.compile(packed).split("\u0002")) {
            String[] parts = record.split("\u0001", -1);
            if (parts[0].equals("ERROR")) {
                problems.add(problem(parts[4], parts[5], parts[1], Integer.parseInt(parts[2]), Integer.parseInt(parts[3])));
            }
        }
        if (problems.isEmpty()) {
            throw new IllegalStateException("The program compiles for the app and not for the tracer");
        }
    }

    private static String problem(String code, String message, String file, int line, int column) {
        return "{\"code\":" + Json.text(code) + ",\"message\":" + Json.text(message) + ",\"file\":" + Json.text(file) + ",\"line\":" + Math.max(0, line) + ",\"column\":" + Math.max(0, column) + "}";
    }
}
