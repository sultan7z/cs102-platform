package cs102run;

import java.util.ArrayList;
import java.util.Collections;
import java.util.IdentityHashMap;
import java.util.List;
import java.util.Set;

/** Called from instrumented student code. Adds what the browser runtime lacks: time limit, call stack and full exception details. */
public class Guard {
    private static final int CHECK_MASK = 255;
    private static final long BREATHE_EVERY_MS = 100;
    private static final int JAVA_TRACE_LIMIT = 1024;

    private static long deadline;
    private static long nextBreath;
    private static int ticks;
    private static Set<String> own;
    private static int maxDepth;
    static int depth;
    private static int deepest;
    private static String[] types = new String[256];
    private static String[] methods = new String[256];
    private static String[] files = new String[256];
    private static int[] lines = new int[256];
    private static Set<Throwable> recorded;

    static class TimeLimit extends Error {
        TimeLimit() {
            super(null, null, false, false);
        }
    }

    static class Exit extends Error {
        final int status;

        Exit(int status) {
            super(null, null, false, false);
            this.status = status;
        }
    }

    public static void start(long millis, int depthLimit, Set<String> classNames) {
        deadline = System.currentTimeMillis() + millis;
        ticks = 0;
        own = classNames;
        maxDepth = depthLimit;
        depth = 0;
        deepest = 0;
        recorded = Collections.newSetFromMap(new IdentityHashMap<Throwable, Boolean>());
    }

    static String file() {
        return files[depth];
    }

    static int line() {
        return lines[depth];
    }

    static int deepest() {
        return deepest;
    }

    public static int enter(String type, String method, String file) {
        if (depth >= maxDepth) {
            throw new StackOverflowError();
        }
        if (++depth == types.length) {
            grow();
        }
        if (depth > deepest) {
            deepest = depth;
        }
        types[depth] = type;
        methods[depth] = method;
        files[depth] = file;
        lines[depth] = 0;
        return depth;
    }

    private static void grow() {
        int size = types.length * 2;
        types = java.util.Arrays.copyOf(types, size);
        methods = java.util.Arrays.copyOf(methods, size);
        files = java.util.Arrays.copyOf(files, size);
        lines = java.util.Arrays.copyOf(lines, size);
    }

    public static void leave(int level) {
        depth = level - 1;
    }

    public static void at(int line) {
        lines[depth] = line;
        tick();
    }

    public static void tick() {
        if ((++ticks & CHECK_MASK) == 0) {
            check();
        }
    }

    private static void check() {
        long now = System.currentTimeMillis();
        if (now > deadline) {
            ticks = -1;
            throw new TimeLimit();
        }
        if (now > nextBreath) {
            try {
                Thread.sleep(1);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            }
            nextBreath = System.currentTimeMillis() + BREATHE_EVERY_MS;
        }
    }

    /** CheerpJ never answers when null is thrown. */
    public static void thrown(Throwable error) {
        receiver(error);
        record(error);
    }

    public static void caught(Throwable error, int level) {
        if (error instanceof TimeLimit) {
            throw (TimeLimit) error;
        }
        if (error instanceof Exit) {
            throw (Exit) error;
        }
        record(error);
        depth = level;
    }

    public static void record(Throwable error) {
        if (!recorded.add(error)) {
            return;
        }
        List<StackTraceElement> trace = new ArrayList<>();
        for (StackTraceElement frame : error.getStackTrace()) {
            String type = frame.getClassName();
            if (type.equals("cs102run.Guard")) {
                continue;
            }
            if (own.contains(type) || type.startsWith("cs102run.") || type.startsWith("sun.reflect.")) {
                break;
            }
            trace.add(frame);
        }
        for (int i = depth; i > 0 && trace.size() < JAVA_TRACE_LIMIT; i--) {
            trace.add(new StackTraceElement(types[i], methods[i], files[i], lines[i]));
        }
        error.setStackTrace(trace.toArray(new StackTraceElement[0]));
    }

    public static void exit(int status) {
        throw new Exit(status);
    }

    public static int divisor(int value) {
        if (value == 0) {
            throw new ArithmeticException("/ by zero");
        }
        return value;
    }

    public static long divisor(long value) {
        if (value == 0) {
            throw new ArithmeticException("/ by zero");
        }
        return value;
    }

    public static int size(int size) {
        if (size < 0) {
            throw new NegativeArraySizeException();
        }
        return size;
    }

    public static void sizes(int rows, int columns) {
        size(rows);
        size(columns);
    }

    public static void cast(Object value, Class<?> type) {
        if (value != null && !type.isInstance(value)) {
            throw new ClassCastException(value.getClass().getName() + " cannot be cast to " + type.getName());
        }
    }

    /** CheerpJ often gives no answer when a field of null is written, and runs a private method of null. */
    public static void receiver(Object object) {
        if (object == null) {
            throw new NullPointerException();
        }
    }

    private static void bounds(int index, int length) {
        if (index < 0 || index >= length) {
            throw new ArrayIndexOutOfBoundsException(String.valueOf(index));
        }
    }

    public static void index(Object array, int index) {
        if (array instanceof boolean[]) {
            bounds(index, ((boolean[]) array).length);
        } else if (array != null) {
            bounds(index, ((byte[]) array).length);
        }
    }

    public static void index(int[] array, int index) {
        if (array != null) {
            bounds(index, array.length);
        }
    }

    public static void index(long[] array, int index) {
        if (array != null) {
            bounds(index, array.length);
        }
    }

    public static void index(float[] array, int index) {
        if (array != null) {
            bounds(index, array.length);
        }
    }

    public static void index(double[] array, int index) {
        if (array != null) {
            bounds(index, array.length);
        }
    }

    public static void index(char[] array, int index) {
        if (array != null) {
            bounds(index, array.length);
        }
    }

    public static void index(short[] array, int index) {
        if (array != null) {
            bounds(index, array.length);
        }
    }

    public static void index(Object[] array, int index) {
        if (array != null) {
            bounds(index, array.length);
        }
    }

    public static void store(Object array, int index, int value) {
        index(array, index);
        if (array instanceof boolean[]) {
            ((boolean[]) array)[index] = value != 0;
        } else {
            ((byte[]) array)[index] = (byte) value;
        }
    }

    public static void store(int[] array, int index, int value) {
        index(array, index);
        array[index] = value;
    }

    public static void store(long[] array, int index, long value) {
        index(array, index);
        array[index] = value;
    }

    public static void store(float[] array, int index, float value) {
        index(array, index);
        array[index] = value;
    }

    public static void store(double[] array, int index, double value) {
        index(array, index);
        array[index] = value;
    }

    public static void store(char[] array, int index, int value) {
        index(array, index);
        array[index] = (char) value;
    }

    public static void store(short[] array, int index, int value) {
        index(array, index);
        array[index] = (short) value;
    }

    /** CheerpJ writes objects into null without an exception, so the check for null comes first, as in Java. */
    public static void store(Object[] array, int index, Object value) {
        if (array == null) {
            throw new NullPointerException();
        }
        index(array, index);
        if (value != null && array.getClass() != Object[].class && !array.getClass().getComponentType().isInstance(value)) {
            throw new ArrayStoreException(value.getClass().getName());
        }
        array[index] = value;
    }
}
