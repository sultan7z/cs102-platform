package cs102run;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.IdentityHashMap;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;

import jdk.internal.org.objectweb.asm.Attribute;
import jdk.internal.org.objectweb.asm.ClassReader;
import jdk.internal.org.objectweb.asm.ClassWriter;
import jdk.internal.org.objectweb.asm.Label;
import jdk.internal.org.objectweb.asm.Opcodes;
import jdk.internal.org.objectweb.asm.Type;
import jdk.internal.org.objectweb.asm.tree.AbstractInsnNode;
import jdk.internal.org.objectweb.asm.tree.ClassNode;
import jdk.internal.org.objectweb.asm.tree.FieldInsnNode;
import jdk.internal.org.objectweb.asm.tree.FieldNode;
import jdk.internal.org.objectweb.asm.tree.IincInsnNode;
import jdk.internal.org.objectweb.asm.tree.InsnList;
import jdk.internal.org.objectweb.asm.tree.InsnNode;
import jdk.internal.org.objectweb.asm.tree.IntInsnNode;
import jdk.internal.org.objectweb.asm.tree.JumpInsnNode;
import jdk.internal.org.objectweb.asm.tree.LabelNode;
import jdk.internal.org.objectweb.asm.tree.LineNumberNode;
import jdk.internal.org.objectweb.asm.tree.LocalVariableNode;
import jdk.internal.org.objectweb.asm.tree.MethodInsnNode;
import jdk.internal.org.objectweb.asm.tree.MethodNode;
import jdk.internal.org.objectweb.asm.tree.TypeInsnNode;
import jdk.internal.org.objectweb.asm.tree.VarInsnNode;
import jdk.internal.org.objectweb.asm.tree.analysis.Analyzer;
import jdk.internal.org.objectweb.asm.tree.analysis.AnalyzerException;
import jdk.internal.org.objectweb.asm.tree.analysis.BasicInterpreter;
import jdk.internal.org.objectweb.asm.tree.analysis.BasicValue;
import jdk.internal.org.objectweb.asm.tree.analysis.Frame;

/**
 * Adds reports to one compiled method. The instructions of the program stay as the compiler wrote them and in the same order.
 * A report only reads a value that is already on the operand stack or in a variable. No expression runs a second time.
 * The one instruction that is replaced is a store into an array, by the call that the protections of the app use for it too.
 */
class Weaver implements Opcodes {
    private static final int KNOWN = ACC_PUBLIC | ACC_PRIVATE | ACC_PROTECTED | ACC_FINAL | ACC_SUPER;
    /** The classes of Java that the program may use. The compiler can add calls to others, for example to Integer. */
    private static final List<String> LIBRARY = Arrays.asList("java/lang/Object", "java/lang/String", "java/lang/StringBuilder", "java/lang/Math", "java/io/PrintStream");
    private static final String[] PRIMITIVES = {"boolean", "char", "float", "double", "byte", "short", "int", "long"};
    private static final String[] ARRAYS = {"[I", "[J", "[F", "[D", "[Ljava/lang/Object;", "Ljava/lang/Object;", "[C", "[S"};
    private static final String[] VALUES = {"I", "J", "F", "D", "Ljava/lang/Object;", "I", "I", "I"};

    /** The table that javac writes with -Xjcov: which piece of the source each instruction came from. */
    private static class Ranges extends Attribute {
        Label[] labels;
        int[][] entries;

        Ranges() {
            super("CharacterRangeTable");
        }

        @Override
        protected Attribute read(ClassReader in, int at, int length, char[] buffer, int code, Label[] labels) {
            Ranges found = new Ranges();
            found.labels = labels;
            for (int i = 0; i < labels.length; i++) {
                if (labels[i] == null) {
                    labels[i] = new Label();
                }
            }
            found.entries = new int[in.readUnsignedShort(at)][];
            for (int i = 0, p = at + 2; i < found.entries.length; i++, p += 14) {
                int start = in.readInt(p + 4);
                int end = in.readInt(p + 8);
                found.entries[i] = new int[] {in.readUnsignedShort(p), in.readUnsignedShort(p + 2), start >>> 10, start & 0x3ff, end >>> 10, end & 0x3ff};
            }
            return found;
        }
    }

