class Base {
    static { System.out.println("Base static"); }
    { System.out.println("Base instance"); }
    static String who() { return "Base"; }
    String name = "base-field";
    Base() { System.out.println("Base()"); show(); }
    void show() { System.out.println("Base.show"); }
}

class Derived extends Base {
    static int created;
    static { System.out.println("Derived static"); }
    int value = 7;
    String name = "derived-field";
    { System.out.println("Derived instance"); }
    static String who() { return "Derived"; }
    Derived() { this(1); System.out.println("Derived()"); }
    Derived(int n) { created += n; System.out.println("Derived(int) " + value); }
    @Override void show() { System.out.println("Derived.show " + value); }
}

public class Main {
    static { System.out.println("Main static"); }

    public static void main(String[] args) {
        System.out.println("main");
        Base b = new Derived();
        new Derived(5);
        System.out.println(b.name + " " + ((Derived) b).name + " " + Derived.created);
        System.out.println(Base.who() + " " + Derived.who());
    }
}
