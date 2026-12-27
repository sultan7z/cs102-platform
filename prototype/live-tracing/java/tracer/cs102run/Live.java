package cs102run;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.io.PrintStream;
import java.lang.ref.WeakReference;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/**
 * Called by the woven program. Turns every report into one event. It never calls a method of the program, and it never
 * keeps an object of the program alive.
 */
public class Live {
    private static class Frame {
        int id;
        Site head;
        Site calledAt;
        /** The object that `this` means. */
        String self;
        /** The variables that are drawn, in the order in which they appeared. */
        final List<Integer> shown = new ArrayList<>();
        final Map<Integer, String> names = new HashMap<>();
        final Map<Site, Integer> rounds = new HashMap<>();
    }

    private static List<Site> sites;
    private static Limits limits;
    private static StringBuilder events;
    private static int count;
    private static int frameCount;
    private static int objectCount;
    private static int deepest;
    private static List<Frame> frames;
    private static List<String> unborn;
    private static WeakReference<?>[] objects;
    private static String[] labels;
    private static String openArray;
    private static Map<String, Integer> counters;
    private static Site calledAt;
    private static Object owner;
    private static Capture capture;
    /** Why the trace was stopped, or null. */
    private static String stopped;

    static void start(List<Site> all, Limits most) {
        sites = all;
        limits = most;
        events = new StringBuilder();
        count = 0;
        frameCount = 0;
        objectCount = 0;
        deepest = 0;
        frames = new ArrayList<>();
        unborn = new ArrayList<>();
        objects = new WeakReference<?>[most.objects];
        labels = new String[most.objects];
        openArray = null;
        counters = new HashMap<>();
        calledAt = null;
        owner = null;
        capture = null;
        stopped = null;
    }

    static String events() {
        return "[" + events + "]";
    }

    static String stopped() {
        return stopped;
    }

    static String numbers() {
        return "{\"events\":" + count + ",\"objects\":" + objectCount + ",\"frames\":" + frameCount + ",\"deepest\":" + deepest + ",\"size\":" + events.length() + "}";
    }

    /** Nothing of a finished run stays behind. */
    static void clear() {
        start(null, new Limits(""));
    }

    /** Ends the program the same way as System.exit does under the protections of the app. The trace says that it is not complete. */
    private static Guard.Exit stop(String reason) {
        stopped = reason;
        return new Guard.Exit(0);
    }

    // ---------- Calls ----------

    public static void call(int site) {
        calledAt = sites.get(site);
    }

    public static void entered(int site) {
        enter(sites.get(site), null);
    }

    public static void entered(Object self, int site) {
        enter(sites.get(site), self);
    }

    private static void enter(Site head, Object receiver) {
        Frame frame = new Frame();
        frame.head = head;
        frame.id = ++frameCount;
        frame.calledAt = calledAt;
        calledAt = null;
        if (head.starts) {
            capture = new Capture(System.out);
            System.setOut(capture.stream());
            event("program-start", head.at, "", null);
        } else if (frame.calledAt == null) {
            throw stop("internal: a call from outside the program");
        } else if (head.kind.equals("constructor")) {
            frame.self = frame.calledAt.via.equals("new") ? unborn.remove(unborn.size() - 1) : top().self;
            event("constructor-enter", frame.calledAt.at, ",\"id\":" + Json.text(frame.self) + ",\"via\":\"" + frame.calledAt.via + "\",\"runs\":" + Json.text(head.runs), null);
        } else {
            frame.self = receiver == null ? null : label(receiver);
            event("method-call", frame.calledAt.at, ",\"compiled\":" + Json.text(frame.calledAt.compiled) + (receiver == null ? "" : ",\"receiver\":" + reference(frame.self)) + ",\"runs\":" + Json.text(head.runs), null);
        }
        if (frames.size() == limits.frames) {
            throw stop("frames");
        }
        frames.add(frame);
        deepest = Math.max(deepest, frames.size());
        event("frame-push", head.at, ",\"frame\":{\"id\":" + frame.id + ",\"kind\":\"" + head.kind + "\",\"class\":" + Json.text(head.owner) + ",\"method\":" + Json.text(head.runs)
            + (frame.self == null ? "" : ",\"self\":" + reference(frame.self)) + "}", null);
    }

    public static void bound(int value, int site) {
        bind(site, primitive(value, sites.get(site).descriptor));
    }

    public static void bound(long value, int site) {
        bind(site, primitive("long", String.valueOf(value)));
    }

    public static void bound(float value, int site) {
        bind(site, primitive("float", String.valueOf(value)));
    }