    private final Meaning meaning;
    private final Map<String, ClassNode> program;
    private final List<Site> sites;
    private final ClassNode type;
    private final MethodNode method;
    private final InsnList code;
    private final int[][] ranges;
    private final Map<LabelNode, Integer> positions = new IdentityHashMap<>();
    private final TreeMap<Integer, Integer> lines = new TreeMap<>();
    private int bci;
    private int next;

    /** Weaves the whole program. The keys are the names of the classes. */
    static Map<String, byte[]> weave(Map<String, byte[]> classes, Meaning meaning, List<Site> sites) {
        Map<String, ClassNode> program = new TreeMap<>();
        for (Map.Entry<String, byte[]> c : classes.entrySet()) {
            ClassNode node = new ClassNode();
            new ClassReader(c.getValue()).accept(node, new Attribute[] {new Ranges()}, ClassReader.EXPAND_FRAMES);
            program.put(c.getKey(), node);
        }
        Map<String, byte[]> woven = new TreeMap<>();
        for (Map.Entry<String, ClassNode> c : program.entrySet()) {
            for (MethodNode method : c.getValue().methods) {
                new Weaver(meaning, program, sites, c.getValue(), method).weave();
            }
            ClassWriter out = new ClassWriter(ClassWriter.COMPUTE_MAXS);
            c.getValue().accept(out);
            woven.put(c.getKey(), out.toByteArray());
        }
        for (List<Meaning.Condition> all : meaning.conditions.values()) {
            for (Meaning.Condition c : all) {
                if (c.found != 1) {
                    throw new Unsupported("condition", "This condition contains more than one decision.", c.place.file, c.place.line, c.place.column);
                }
            }
        }
        return woven;
    }

    private Weaver(Meaning meaning, Map<String, ClassNode> program, List<Site> sites, ClassNode type, MethodNode method) {
        this.meaning = meaning;
        this.program = program;
        this.sites = sites;
        this.type = type;
        this.method = method;
        code = method.instructions;
        Ranges found = method.attrs == null ? null : (Ranges) method.attrs.get(0);
        if (found == null) {
            throw new IllegalStateException("No source ranges for " + type.name + "." + method.name);
        }
        method.attrs = null;
        ranges = found.entries;
        for (int i = 0; i < found.labels.length; i++) {
            if (found.labels[i].info instanceof LabelNode) {
                positions.put((LabelNode) found.labels[i].info, i);
            }
        }
    }

    private void weave() {
        Frame<BasicValue>[] stacks = stacks();
        int at = 0;
        for (AbstractInsnNode node : code.toArray()) {
            if (node instanceof LabelNode) {
                at = positions.get(node);
            } else if (node instanceof LineNumberNode) {
                lines.put(at, ((LineNumberNode) node).line);
            }
        }
        List<String> pushed = new ArrayList<>();
        List<String> created = new ArrayList<>();
        AbstractInsnNode[] nodes = code.toArray();
        for (int i = 0; i < nodes.length; i++) {
            AbstractInsnNode node = nodes[i];
            if (node instanceof LabelNode) {
                bci = positions.get(node);
            } else if (node.getOpcode() >= 0) {
                next = nextPosition(node);
                checkWaiting(node, stacks[i]);
                report(node, pushed, created);
                remember(node, pushed);
            }
        }
        head();
    }

    /** The position of the instruction after this one. */
    private int nextPosition(AbstractInsnNode node) {
        for (AbstractInsnNode n = node.getNext(); n != null; n = n.getNext()) {
            if (n instanceof LabelNode && positions.containsKey(n)) {
                return positions.get(n);
            }
        }
        return bci;
    }

    // ---------- Values that wait on the operand stack ----------

    /** A reference that only the operand stack holds: a new object, a new array, or the result of a call. DUP keeps the same instance. */
    private static class Fresh extends BasicValue {
        Fresh(Type type) {
            super(type);
        }
    }

