import cs102run.Launcher;

import java.io.ByteArrayOutputStream;
import java.io.DataInputStream;
import java.io.EOFException;
import java.lang.reflect.Field;
import java.math.BigInteger;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Map;
import java.util.TreeMap;

/** Compiles the same jobs as the harness with the launcher, and prints a fingerprint of all classes and messages of each. */
public class Compiled {
    @SuppressWarnings("unchecked")
    public static void main(String[] args) throws Exception {
        DataInputStream in = new DataInputStream(System.in);
        Field classes = Launcher.class.getDeclaredField("classes");
        classes.setAccessible(true);
        while (true) {
            String id;
            try {
                id = read(in);
            } catch (EOFException e) {
                return;
            }
            in.readInt();
            StringBuilder packed = new StringBuilder();
            for (int i = in.readInt(); i > 0; i--) {
                packed.append(packed.length() == 0 ? "" : "\u0002").append(read(in)).append('\u0001').append(read(in));
            }
            for (int i = in.readInt() * 2; i > 0; i--) {
                read(in);
            }
            String messages = Launcher.compile(packed.toString());
            MessageDigest hash = MessageDigest.getInstance("SHA-256");
            hash.update(messages.getBytes(StandardCharsets.UTF_8));
            Map<String, ByteArrayOutputStream> found = new TreeMap<>((Map<String, ByteArrayOutputStream>) classes.get(null));
            for (Map.Entry<String, ByteArrayOutputStream> entry : found.entrySet()) {
                hash.update(entry.getKey().getBytes(StandardCharsets.UTF_8));
                hash.update(entry.getValue().toByteArray());
            }
            System.out.println(id + " " + found.size() + " classes, " + messages.length() + " characters, " + new BigInteger(1, hash.digest()).toString(16));
        }
    }

    private static String read(DataInputStream in) throws Exception {
        byte[] text = new byte[in.readInt()];
        in.readFully(text);
        return new String(text, StandardCharsets.UTF_8);
    }
}
