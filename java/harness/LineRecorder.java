import java.io.ByteArrayOutputStream;

import jdk.internal.org.objectweb.asm.ClassReader;
import jdk.internal.org.objectweb.asm.ClassWriter;
import jdk.internal.org.objectweb.asm.Opcodes;
import jdk.internal.org.objectweb.asm.tree.AbstractInsnNode;
import jdk.internal.org.objectweb.asm.tree.ClassNode;
import jdk.internal.org.objectweb.asm.tree.IntInsnNode;
import jdk.internal.org.objectweb.asm.tree.LdcInsnNode;
import jdk.internal.org.objectweb.asm.tree.LineNumberNode;
import jdk.internal.org.objectweb.asm.tree.MethodInsnNode;
import jdk.internal.org.objectweb.asm.tree.MethodNode;

/** Records every executed line with the amount of output printed before it. */
public class LineRecorder {
    private static final int MAX_EVENTS = 4000;
    private static ByteArrayOutputStream output;
    private static StringBuilder events;
    private static int count;

    static void start(ByteArrayOutputStream stdout) {
        output = stdout;
        events = new StringBuilder();
        count = 0;
    }

    static String stop() {
        output = null;
        return events.toString();
    }

    public static void at(String file, int line) {
        if (output != null && count++ < MAX_EVENTS) {
            events.append(file).append(':').append(line).append(':').append(output.size()).append(';');
        }
    }

    static byte[] instrument(byte[] bytes) {
        ClassNode type = new ClassNode();
        new ClassReader(bytes).accept(type, 0);
        for (MethodNode method : type.methods) {
            for (AbstractInsnNode node : method.instructions.toArray()) {
                if (node instanceof LineNumberNode) {
                    AbstractInsnNode target = node.getNext();
                    while (target != null && target.getOpcode() < 0) {
                        target = target.getNext();
                    }
                    if (target != null) {
                        method.instructions.insertBefore(target, new LdcInsnNode(type.sourceFile));
                        method.instructions.insertBefore(target, new IntInsnNode(Opcodes.SIPUSH, ((LineNumberNode) node).line));
                        method.instructions.insertBefore(target, new MethodInsnNode(Opcodes.INVOKESTATIC, "LineRecorder", "at", "(Ljava/lang/String;I)V", false));
                    }
                }
            }
        }
        ClassWriter out = new ClassWriter(ClassWriter.COMPUTE_MAXS);
        type.accept(out);
        return out.toByteArray();
    }
}
