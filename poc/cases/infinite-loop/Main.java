public class Main {
    public static void main(String[] args) {
        System.out.println("before");
        int i = 0;
        while (i >= 0) {
            i = (i + 1) % 1000;
        }
    }
}