    private Frame<BasicValue>[] stacks() {
        try {
            return new Analyzer<>(new BasicInterpreter() {
                private BasicValue fresh(BasicValue value) {
                    return value != null && value.isReference() && !value.getType().getInternalName().equals("java/lang/String") ? new Fresh(value.getType()) : value;
                }

                @Override
                public BasicValue newValue(Type type) {
                    return type != null && type.getSort() >= Type.ARRAY ? new BasicValue(type) : super.newValue(type);
                }

                @Override
                public BasicValue newOperation(AbstractInsnNode insn) throws AnalyzerException {
                    boolean own = insn.getOpcode() == NEW && program.containsKey(((TypeInsnNode) insn).desc);
                    return own ? fresh(super.newOperation(insn)) : super.newOperation(insn);
                }

                @Override
                public BasicValue unaryOperation(AbstractInsnNode insn, BasicValue value) throws AnalyzerException {
                    BasicValue result = super.unaryOperation(insn, value);
                    return insn.getOpcode() == NEWARRAY || insn.getOpcode() == ANEWARRAY ? fresh(result) : result;
                }

                @Override
                public BasicValue naryOperation(AbstractInsnNode insn, List<? extends BasicValue> values) throws AnalyzerException {
                    boolean own = insn instanceof MethodInsnNode && program.containsKey(((MethodInsnNode) insn).owner);
                    return own ? fresh(super.naryOperation(insn, values)) : super.naryOperation(insn, values);
                }

                @Override
                public BasicValue copyOperation(AbstractInsnNode insn, BasicValue value) {
                    return insn instanceof VarInsnNode && value instanceof Fresh ? new BasicValue(value.getType()) : value;
                }
            }).analyze(type.name, method);
        } catch (AnalyzerException e) {
            throw new IllegalStateException(e);
        }
    }

    /**
     * The player takes a change of a variable as the end of a statement and forgets values that still waited.
     * In `new Item(a--)` the new object waits while `a` changes, so it would look lost. Such a program is refused.
     */
    private void checkWaiting(AbstractInsnNode node, Frame<BasicValue> stack) {
        int op = node.getOpcode();
        int used = op == IINC ? 0 : op >= ISTORE && op <= ASTORE ? 1 : op == PUTFIELD ? 2 : op >= IASTORE && op <= SASTORE ? 3 : -1;
        if (used < 0 || stack == null) {
            return;
        }
        int rest = stack.getStackSize() - used;
        for (int i = 0; i < rest; i++) {
            boolean stored = false;
            for (int k = rest; k < stack.getStackSize(); k++) {
                stored |= stack.getStack(k) == stack.getStack(i);
            }
            if (stack.getStack(i) instanceof Fresh && !stored) {
                throw unsupported("value-in-transit", "A value changes here while a new object still waits for its place. That cannot be shown correctly yet.");
            }
        }
    }

    // ---------- One instruction ----------

    private void report(AbstractInsnNode node, List<String> pushed, List<String> created) {
        int op = node.getOpcode();
        if (op >= ISTORE && op <= ASTORE || op == IINC) {
            int slot = op == IINC ? ((IincInsnNode) node).var : ((VarInsnNode) node).var;
            LocalVariableNode variable = variable(slot, next);
            if (variable == null) {
                throw unsupported("unseen-variable", "The compiler leaves out this variable, because nothing reads it before its block ends.");
            }
            Site site = value(variable.name, variable.desc, op == IINC ? null : origin(pushed, 1));
            site.variable = method.localVariables.indexOf(variable);
            after(node, new VarInsnNode(Type.getType(variable.desc).getOpcode(ILOAD), slot), number(site), call("stored", kind(variable.desc)));
        } else if (op == PUTFIELD) {
            FieldInsnNode field = (FieldInsnNode) node;
            Site site = value(field.name, field.desc, origin(pushed, 1));
            int[] range = range(bci);
            site.first = method.name.equals("<init>") && range != null && meaning.startsField(type.sourceFile, range[2], range[3]);
            writeField(node, field, site);
        } else if (op >= IASTORE && op <= SASTORE) {
            int kind = op - IASTORE;
            Site site = site();
            site.from = origin(pushed, 1);
            before(node, number(site));
            code.set(node, new MethodInsnNode(INVOKESTATIC, "cs102run/Live", "element", "(" + ARRAYS[kind] + "I" + VALUES[kind] + "I)V", false));
        } else if (op == NEW) {
            String name = ((TypeInsnNode) node).desc;
            created.add(name);
            if (program.containsKey(name)) {
                Site site = site();
                site.type = name;
                site.fields = fields(program.get(name));
                after(node, number(site), call("allocated", ""));
            }
        } else if (op == NEWARRAY || op == ANEWARRAY) {
            Site site = site();
            site.type = op == NEWARRAY ? PRIMITIVES[((IntInsnNode) node).operand - 4] : simple(((TypeInsnNode) node).desc.replace('/', '.'));
            before(node, new InsnNode(DUP), call("length", "I", false));
            after(node, new InsnNode(DUP), number(site), call("array", "Ljava/lang/Object;"));
        } else if (op >= INVOKEVIRTUAL && op <= INVOKEINTERFACE) {
            invoke((MethodInsnNode) node, pushed, created);
        } else if (op >= IFEQ && op <= IF_ACMPNE || op == IFNULL || op == IFNONNULL) {
            decide((JumpInsnNode) node);
        } else if (op >= IRETURN && op <= RETURN) {
            leave(node);
        } else if (!known(op)) {
            throw unsupported("instruction", "This code is compiled in a way that is not supported (" + op + ").");
        }
    }