    public static void bound(double value, int site) {
        bind(site, primitive("double", String.valueOf(value)));
    }

    public static void bound(Object value, int site) {
        bind(site, object(value));
    }

    private static void bind(int number, String value) {
        Site site = sites.get(number);
        named("bind", site, value, top().calledAt.origins[site.opcode], null);
    }

    public static void returned(int site) {
        leave(sites.get(site), null);
    }

    public static void returned(int value, int site) {
        leave(sites.get(site), primitive(value, sites.get(site).descriptor));
    }

    public static void returned(long value, int site) {
        leave(sites.get(site), primitive("long", String.valueOf(value)));
    }

    public static void returned(float value, int site) {
        leave(sites.get(site), primitive("float", String.valueOf(value)));
    }

    public static void returned(double value, int site) {
        leave(sites.get(site), primitive("double", String.valueOf(value)));
    }

    public static void returned(Object value, int site) {
        leave(sites.get(site), object(value));
    }

    private static void leave(Site site, String value) {
        Frame frame = top();
        String runs = ",\"runs\":" + Json.text(frame.head.runs);
        if (frame.head.kind.equals("constructor")) {
            event("constructor-exit", site.at, runs + ",\"id\":" + Json.text(frame.self), null);
        } else {
            event("method-return", site.at, runs + (value == null ? "" : ",\"value\":" + value), null);
        }
        frames.remove(frames.size() - 1);
        // The caller goes on after the call. A block of the caller may have ended there.
        event("frame-pop", site.at, ",\"id\":" + frame.id, frame.head.starts ? null : frame.calledAt.visible);
        if (frame.head.starts) {
            event("program-end", site.at, "", null);
        }
    }

    // ---------- Variables ----------

    public static void stored(int value, int site) {
        store(site, primitive(value, sites.get(site).descriptor));
    }

    public static void stored(long value, int site) {
        store(site, primitive("long", String.valueOf(value)));
    }

    public static void stored(float value, int site) {
        store(site, primitive("float", String.valueOf(value)));
    }

    public static void stored(double value, int site) {
        store(site, primitive("double", String.valueOf(value)));
    }

    public static void stored(Object value, int site) {
        store(site, object(value));
    }

    private static void store(int number, String value) {
        Site site = sites.get(number);
        named(top().shown.contains(site.variable) ? "assign" : "declare", site, value, site.from, site.visible);
    }

    private static void named(String kind, Site site, String value, String from, boolean[] visible) {
        Frame frame = top();
        if (!frame.shown.contains(site.variable)) {
            frame.shown.add(site.variable);
            frame.names.put(site.variable, site.name);
        }
        event(kind, site.at, ",\"name\":" + Json.text(site.name) + ",\"type\":" + Json.text(site.type) + ",\"value\":" + value + from(from), visible);
    }

    private static String from(String from) {
        return from == null ? "" : ",\"from\":" + Json.text(from);
    }

    // ---------- Objects ----------

    public static void allocated(int number) {
        Site site = sites.get(number);
        String id = create(site.type);
        unborn.add(id);
        event("allocate", site.at, ",\"object\":{\"fields\":" + site.fields + ",\"id\":" + Json.text(id) + ",\"type\":" + Json.text(site.type) + ",\"shape\":\"object\"}", site.visible);
    }

    /** The constructor of Object has run, so Java allows the object to be used now. */
    public static void born(Object self) {
        name(self, top().self);
    }

    public static void length(int length) {
        if (length > limits.elements) {
            throw stop("elements");
        }
    }

    public static void array(Object array, int number) {
        Site site = sites.get(number);
        String id = create(site.type + "[]");
        name(array, id);
        openArray = id;
        StringBuilder elements = new StringBuilder();
        String zero = zero(array.getClass().getName().substring(1));
        for (int i = 0; i < java.lang.reflect.Array.getLength(array); i++) {
            elements.append(i > 0 ? "," : "").append(zero);
        }
        event("allocate-array", site.at, ",\"object\":{\"id\":" + Json.text(id) + ",\"type\":" + Json.text(site.type + "[]") + ",\"shape\":\"array\",\"elements\":[" + elements + "]}", site.visible);
    }

    private static String create(String type) {
        if (objectCount == limits.objects) {
            throw stop("objects");
        }
        objectCount++;
        Integer before = counters.get(type);
        counters.put(type, before == null ? 1 : before + 1);
        return type + "#" + counters.get(type);
    }

