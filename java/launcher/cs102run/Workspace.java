package cs102run;

import java.io.File;
import java.io.FileDescriptor;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.FileWriter;
import java.io.IOException;

/** The folder of a running program. Every run starts with an empty one. */
public class Workspace {
    private static final byte[] NOTHING = {};

    public static void clear(File folder) {
        File[] files = folder.listFiles();
        if (files != null) {
            for (File file : files) {
                clear(file);
                file.delete();
            }
        }
    }

    private static byte[] content(File file, boolean wanted) throws IOException {
        if (!wanted || !file.isFile()) {
            return NOTHING;
        }
        byte[] bytes = new byte[(int) file.length()];
        try (FileInputStream in = new FileInputStream(file)) {
            int size = 0;
            for (int n; size < bytes.length && (n = in.read(bytes, size, bytes.length - size)) > 0; ) {
                size += n;
            }
        }
        return bytes;
    }

    /** CheerpJ ignores the position when a file is opened to append. This writes the old content again first. */
    public static class Stream extends FileOutputStream {
        public Stream(String name) throws IOException {
            this(name, false);
        }

        public Stream(File file) throws IOException {
            this(file, false);
        }

        public Stream(FileDescriptor descriptor) {
            super(descriptor);
        }

        public Stream(String name, boolean append) throws IOException {
            this(new File(name), append);
        }

        public Stream(File file, boolean append) throws IOException {
            this(file, content(file, append));
        }

        private Stream(File file, byte[] old) throws IOException {
            super(file);
            write(old);
        }
    }

    public static class Writer extends FileWriter {
        public Writer(String name) throws IOException {
            this(name, false);
        }

        public Writer(File file) throws IOException {
            this(file, false);
        }

        public Writer(FileDescriptor descriptor) {
            super(descriptor);
        }

        public Writer(String name, boolean append) throws IOException {
            this(new File(name), append);
        }

        public Writer(File file, boolean append) throws IOException {
            this(file, content(file, append));
        }

        private Writer(File file, byte[] old) throws IOException {
            super(file);
            write(new String(old));
            flush();
        }
    }
}