    /** Instructions that change nothing that the picture shows. Everything that is not named here or above is refused. */
    private static boolean known(int op) {
        return op <= SALOAD || op >= POP && op <= DCMPG || op == GOTO || op == GETSTATIC || op == GETFIELD || op == ARRAYLENGTH || op == CHECKCAST;
    }

    /** The value and its object lie on the stack. Both are copied, reported, and then the program writes as before. */
    private void writeField(AbstractInsnNode node, FieldInsnNode field, Site site) {
        if (Type.getType(field.desc).getSize() == 1) {
            before(node, new InsnNode(DUP2), number(site), new MethodInsnNode(INVOKESTATIC, "cs102run/Live", "field", "(Ljava/lang/Object;" + kind(field.desc) + "I)V", false));
        } else {
            before(node, new InsnNode(DUP2_X1), new InsnNode(POP2), new InsnNode(DUP_X2), call("owner", "Ljava/lang/Object;", false),
                new InsnNode(DUP2), number(site), call("field", kind(field.desc)));
        }
    }

    private void invoke(MethodInsnNode target, List<String> pushed, List<String> created) {
        boolean constructor = target.name.equals("<init>");
        boolean fresh = constructor && !created.isEmpty() && created.get(created.size() - 1).equals(target.owner);
        if (fresh) {
            created.remove(created.size() - 1);
        }
        if (program.containsKey(target.owner)) {
            Site site = site();
            Type[] arguments = Type.getArgumentTypes(target.desc);
            site.origins = new String[arguments.length];
            for (int i = 0; i < arguments.length; i++) {
                site.origins[i] = origin(pushed, arguments.length - i);
            }
            if (constructor) {
                site.via = fresh ? "new" : "this";
            } else {
                site.compiled = target.owner + "." + target.name + parameters(target.desc);
            }
            before(target, number(site), call("call", ""));
        } else if (!LIBRARY.contains(target.owner)) {
            throw unsupported("library", "This code uses the class " + simple(target.owner.replace('/', '.')) + ", which is not supported.");
        } else if (target.owner.equals("java/io/PrintStream")) {
            after(target, number(site()), call("printed", ""));
        }
        if (constructor && !fresh) {
            // From here on `this` is an object that can be recognised.
            after(target, new VarInsnNode(ALOAD, 0), call("born", "Ljava/lang/Object;", false));
        }
    }

    private void decide(JumpInsnNode node) {
        int[] range = range(bci);
        Meaning.Condition c = range == null ? null : meaning.condition(type.sourceFile, range[2], range[3]);
        if (c == null) {
            return;
        }
        c.found++;
        Site site = site();
        site.at = c.place.json();
        site.condition = c.text;
        site.loop = c.loop;
        site.atTheEnd = c.atTheEnd;
        site.opcode = node.getOpcode();
        site.visibleAfterJump = visible(positions.get(node.label));
        int op = node.getOpcode();
        boolean two = op >= IF_ICMPEQ && op <= IF_ACMPNE;
        boolean objects = op == IF_ACMPEQ || op == IF_ACMPNE || op == IFNULL || op == IFNONNULL;
        String operand = objects ? "Ljava/lang/Object;" : "I";
        before(node, new InsnNode(two ? DUP2 : DUP), number(site), call("decided", two ? operand + operand : operand));
    }

