import java.io.ByteArrayOutputStream;
import java.io.DataInputStream;
import java.io.DataOutputStream;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;

/**
 * Replaces the name WeakHashMap by HashMap in the given classes of javac, and nothing else.
 * CheerpJ never gives back the entries of a WeakHashMap, and one entry holds everything from its compile. These maps live as long as one compile, so a normal map does the same.
 */
public class PlainMaps {
    private static final int TEXT = 1;
    private static final int LONG = 5;
    private static final int DOUBLE = 6;
    /** Bytes after the tag, for each kind of constant. */
    private static final int[] SIZE = {0, 0, 0, 4, 4, 8, 8, 2, 2, 4, 4, 4, 4, 0, 0, 3, 2, 0, 4};

    public static void main(String[] files) throws IOException {
        for (String file : files) {
            Path path = Paths.get(file);
            ByteArrayOutputStream changed = new ByteArrayOutputStream();
            try (DataInputStream in = new DataInputStream(Files.newInputStream(path))) {
                change(in, new DataOutputStream(changed));
            }
            Files.write(path, changed.toByteArray());
        }
    }

    private static void change(DataInputStream in, DataOutputStream out) throws IOException {
        out.writeLong(in.readLong());
        int count = in.readUnsignedShort();
        out.writeShort(count);
        for (int i = 1; i < count; i++) {
            int tag = in.readUnsignedByte();
            out.writeByte(tag);
            if (tag == TEXT) {
                out.writeUTF(in.readUTF().replace("java/util/WeakHashMap", "java/util/HashMap"));
            } else {
                copy(in, out, SIZE[tag]);
            }
            if (tag == LONG || tag == DOUBLE) {
                i++;
            }
        }
        for (int b = in.read(); b >= 0; b = in.read()) {
            out.write(b);
        }
    }

    private static void copy(DataInputStream in, DataOutputStream out, int length) throws IOException {
        byte[] bytes = new byte[length];
        in.readFully(bytes);
        out.write(bytes);
    }
}
