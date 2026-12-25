import java.io.*;
import java.util.Scanner;

public class Main {
    public static void main(String[] args) throws IOException {
        File file = new File("scores.txt");
        System.out.println(file.exists());
        try (PrintWriter out = new PrintWriter(file)) {
            out.println("Sara 90");
            out.printf("%s %d%n", "Omar", 75);
        }
        try (FileWriter more = new FileWriter(file, true)) {
            more.write("Hind 88\n");
        }
        int total = 0;
        try (Scanner in = new Scanner(file)) {
            while (in.hasNext()) {
                String name = in.next();
                int score = in.nextInt();
                total += score;
                System.out.println(name + ":" + score);
            }
        }
        System.out.println(total + " " + file.length() + " " + file.getName());
        try (BufferedReader reader = new BufferedReader(new FileReader("scores.txt"))) {
            String line;
            while ((line = reader.readLine()) != null) {
                System.out.println("> " + line);
            }
        }
        try {
            new Scanner(new File("missing.txt"));
        } catch (FileNotFoundException e) {
            System.out.println("not found: " + e.getClass().getName());
        }
        System.out.println(file.delete() + " " + file.exists());
    }
}
