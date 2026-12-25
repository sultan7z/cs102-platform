public class Main {
    static int depth = 0;

    static void dive() {
        depth++;
        dive();
    }

    public static void main(String[] args) {
        try {
            dive();
        } catch (StackOverflowError e) {
            System.out.println("too deep " + (depth > 1000));
        }
        int total = 0;
        for (int i = 0; i < 3000000; i++) {
            total += i % 7;
        }
        System.out.println(total);
    }
}
