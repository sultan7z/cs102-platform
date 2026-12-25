public class Main {
    public static void main(String[] args) {
        System.out.printf("%.2f|%8.3f|%-8s|%5d|%05d|%x|%c|%b|%,d%n", 3.14159, 2.5, "ab", 42, 42, 255, 'z', true, 1234567);
        System.out.println(String.format("%10s|%e|%%", "right", 12345.678));
        System.out.println(0.1 + 0.2);
        System.out.println(100.0 / 3 + " " + 1e10 + " " + 1.0f / 3 + " " + (double) 1.1f + " " + 100.0);
        System.out.println((int) 3.99 + " " + (char) ('a' + 1) + " " + ('a' + 1) + " " + (byte) 200);
        System.out.println(Integer.MAX_VALUE + 1);
        System.out.println(-7 / 2 + " " + -7 % 3 + " " + 5 / 2.0 + " " + 1.0 / 0);
        System.out.println(Long.MAX_VALUE + " " + Math.round(2.5) + " " + Math.sqrt(2) + " " + Math.pow(2, 10));
        String a = "java";
        String b = "ja" + "va";
        String c = new String("java");
        System.out.println((a == b) + " " + (a == c) + " " + a.equals(c) + " " + a.hashCode());
        Integer x = 127, y = 127, p = 1000, q = 1000;
        System.out.println((x == y) + " " + (p == q) + " " + p.equals(q));
    }
}
