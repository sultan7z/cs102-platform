import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner input = new Scanner(System.in);
        System.out.print("How many? ");
        int n = input.nextInt();
        int sum = 0;
        for (int i = 0; i < n; i++) {
            sum += input.nextInt();
        }
        input.nextLine();
        String name = input.nextLine();
        System.out.println(name + " total " + sum);
    }
}
