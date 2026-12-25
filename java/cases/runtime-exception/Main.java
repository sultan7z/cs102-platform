public class Main {
    static int pick(int[] data, int index) {
        return data[index];
    }

    public static void main(String[] args) {
        int[] data = {1, 2, 3};
        System.out.println(pick(data, 1));
        System.out.println(pick(data, 3));
    }
}
