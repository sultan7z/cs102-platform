import java.io.*;
import java.nio.file.Files;
import java.nio.file.Paths;
import java.util.Arrays;
import java.util.Scanner;

public class Main {
    static void show(String step) {
        StringBuilder text = new StringBuilder();
        try (Scanner in = new Scanner(new File("log.txt"))) {
            while (in.hasNextLine()) {
                text.append(in.nextLine()).append('|');
            }
        } catch (IOException e) {
            text.append(e);
        }
        System.out.println(step + ": " + text);
    }

    static void attempt(String step, Step action) {
        try {
            action.run();
            show(step);
        } catch (Exception e) {
            System.out.println(step + " failed: " + e);
        }
    }

    interface Step {
        void run() throws Exception;
    }

    public static void main(String[] args) throws Exception {
        System.out.println(new File(".").list().length);
        attempt("append to nothing", () -> {
            try (FileWriter w = new FileWriter("log.txt", true)) {
                w.write("one\n");
            }
        });
        attempt("append by name", () -> {
            try (PrintWriter w = new PrintWriter(new FileWriter("log.txt", true))) {
                w.println("two");
            }
        });
        attempt("append by file", () -> {
            try (BufferedWriter w = new BufferedWriter(new FileWriter(new File("log.txt"), true))) {
                w.write("three é ع");
                w.newLine();
            }
        });
        attempt("append with a stream", () -> {
            try (FileOutputStream s = new FileOutputStream("log.txt", true)) {
                s.write("four\n".getBytes("UTF-8"));
            }
        });
        attempt("append is false", () -> {
            try (FileWriter w = new FileWriter("log.txt", false)) {
                w.write("new\n");
            }
        });
        attempt("without closing", () -> {
            FileWriter w = new FileWriter("log.txt", true);
            w.write("lost\n");
        });
        attempt("overwrite with less", () -> {
            try (PrintWriter w = new PrintWriter("log.txt")) {
                w.print("a");
            }
        });
        attempt("missing folder", () -> new FileWriter("none/log.txt", true).close());
        attempt("nio write", () -> Files.write(Paths.get("log.txt"), Arrays.asList("x", "y")));
        attempt("nio read", () -> System.out.println(Files.readAllLines(Paths.get("log.txt"))));
        File folder = new File("data");
        System.out.println(folder.mkdir() + " " + folder.isDirectory() + " " + new File("empty.txt").createNewFile());
        try (PrintWriter w = new PrintWriter(new File(folder, "in.txt"))) {
            w.print("5 6");
        }
        String[] names = new File(".").list();
        Arrays.sort(names);
        System.out.println(Arrays.toString(names) + " " + new File("data/in.txt").length());
        System.out.println(new File("empty.txt").renameTo(new File("moved.txt")) + " " + new File("moved.txt").exists());
    }
}