    private static void name(Object object, String id) {
        for (int i = 0; i < objects.length; i++) {
            if (id.equals(labels[i])) {
                return;
            }
            if (labels[i] == null) {
                labels[i] = id;
                objects[i] = new WeakReference<>(object);
                return;
            }
        }
        throw stop("internal: too many objects");
    }

    /** Only == decides which object this is. The program's own equals and hashCode are never asked. */
    private static String label(Object object) {
        for (int i = 0; i < objects.length && labels[i] != null; i++) {
            if (objects[i].get() == object) {
                if (labels[i].equals(openArray)) {
                    openArray = null;
                }
                return labels[i];
            }
        }
        throw stop("internal: an unknown object");
    }

    private static String reference(String id) {
        return "{\"kind\":\"reference\",\"id\":" + Json.text(id) + "}";
    }

    public static void field(Object object, int value, int site) {
        write(object, primitive(value, sites.get(site).descriptor), site);
    }

    public static void field(Object object, float value, int site) {
        write(object, primitive("float", String.valueOf(value)), site);
    }

    public static void field(Object object, Object value, int site) {
        write(object, object(value), site);
    }

    /** A long or a double takes two places on the stack, so its object comes first and alone. */
    public static void owner(Object object) {
        owner = object;
    }

    public static void field(long value, int site) {
        Object object = owner;
        owner = null;
        write(object, primitive("long", String.valueOf(value)), site);
    }

    public static void field(double value, int site) {
        Object object = owner;
        owner = null;
        write(object, primitive("double", String.valueOf(value)), site);
    }

    /**
     * Object and value are ready, so this is the moment when Java throws the exception for null.
     * CheerpJ 4.3 does not: a write to a field of null never ends, and a write into an array of objects that is null is ignored.
     */
    private static void needed(Object object) {
        if (object == null) {
            throw new NullPointerException();
        }
    }

    private static void write(Object object, String value, int number) {
        needed(object);
        Site site = sites.get(number);
        event(site.first ? "field-init" : "field-write", site.at, ",\"field\":" + Json.text(site.name) + ",\"value\":" + value + ",\"id\":" + Json.text(label(object)) + from(site.from), site.visible);
    }

    public static void element(Object array, int index, int value, int site) {
        needed(array);
        Guard.store(array, index, value);
        put(array, index, primitive(value, array instanceof boolean[] ? "Z" : "B"), site);
    }

    public static void element(int[] array, int index, int value, int site) {
        needed(array);
        Guard.store(array, index, value);
        put(array, index, primitive(value, "I"), site);
    }

    public static void element(long[] array, int index, long value, int site) {
        needed(array);
        Guard.store(array, index, value);
        put(array, index, primitive("long", String.valueOf(value)), site);
    }

    public static void element(float[] array, int index, float value, int site) {
        needed(array);
        Guard.store(array, index, value);
        put(array, index, primitive("float", String.valueOf(value)), site);
    }

    public static void element(double[] array, int index, double value, int site) {
        needed(array);
        Guard.store(array, index, value);
        put(array, index, primitive("double", String.valueOf(value)), site);
    }

    public static void element(char[] array, int index, int value, int site) {
        needed(array);
        Guard.store(array, index, value);
        put(array, index, primitive(value, "C"), site);
    }

    public static void element(short[] array, int index, int value, int site) {
        needed(array);
        Guard.store(array, index, value);
        put(array, index, primitive(value, "S"), site);
    }

    public static void element(Object[] array, int index, Object value, int site) {
        needed(array);
        Guard.store(array, index, value);
        put(array, index, object(value), site);
    }

    private static void put(Object array, int index, String value, int number) {
        Site site = sites.get(number);
        String filling = openArray;
        String id = label(array);
        boolean initializer = id.equals(filling);
        if (initializer) {
            openArray = id;
        }
        event("element-write", site.at, ",\"id\":" + Json.text(id) + ",\"index\":" + index + ",\"value\":" + value + (initializer ? "" : from(site.from)), site.visible);
    }

    // ---------- Decisions ----------

    public static void decided(int value, int site) {
        decided(value, 0, site);
    }

    public static void decided(int a, int b, int number) {
        Site site = sites.get(number);
        boolean jumps;
        switch (site.opcode) {
            case 153: case 159: jumps = a == b; break;
            case 154: case 160: jumps = a != b; break;
            case 155: case 161: jumps = a < b; break;
            case 156: case 162: jumps = a >= b; break;
            case 157: case 163: jumps = a > b; break;
            case 158: case 164: jumps = a <= b; break;
            default: throw stop("internal: an unknown decision");
        }
        decide(site, jumps);
    }

