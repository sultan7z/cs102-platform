import java.util.*;

class LowBalanceException extends Exception {
    LowBalanceException(String message) {
        super(message);
    }
}

public class Main {
    static void check(int balance) throws LowBalanceException {
        if (balance < 0) {
            throw new LowBalanceException("balance " + balance);
        }
    }

    static int order() {
        try {
            return 1;
        } finally {
            System.out.println("finally");
        }
    }

    static void attempt(String label, Runnable action) {
        try {
            action.run();
            System.out.println(label + " ok");
        } catch (RuntimeException e) {
            System.out.println(label + " -> " + e);
        }
    }

    public static void main(String[] args) {
        try {
            check(-5);
        } catch (LowBalanceException e) {
            System.out.println(e.getMessage() + " / " + e);
        }
        System.out.println(order());
        attempt("div", () -> System.out.println(1 / (args.length)));
        attempt("array", () -> { int[] a = {1, 2, 3}; System.out.println(a[args.length + 5]); });
        attempt("list", () -> new ArrayList<>(Arrays.asList(1, 2)).get(2));
        attempt("string", () -> "abc".charAt(9));
        attempt("substring", () -> "abc".substring(2, 9));
        attempt("parse", () -> Integer.parseInt("12x"));
        attempt("cast", () -> { Object o = "s"; Integer i = (Integer) o; System.out.println(i); });
        attempt("null", () -> { String s = null; s.length(); });
        attempt("negative", () -> { int[] a = new int[args.length - 1]; });
        attempt("iterator", () -> new ArrayList<String>().iterator().next());
        attempt("unmodifiable", () -> Arrays.asList(1).add(2));
        attempt("store", () -> { Object[] a = new String[1]; a[0] = 1; });
        attempt("queue", () -> new LinkedList<String>().getFirst());
        attempt("scanner", () -> new Scanner("abc").nextInt());
    }
}
