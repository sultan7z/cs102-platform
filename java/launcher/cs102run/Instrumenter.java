package cs102run;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

import jdk.internal.org.objectweb.asm.ClassReader;
import jdk.internal.org.objectweb.asm.ClassWriter;
import jdk.internal.org.objectweb.asm.Opcodes;
import jdk.internal.org.objectweb.asm.Type;
import jdk.internal.org.objectweb.asm.tree.AbstractInsnNode;
import jdk.internal.org.objectweb.asm.tree.ClassNode;
import jdk.internal.org.objectweb.asm.tree.FieldInsnNode;
import jdk.internal.org.objectweb.asm.tree.FieldNode;
import jdk.internal.org.objectweb.asm.tree.FrameNode;
import jdk.internal.org.objectweb.asm.tree.InsnList;
import jdk.internal.org.objectweb.asm.tree.InsnNode;
import jdk.internal.org.objectweb.asm.tree.IntInsnNode;
import jdk.internal.org.objectweb.asm.tree.JumpInsnNode;
import jdk.internal.org.objectweb.asm.tree.LdcInsnNode;
import jdk.internal.org.objectweb.asm.tree.LineNumberNode;
import jdk.internal.org.objectweb.asm.tree.LookupSwitchInsnNode;
import jdk.internal.org.objectweb.asm.tree.MethodInsnNode;
import jdk.internal.org.objectweb.asm.tree.MethodNode;
import jdk.internal.org.objectweb.asm.tree.MultiANewArrayInsnNode;
import jdk.internal.org.objectweb.asm.tree.TableSwitchInsnNode;
import jdk.internal.org.objectweb.asm.tree.TryCatchBlockNode;
import jdk.internal.org.objectweb.asm.tree.TypeInsnNode;
import jdk.internal.org.objectweb.asm.tree.VarInsnNode;

/** Adds calls to {@link Guard} to compiled student classes. */
public class Instrumenter implements Opcodes {
    private static final String[] ARRAYS = {"[I", "[J", "[F", "[D", "[Ljava/lang/Object;", "Ljava/lang/Object;", "[C", "[S"};
    private static final String[] VALUES = {"I", "J", "F", "D", "Ljava/lang/Object;", "I", "I", "I"};

    private static final Map<String, String> REPLACED = new HashMap<>();

    static {
        REPLACED.put("java/io/FileWriter", "cs102run/Workspace$Writer");
        REPLACED.put("java/io/FileOutputStream", "cs102run/Workspace$Stream");
    }

    private final MethodNode method;
    private final InsnList code;
    private final int levelSlot;

    private Instrumenter(MethodNode method) {
        this.method = method;
        this.code = method.instructions;
        this.levelSlot = method.maxLocals;
    }

    public static byte[] instrument(byte[] bytes) {
        ClassNode type = new ClassNode();
        new ClassReader(bytes).accept(type, ClassReader.EXPAND_FRAMES);
        for (MethodNode method : type.methods) {
            if (method.instructions.size() > 0) {
                new Instrumenter(method).rewrite(type);
            }
        }
        ClassWriter out = new ClassWriter(ClassWriter.COMPUTE_MAXS);
        type.accept(out);
        return out.toByteArray();
    }

    private void rewrite(ClassNode type) {
        Set<AbstractInsnNode> handlers = new HashSet<>();
        for (TryCatchBlockNode block : method.tryCatchBlocks) {
            handlers.add(block.handler);
        }
        Set<AbstractInsnNode> joins = new HashSet<>(handlers);
        for (AbstractInsnNode node : code.toArray()) {
            if (node instanceof JumpInsnNode) {
                joins.add(((JumpInsnNode) node).label);
            } else if (node instanceof TableSwitchInsnNode) {
                joins.addAll(((TableSwitchInsnNode) node).labels);
                joins.add(((TableSwitchInsnNode) node).dflt);
            } else if (node instanceof LookupSwitchInsnNode) {
                joins.addAll(((LookupSwitchInsnNode) node).labels);
                joins.add(((LookupSwitchInsnNode) node).dflt);
            }
        }
        int line = 0;
        Set<AbstractInsnNode> passed = new HashSet<>();
        AbstractInsnNode[] compiled = code.toArray();
        for (int i = 0; i < compiled.length; i++) {
            AbstractInsnNode node = compiled[i];
            if (node.getType() == AbstractInsnNode.LABEL) {
                passed.add(node);
                if (handlers.contains(node)) {
                    before(nextInstruction(compiled, i), new InsnNode(DUP), new VarInsnNode(ILOAD, levelSlot), call("caught", "(Ljava/lang/Throwable;I)V"));
                }
                AbstractInsnNode target = nextInstruction(compiled, i);
                if (line > 0 && target != null && joins.contains(node)) {
                    before(target, new IntInsnNode(SIPUSH, line), call("at", "(I)V"));
                }
            } else if (node instanceof FrameNode) {
                addLevel((FrameNode) node);
            } else if (node instanceof LineNumberNode) {
                line = ((LineNumberNode) node).line;
                AbstractInsnNode target = nextInstruction(compiled, i);
                if (target != null) {
                    before(target, new IntInsnNode(SIPUSH, line), call("at", "(I)V"));
                }
            } else if (node instanceof JumpInsnNode) {
                if (passed.contains(((JumpInsnNode) node).label)) {
                    before(node, call("tick", "()V"));
                }
            } else if (node.getOpcode() >= 0) {
                replace(node, type.superName);
                check(node, type);
            }
        }
        InsnList start = new InsnList();
        if ((method.access & (ACC_PRIVATE | ACC_STATIC)) == ACC_PRIVATE && !method.name.equals("<init>")) {
            // Before enter, so the exception belongs to the line of the call.
            start.add(new VarInsnNode(ALOAD, 0));
            start.add(call("receiver", "(Ljava/lang/Object;)V"));
        }
        start.add(new LdcInsnNode(type.name.replace('/', '.')));
        start.add(new LdcInsnNode(method.name));
        start.add(new LdcInsnNode(type.sourceFile));
        start.add(call("enter", "(Ljava/lang/String;Ljava/lang/String;Ljava/lang/String;)I"));
        start.add(new VarInsnNode(ISTORE, levelSlot));
        code.insert(start);
    }

