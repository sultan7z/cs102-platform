import java.util.HashSet;
import java.util.Set;

import jdk.internal.org.objectweb.asm.ClassReader;
import jdk.internal.org.objectweb.asm.ClassWriter;
import jdk.internal.org.objectweb.asm.Opcodes;
import jdk.internal.org.objectweb.asm.tree.AbstractInsnNode;
import jdk.internal.org.objectweb.asm.tree.ClassNode;
import jdk.internal.org.objectweb.asm.tree.IntInsnNode;
import jdk.internal.org.objectweb.asm.tree.JumpInsnNode;
import jdk.internal.org.objectweb.asm.tree.LdcInsnNode;
import jdk.internal.org.objectweb.asm.tree.LineNumberNode;
import jdk.internal.org.objectweb.asm.tree.MethodInsnNode;
import jdk.internal.org.objectweb.asm.tree.MethodNode;

public class Guard {
    private static final int CHECK_MASK = 255;
    private static final long BREATHE_EVERY_MS = 100;
    private static long deadline;
    private static long nextBreath;
    private static int ticks;
    static int line;
    static String file;

    public static class TimeLimit extends Error {
        TimeLimit() {
            super(null, null, false, false);
        }
    }

    static void start(long millis) {
        deadline = System.currentTimeMillis() + millis;
        ticks = 0;
        line = 0;
        file = null;
    }

    public static void at(String source, int number) {
        file = source;
        line = number;
        tick();
    }

    public static void tick() {
        if ((++ticks & CHECK_MASK) == 0) {
            check();
        }
    }

    private static void check() {
        long now = System.currentTimeMillis();
        if (now > deadline) {
            ticks = -1;
            throw new TimeLimit();
        }
        if (now > nextBreath) {
            try {
                Thread.sleep(1);
            } catch (InterruptedException e) {
                Thread.currentThread().interrupt();
            }
            nextBreath = System.currentTimeMillis() + BREATHE_EVERY_MS;
        }
    }

    static byte[] instrument(byte[] bytes) {
        ClassNode type = new ClassNode();
        new ClassReader(bytes).accept(type, 0);
        for (MethodNode method : type.methods) {
            guard(method, type.sourceFile);
        }
        ClassWriter out = new ClassWriter(ClassWriter.COMPUTE_MAXS);
        type.accept(out);
        return out.toByteArray();
    }

    private static void guard(MethodNode method, String source) {
        Set<AbstractInsnNode> passed = new HashSet<>();
        for (AbstractInsnNode node : method.instructions.toArray()) {
            if (node.getType() == AbstractInsnNode.LABEL) {
                passed.add(node);
            } else if (node instanceof JumpInsnNode && passed.contains(((JumpInsnNode) node).label)) {
                method.instructions.insertBefore(node, call("tick", "()V"));
            } else if (node instanceof LineNumberNode) {
                AbstractInsnNode target = node.getNext();
                while (target != null && target.getOpcode() < 0) {
                    target = target.getNext();
                }
                if (target != null) {
                    method.instructions.insertBefore(target, new LdcInsnNode(source));
                    method.instructions.insertBefore(target, new IntInsnNode(Opcodes.SIPUSH, ((LineNumberNode) node).line));
                    method.instructions.insertBefore(target, call("at", "(Ljava/lang/String;I)V"));
                }
            }
        }
    }

    private static MethodInsnNode call(String name, String descriptor) {
        return new MethodInsnNode(Opcodes.INVOKESTATIC, "Guard", name, descriptor, false);
    }
}