    private void leave(AbstractInsnNode node) {
        Type result = Type.getReturnType(method.desc);
        Site site = site();
        site.descriptor = result.getDescriptor();
        if (result.getSort() == Type.VOID) {
            before(node, number(site), call("returned", ""));
        } else {
            before(node, new InsnNode(result.getSize() == 2 ? DUP2 : DUP), number(site), call("returned", kind(result.getDescriptor())));
        }
    }

    /** The first thing in every method: which call this is, and what its parameters got. */
    private void head() {
        Type[] types = Type.getArgumentTypes(method.desc);
        String key = type.name + "." + method.name + method.desc.substring(0, method.desc.indexOf(')') + 1);
        Meaning.Head source = meaning.heads.get(key);
        if (source == null) {
            throw new IllegalStateException("No source for " + key);
        }
        boolean constructor = method.name.equals("<init>");
        boolean isStatic = (method.access & ACC_STATIC) != 0;
        Site head = new Site();
        head.at = source.name.json();
        head.starts = method.name.equals("main");
        head.owner = type.name;
        head.kind = constructor ? "constructor" : isStatic ? "static" : "method";
        head.runs = type.name + (constructor ? "" : "." + method.name) + (head.starts ? "()" : parameters(method.desc));
        List<AbstractInsnNode> added = new ArrayList<>();
        if (!isStatic && !constructor) {
            added.addAll(Arrays.asList(new VarInsnNode(ALOAD, 0), number(add(head)), call("entered", "Ljava/lang/Object;")));
        } else {
            added.addAll(Arrays.asList(number(add(head)), call("entered", "")));
        }
        int slot = isStatic ? 0 : 1;
        for (int i = 0; i < types.length && !head.starts; i++) {
            LocalVariableNode variable = variable(slot, 0);
            Site site = new Site();
            site.at = source.parameters.get(i).json();
            site.name = variable.name;
            site.descriptor = variable.desc;
            site.type = typeName(Type.getType(variable.desc));
            site.variable = method.localVariables.indexOf(variable);
            site.opcode = i;
            added.addAll(Arrays.asList(new VarInsnNode(types[i].getOpcode(ILOAD), slot), number(add(site)), call("bound", kind(variable.desc))));
            slot += types[i].getSize();
        }
        InsnList list = new InsnList();
        for (AbstractInsnNode n : added) {
            list.add(n);
        }
        code.insert(list);
    }

    // ---------- Where a value came from ----------

    /** Follows the instructions that only put a variable or a constant on the operand stack. Everything else ends the list. */
    private void remember(AbstractInsnNode node, List<String> pushed) {
        int op = node.getOpcode();
        String push = null;
        if (op >= ACONST_NULL && op <= LDC) {
            push = "";
        } else if (op >= ILOAD && op <= ALOAD) {
            int slot = ((VarInsnNode) node).var;
            LocalVariableNode variable = variable(slot, bci);
            push = slot == 0 && (method.access & ACC_STATIC) == 0 ? "this" : variable == null ? "" : variable.name;
        } else if (op == GETFIELD && origin(pushed, 1) != null) {
            push = pushed.remove(pushed.size() - 1) + "." + ((FieldInsnNode) node).name;
        } else if (op == GETSTATIC) {
            push = "";
        }
        if (push == null) {
            pushed.clear();
        } else {
            pushed.add(push);
        }
    }

    private static String origin(List<String> pushed, int fromEnd) {
        int at = pushed.size() - fromEnd;
        return at < 0 || pushed.get(at).isEmpty() ? null : pushed.get(at);
    }

    // ---------- Sites ----------

    private Site add(Site site) {
        sites.add(site);
        return site;
    }

