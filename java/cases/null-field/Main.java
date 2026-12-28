class Item {
    boolean on;
    byte b;
    short s;
    char c;
    int i;
    long j;
    float f;
    double d;
    String name;
    int[] data;
    Item next;
    static int made;
}

class BigItem extends Item {
}

public class Main {
    static Item none;
    static BigItem noBig;

    static int say(int value) {
        System.out.println("value " + value);
        return value;
    }

    static void attempt(String label, Runnable action) {
        try {
            action.run();
            System.out.println(label + " ok");
        } catch (NullPointerException e) {
            System.out.println(label + " -> " + e + " " + e.getStackTrace()[0]);
        } finally {
            System.out.println(label + " finally");
        }
    }

    public static void main(String[] args) {
        Item item = new Item();
        attempt("object", () -> { item.j = say(4); item.name = "a"; item.d = item.j / 8.0; });
        System.out.println(item.j + item.name + item.d);
        attempt("boolean", () -> none.on = true);
        attempt("byte", () -> none.b = 1);
        attempt("short", () -> none.s = 1);
        attempt("char", () -> none.c = 'x');
        attempt("int", () -> none.i = say(1));
        attempt("long", () -> none.j = say(2));
        attempt("float", () -> none.f = say(3));
        attempt("double", () -> none.d = say(4));
        attempt("String", () -> none.name = "Sara");
        attempt("array", () -> none.data = new int[] {1});
        attempt("next", () -> item.next.next = item);
        attempt("inherited", () -> noBig.d = 1);
        attempt("plus", () -> none.i += say(5));
        attempt("increment", () -> none.j++);
        attempt("static", () -> none.made = say(6));
        System.out.println(Item.made);
        if (item.next != null) {
            System.out.println("never");
        }
        none.name = "end";
        System.out.println("after");
    }
}
