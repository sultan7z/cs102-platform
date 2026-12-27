import java.io.ByteArrayOutputStream;
import java.io.DataInputStream;
import java.io.DataOutputStream;
import java.io.EOFException;
import java.io.IOException;
import java.io.InputStream;
import java.io.PrintStream;
import java.lang.reflect.InvocationTargetException;
import java.lang.reflect.Method;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.List;

import jdk.internal.org.objectweb.asm.ClassReader;
import jdk.internal.org.objectweb.asm.ClassWriter;
import jdk.internal.org.objectweb.asm.Opcodes;
import jdk.internal.org.objectweb.asm.tree.ClassNode;
import jdk.internal.org.objectweb.asm.tree.InsnNode;
import jdk.internal.org.objectweb.asm.tree.MethodInsnNode;
import jdk.internal.org.objectweb.asm.tree.MethodNode;
import jdk.internal.org.objectweb.asm.tree.VarInsnNode;

/**
 * Development only. Runs the launcher of the app and the tracer on a real JDK 8, whose verifier is strict.
 * In the browser the page provides the native method emit. Here its body is added while the class is loaded.
 * Reads calls from stdin: a class, a method, its arguments. Writes for each one the answer and what went to the console.
 */
public class OnJdk {
    private static final ByteArrayOutputStream[] CONSOLE = {null, new ByteArrayOutputStream(), new ByteArrayOutputStream()};

    public static void emitted(int stream, String text) throws IOException {
        CONSOLE[stream].write(text.getBytes(StandardCharsets.UTF_8));
    }

    /** Is set as the loader of the application, because the launcher makes that the parent of the student classes. */
    public static class Loader extends ClassLoader {
        public Loader(ClassLoader parent) {
            super(parent);
        }

        @Override
        protected Class<?> loadClass(String name, boolean resolve) throws ClassNotFoundException {
            if (!name.startsWith("cs102run.")) {
                return super.loadClass(name, resolve);
            }
            Class<?> known = findLoadedClass(name);
            if (known != null) {
                return known;
            }
            try (InputStream in = getResourceAsStream(name.replace('.', '/') + ".class")) {
                ClassNode node = new ClassNode();
                new ClassReader(in).accept(node, 0);
                for (MethodNode m : node.methods) {
                    if (m.name.equals("emit")) {
                        m.access &= ~Opcodes.ACC_NATIVE;
                        m.instructions.add(new VarInsnNode(Opcodes.ILOAD, 0));
                        m.instructions.add(new VarInsnNode(Opcodes.ALOAD, 1));
                        m.instructions.add(new MethodInsnNode(Opcodes.INVOKESTATIC, "OnJdk", "emitted", "(ILjava/lang/String;)V", false));
                        m.instructions.add(new InsnNode(Opcodes.RETURN));
                    }
                }
                ClassWriter out = new ClassWriter(ClassWriter.COMPUTE_MAXS);
                node.accept(out);
                return defineClass(name, out.toByteArray(), 0, out.toByteArray().length);
            } catch (IOException e) {
                throw new ClassNotFoundException(name, e);
            }
        }
    }

    public static void main(String[] args) throws Exception {
        PrintStream real = System.out;
        ClassLoader loader = ClassLoader.getSystemClassLoader();
        DataInputStream in = new DataInputStream(System.in);
        DataOutputStream out = new DataOutputStream(real);
        while (true) {
            String owner;
            try {
                owner = read(in);
            } catch (EOFException e) {
                break;
            }
            String name = read(in);
            List<Object> values = new ArrayList<>();
            for (int i = in.readInt(); i > 0; i--) {
                boolean number = in.readBoolean();
                values.add(number ? (Object) in.readInt() : read(in));
            }
            String answer = "";
            for (Method m : Class.forName("cs102run." + owner, true, loader).getMethods()) {
                if (m.getName().equals(name) && m.getParameterTypes().length == values.size()) {
                    try {
                        answer = String.valueOf(m.invoke(null, values.toArray()));
                    } catch (InvocationTargetException e) {
                        answer = "THROWN " + e.getCause();
                    }
                }
            }
            write(out, answer);
            for (int i = 1; i <= 2; i++) {
                write(out, new String(CONSOLE[i].toByteArray(), StandardCharsets.UTF_8));
                CONSOLE[i].reset();
            }
            out.flush();
        }
        System.exit(0);
    }

    private static String read(DataInputStream in) throws IOException {
        byte[] bytes = new byte[in.readInt()];
        in.readFully(bytes);
        return new String(bytes, StandardCharsets.UTF_8);
    }

    private static void write(DataOutputStream out, String text) throws IOException {
        byte[] bytes = text.getBytes(StandardCharsets.UTF_8);
        out.writeInt(bytes.length);
        out.write(bytes);
    }
}