    private Site site() {
        Site site = new Site();
        site.at = place();
        site.visible = visible(next);
        return add(site);
    }

    private Site value(String name, String descriptor, String from) {
        Site site = site();
        site.name = name;
        site.descriptor = descriptor;
        site.type = typeName(Type.getType(descriptor));
        site.from = from;
        return site;
    }

    private int line() {
        return lines.floorEntry(bci).getValue();
    }

    /** The smallest piece of source that the compiler gave this instruction. */
    private int[] range(int at) {
        int[] best = null;
        for (int[] r : ranges) {
            if (r[0] <= at && at <= r[1] && (best == null || r[1] - r[0] < best[1] - best[0])) {
                best = r;
            }
        }
        return best;
    }

    private String place() {
        int[] r = range(bci);
        boolean exact = r != null && r[2] == r[4] && r[2] == line();
        return Meaning.Place.json(type.sourceFile, line(), exact ? r[3] : 0, exact ? r[5] : 0);
    }

    private Unsupported unsupported(String kind, String message) {
        int[] r = range(bci);
        return new Unsupported(kind, message, type.sourceFile, line(), r != null && r[2] == line() ? r[3] : 1);
    }

    private boolean exists(LocalVariableNode v, int at) {
        return positions.get(v.start) <= at && at < positions.get(v.end);
    }

    private LocalVariableNode variable(int slot, int at) {
        for (LocalVariableNode v : method.localVariables) {
            if (v.index == slot && exists(v, at)) {
                return v;
            }
        }
        return null;
    }

    private boolean[] visible(int at) {
        boolean[] all = new boolean[method.localVariables.size()];
        for (int i = 0; i < all.length; i++) {
            all[i] = exists(method.localVariables.get(i), at);
        }
        return all;
    }

    private static String fields(ClassNode type) {
        StringBuilder out = new StringBuilder("[");
        for (FieldNode f : type.fields) {
            if ((f.access & ~KNOWN) != 0) {
                throw new IllegalStateException("A field of an unknown kind: " + f.name);
            }
            out.append(out.length() > 1 ? "," : "").append("{\"name\":").append(Json.text(f.name)).append(",\"type\":").append(Json.text(typeName(Type.getType(f.desc))))
                .append(",\"owner\":").append(Json.text(type.name)).append(",\"value\":").append(Live.zero(f.desc)).append('}');
        }
        return out.append(']').toString();
    }

    // ---------- Names ----------

    private static String simple(String name) {
        return name.substring(name.lastIndexOf('.') + 1);
    }

    private static String typeName(Type type) {
        return simple(type.getClassName());
    }

    private static String parameters(String descriptor) {
        StringBuilder names = new StringBuilder("(");
        for (Type t : Type.getArgumentTypes(descriptor)) {
            names.append(names.length() > 1 ? ", " : "").append(typeName(t));
        }
        return names.append(')').toString();
    }

    /** The Java type that a report takes for a value of this kind. */
    private static String kind(String descriptor) {
        switch (descriptor.charAt(0)) {
            case 'J': case 'F': case 'D': return descriptor;
            case 'L': case '[': return "Ljava/lang/Object;";
            default: return "I";
        }
    }

    // ---------- Adding instructions ----------

    private AbstractInsnNode number(Site site) {
        int index = sites.indexOf(site);
        if (index > Short.MAX_VALUE) {
            throw new IllegalStateException("The program is too long");
        }
        return new IntInsnNode(SIPUSH, index);
    }

    private static MethodInsnNode call(String name, String arguments) {
        return call(name, arguments, true);
    }

    private static MethodInsnNode call(String name, String arguments, boolean withSite) {
        return new MethodInsnNode(INVOKESTATIC, "cs102run/Live", name, "(" + arguments + (withSite ? "I" : "") + ")V", false);
    }

    private void before(AbstractInsnNode node, AbstractInsnNode... added) {
        for (AbstractInsnNode n : added) {
            code.insertBefore(node, n);
        }
    }

    private void after(AbstractInsnNode node, AbstractInsnNode... added) {
        AbstractInsnNode last = node;
        for (AbstractInsnNode n : added) {
            code.insert(last, n);
            last = n;
        }
    }
}