    /** Leaves subclasses of a replaced class alone, because their constructors must call the real one. */
    private void replace(AbstractInsnNode node, String superName) {
        if (node.getOpcode() == NEW) {
            TypeInsnNode created = (TypeInsnNode) node;
            if (!created.desc.equals(superName) && REPLACED.containsKey(created.desc)) {
                created.desc = REPLACED.get(created.desc);
            }
        } else if (node.getOpcode() == INVOKESPECIAL) {
            MethodInsnNode target = (MethodInsnNode) node;
            if (target.name.equals("<init>") && !target.owner.equals(superName) && REPLACED.containsKey(target.owner)) {
                target.owner = REPLACED.get(target.owner);
            }
        }
    }

    private void check(AbstractInsnNode node, ClassNode type) {
        int op = node.getOpcode();
        if (op >= IRETURN && op <= RETURN) {
            before(node, new VarInsnNode(ILOAD, levelSlot), call("leave", "(I)V"));
        } else if (op == ATHROW) {
            before(node, new InsnNode(DUP), call("thrown", "(Ljava/lang/Throwable;)V"));
        } else if (op == IDIV || op == IREM) {
            before(node, call("divisor", "(I)I"));
        } else if (op == LDIV || op == LREM) {
            before(node, call("divisor", "(J)J"));
        } else if (op >= IALOAD && op <= SALOAD) {
            before(node, new InsnNode(DUP2), call("index", "(" + ARRAYS[op - IALOAD] + "I)V"));
        } else if (op >= IASTORE && op <= SASTORE) {
            int kind = op - IASTORE;
            code.set(node, call("store", "(" + ARRAYS[kind] + "I" + VALUES[kind] + ")V"));
        } else if (op == PUTFIELD && !isSynthetic((FieldInsnNode) node, type)) {
            checkReceiver((FieldInsnNode) node);
        } else if (op == NEWARRAY || op == ANEWARRAY) {
            before(node, call("size", "(I)I"));
        } else if (op == MULTIANEWARRAY && ((MultiANewArrayInsnNode) node).dims == 2) {
            before(node, new InsnNode(DUP2), call("sizes", "(II)V"));
        } else if (op == CHECKCAST) {
            before(node, new InsnNode(DUP), new LdcInsnNode(Type.getObjectType(((TypeInsnNode) node).desc)), call("cast", "(Ljava/lang/Object;Ljava/lang/Class;)V"));
        } else if (op == INVOKESTATIC) {
            MethodInsnNode target = (MethodInsnNode) node;
            if (target.owner.equals("java/lang/System") && target.name.equals("exit")) {
                target.owner = "cs102run/Guard";
            }
        }
    }

    /**
     * Before super(...), javac writes only this$0 and val$x, and always to this. The verifier allows no call with that object yet.
     * Source code can't name these fields, so they never need a check.
     */
    private static boolean isSynthetic(FieldInsnNode write, ClassNode type) {
        if (write.owner.equals(type.name)) {
            for (FieldNode field : type.fields) {
                if (field.name.equals(write.name)) {
                    return (field.access & ACC_SYNTHETIC) != 0;
                }
            }
        }
        return false;
    }

    /** Runs when the object and the new value are on the stack, so both were evaluated once and in the order of Java. */
    private void checkReceiver(FieldInsnNode write) {
        MethodInsnNode receiver = call("receiver", "(Ljava/lang/Object;)V");
        if (Type.getType(write.desc).getSize() == 2) {
            before(write, new InsnNode(DUP2_X1), new InsnNode(POP2), new InsnNode(DUP), receiver, new InsnNode(DUP_X2), new InsnNode(POP));
        } else {
            before(write, new InsnNode(DUP2), new InsnNode(POP), receiver);
        }
    }

    private void addLevel(FrameNode frame) {
        List<Object> locals = new ArrayList<>(frame.local);
        int size = 0;
        for (Object local : locals) {
            size += local == LONG || local == DOUBLE ? 2 : 1;
        }
        for (; size < levelSlot; size++) {
            locals.add(TOP);
        }
        locals.add(INTEGER);
        frame.local = locals;
    }

    /** Looks only at what javac wrote. Several calls added to one place then stay in the order in which they were added. */
    private static AbstractInsnNode nextInstruction(AbstractInsnNode[] compiled, int from) {
        for (int i = from + 1; i < compiled.length; i++) {
            if (compiled[i].getOpcode() >= 0) {
                return compiled[i];
            }
        }
        return null;
    }

    private void before(AbstractInsnNode node, AbstractInsnNode... added) {
        for (AbstractInsnNode insn : added) {
            code.insertBefore(node, insn);
        }
    }

    private static MethodInsnNode call(String name, String descriptor) {
        return new MethodInsnNode(INVOKESTATIC, "cs102run/Guard", name, descriptor, false);
    }
}