    public static void decided(Object a, Object b, int number) {
        Site site = sites.get(number);
        decide(site, (a == b) == (site.opcode == 165));
    }

    public static void decided(Object a, int number) {
        Site site = sites.get(number);
        decide(site, (a == null) == (site.opcode == 198));
    }

    private static void decide(Site site, boolean jumps) {
        boolean result = site.atTheEnd == jumps;
        String facts = ",\"condition\":" + Json.text(site.condition) + ",\"result\":" + result;
        if (site.loop) {
            Map<Site, Integer> rounds = top().rounds;
            Integer before = rounds.get(site);
            int round = before == null ? 1 : before + 1;
            rounds.put(site, result ? round : 0);
            facts += ",\"round\":" + round;
        }
        event(site.loop ? "loop" : "branch", site.at, facts, jumps ? site.visibleAfterJump : site.visible);
    }

    // ---------- Output ----------

    public static void printed(int number) {
        Site site = sites.get(number);
        String text = capture.take();
        if (!text.isEmpty()) {
            event("output", site.at, ",\"text\":" + Json.text(text), site.visible);
        }
    }

    /** Passes every byte on to the console of the app and keeps a copy for the next event. */
    private static class Capture extends OutputStream {
        private final PrintStream console;
        private final ByteArrayOutputStream text = new ByteArrayOutputStream();
        private int total;

        Capture(PrintStream console) {
            this.console = console;
        }

        PrintStream stream() {
            try {
                return new PrintStream(this, true, "UTF-8");
            } catch (IOException e) {
                throw new IllegalStateException(e);
            }
        }

        @Override
        public void write(int b) {
            write(new byte[] {(byte) b}, 0, 1);
        }

        @Override
        public void write(byte[] data, int from, int length) {
            total += length;
            if (total > limits.output) {
                throw stop("output");
            }
            text.write(data, from, length);
            console.write(data, from, length);
        }

        @Override
        public void flush() {
            console.flush();
        }

        String take() {
            String now = new String(text.toByteArray(), StandardCharsets.UTF_8);
            text.reset();
            return now;
        }
    }

    // ---------- Values ----------

    private static String primitive(String type, String text) {
        return "{\"kind\":\"primitive\",\"type\":\"" + type + "\",\"text\":" + Json.text(text) + "}";
    }

    private static String primitive(int value, String descriptor) {
        switch (descriptor.charAt(0)) {
            case 'Z': return primitive("boolean", String.valueOf(value != 0));
            case 'C': return primitive("char", String.valueOf((char) value));
            case 'B': return primitive("byte", String.valueOf((byte) value));
            case 'S': return primitive("short", String.valueOf((short) value));
            default: return primitive("int", String.valueOf(value));
        }
    }

    static String zero(String descriptor) {
        switch (descriptor.charAt(0)) {
            case 'J': return primitive("long", "0");
            case 'F': return primitive("float", "0.0");
            case 'D': return primitive("double", "0.0");
            case 'L': case '[': return "{\"kind\":\"null\"}";
            default: return primitive(0, descriptor);
        }
    }

    private static String object(Object value) {
        if (value == null) {
            return "{\"kind\":\"null\"}";
        }
        if (value instanceof String) {
            String text = (String) value;
            if (text.length() > limits.text) {
                throw stop("text");
            }
            return "{\"kind\":\"string\",\"text\":" + Json.text(text) + "}";
        }
        return reference(label(value));
    }

    // ---------- Events ----------

    private static Frame top() {
        return frames.get(frames.size() - 1);
    }

    /** Variables whose block has ended belong to this event, because it is the last one before the program goes on. */
    private static void event(String kind, String at, String facts, boolean[] visible) {
        if (count == limits.events) {
            throw stop("events");
        }
        StringBuilder gone = new StringBuilder();
        if (visible != null) {
            Frame frame = top();
            for (Integer v : new ArrayList<>(frame.shown)) {
                if (!visible[v]) {
                    frame.shown.remove(v);
                    gone.append(gone.length() > 0 ? "," : "").append(Json.text(frame.names.get(v)));
                }
            }
        }
        int size = events.length() + kind.length() + at.length() + facts.length() + gone.length() + 40;
        if (size > limits.payload) {
            throw stop("payload");
        }
        count++;
        events.append(count > 1 ? "," : "").append("{\"kind\":\"").append(kind).append("\",\"at\":").append(at).append(facts)
            .append(gone.length() > 0 ? ",\"gone\":[" + gone + "]" : "").append('}');
    }
}
