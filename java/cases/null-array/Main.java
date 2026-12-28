import java.util.Arrays;

class Team {
    String[] members;
    int count;

    void add(String name) {
        members[count++] = name;
    }
}

public class Main {
    static String[] none;
    static int[][] noRows;

    static int say(int value) {
        System.out.println("index " + value);
        return value;
    }

    static String text(String value) {
        System.out.println("value " + value);
        return value;
    }

    static void attempt(String label, Runnable action) {
        try {
            action.run();
            System.out.println(label + " ok");
        } catch (RuntimeException e) {
            System.out.println(label + " -> " + e + " " + e.getStackTrace()[0]);
        } finally {
            System.out.println(label + " finally");
        }
    }

    public static void main(String[] args) {
        String[] names = {"a", "b"};
        Object[] words = names;
        Object[] nothing = {};
        int[][][] cube = new int[2][][];
        attempt("array", () -> { names[say(0)] = text("x"); names[1] = null; });
        System.out.println(Arrays.toString(names));
        attempt("null", () -> none[say(0)] = text("x"));
        attempt("null gets null", () -> none[0] = null);
        attempt("null, bad index", () -> none[say(-1)] = text("x"));
        attempt("bad index", () -> names[say(2)] = text("x"));
        attempt("empty", () -> nothing[0] = "x");
        attempt("wrong kind", () -> words[0] = 1);
        attempt("wrong kind, bad index", () -> words[5] = 1);
        attempt("row", () -> noRows[0] = new int[2]);
        attempt("row that is null", () -> cube[0][1] = new int[1]);
        attempt("numbers", () -> ((int[]) null)[0] = say(3));
        attempt("plus", () -> none[say(0)] += text("x"));
        attempt("no new", () -> new Team().add("Sara"));
        Object[] objects = null;
        for (int i = 0; i < 2; i++) {
            System.out.println(i);
        }
        objects[0] = null;
        System.out.println("after");
    }
}
