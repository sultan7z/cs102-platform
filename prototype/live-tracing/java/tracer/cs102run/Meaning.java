package cs102run;

import com.sun.source.tree.AnnotationTree;
import com.sun.source.tree.BinaryTree;
import com.sun.source.tree.BlockTree;
import com.sun.source.tree.ClassTree;
import com.sun.source.tree.CompilationUnitTree;
import com.sun.source.tree.CompoundAssignmentTree;
import com.sun.source.tree.DoWhileLoopTree;
import com.sun.source.tree.ExpressionTree;
import com.sun.source.tree.ForLoopTree;
import com.sun.source.tree.IdentifierTree;
import com.sun.source.tree.IfTree;
import com.sun.source.tree.LineMap;
import com.sun.source.tree.MemberSelectTree;
import com.sun.source.tree.MethodInvocationTree;
import com.sun.source.tree.MethodTree;
import com.sun.source.tree.NewArrayTree;
import com.sun.source.tree.NewClassTree;
import com.sun.source.tree.Tree;
import com.sun.source.tree.VariableTree;
import com.sun.source.tree.WhileLoopTree;
import com.sun.source.util.SourcePositions;
import com.sun.source.util.TreePathScanner;
import com.sun.source.util.Trees;
import com.sun.tools.javac.api.JavacTaskImpl;
import com.sun.tools.javac.code.Symbol;
import com.sun.tools.javac.code.Type;
import com.sun.tools.javac.code.TypeTag;
import com.sun.tools.javac.tree.JCTree;
import com.sun.tools.javac.tree.TreeInfo;

import java.io.IOException;
import java.util.ArrayList;
import java.util.EnumSet;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

import javax.lang.model.element.Modifier;
import javax.tools.Diagnostic;
import javax.tools.DiagnosticCollector;

/**
 * Reads the syntax tree of the compiler. It says what the program means and where it stands in the source, and it refuses
 * every construct that is not on the list. The tree is never changed.
 */
class Meaning {
    /** Lines and columns count from 1. The end column is not included. */
    static class Place {
        final String file;
        final int line;
        final int column;
        final int endLine;
        final int endColumn;

        Place(String file, LineMap lines, long start, long end) {
            this.file = file;
            line = (int) lines.getLineNumber(start);
            column = (int) lines.getColumnNumber(start);
            endLine = (int) lines.getLineNumber(end);
            endColumn = (int) lines.getColumnNumber(end);
        }

        boolean contains(int l, int c) {
            return (l > line || l == line && c >= column) && (l < endLine || l == endLine && c < endColumn);
        }

        String json() {
            return json(file, line, column, endLine == line ? endColumn : column);
        }

        static String json(String file, int line, int from, int to) {
            return "{\"file\":" + Json.text(file) + ",\"line\":" + line + (to > from ? ",\"from\":" + from + ",\"to\":" + to : "") + "}";
        }
    }

    static class Condition {
        Place place;
        String text;
        boolean loop;
        /** The condition of a do loop. The program jumps back when it is true. All others jump away when it is false. */
        boolean atTheEnd;
        /** How many jumps in the compiled class belong to it. Only one can be shown correctly. */
        int found;
    }

    static class Head {
        Place name;
        final List<Place> parameters = new ArrayList<>();
    }

    private static final Set<Tree.Kind> ALLOWED = EnumSet.of(
        Tree.Kind.COMPILATION_UNIT, Tree.Kind.CLASS, Tree.Kind.METHOD, Tree.Kind.VARIABLE, Tree.Kind.MODIFIERS, Tree.Kind.ANNOTATION,
        Tree.Kind.PRIMITIVE_TYPE, Tree.Kind.ARRAY_TYPE, Tree.Kind.BLOCK, Tree.Kind.EMPTY_STATEMENT, Tree.Kind.EXPRESSION_STATEMENT, Tree.Kind.RETURN,
        Tree.Kind.IF, Tree.Kind.FOR_LOOP, Tree.Kind.WHILE_LOOP, Tree.Kind.DO_WHILE_LOOP,
        Tree.Kind.IDENTIFIER, Tree.Kind.MEMBER_SELECT, Tree.Kind.PARENTHESIZED, Tree.Kind.METHOD_INVOCATION, Tree.Kind.NEW_CLASS, Tree.Kind.NEW_ARRAY,
        Tree.Kind.ARRAY_ACCESS, Tree.Kind.TYPE_CAST, Tree.Kind.ASSIGNMENT,
        Tree.Kind.INT_LITERAL, Tree.Kind.LONG_LITERAL, Tree.Kind.FLOAT_LITERAL, Tree.Kind.DOUBLE_LITERAL, Tree.Kind.BOOLEAN_LITERAL, Tree.Kind.CHAR_LITERAL,
        Tree.Kind.STRING_LITERAL, Tree.Kind.NULL_LITERAL,
        Tree.Kind.POSTFIX_INCREMENT, Tree.Kind.POSTFIX_DECREMENT, Tree.Kind.PREFIX_INCREMENT, Tree.Kind.PREFIX_DECREMENT,
        Tree.Kind.UNARY_PLUS, Tree.Kind.UNARY_MINUS, Tree.Kind.LOGICAL_COMPLEMENT, Tree.Kind.BITWISE_COMPLEMENT,
        Tree.Kind.MULTIPLY, Tree.Kind.DIVIDE, Tree.Kind.REMAINDER, Tree.Kind.PLUS, Tree.Kind.MINUS,
        Tree.Kind.LESS_THAN, Tree.Kind.GREATER_THAN, Tree.Kind.LESS_THAN_EQUAL, Tree.Kind.GREATER_THAN_EQUAL, Tree.Kind.EQUAL_TO, Tree.Kind.NOT_EQUAL_TO,
        Tree.Kind.MULTIPLY_ASSIGNMENT, Tree.Kind.DIVIDE_ASSIGNMENT, Tree.Kind.REMAINDER_ASSIGNMENT, Tree.Kind.PLUS_ASSIGNMENT, Tree.Kind.MINUS_ASSIGNMENT);
    private static final String STRING = "java.lang.String";

    final Map<String, Head> heads = new HashMap<>();
    final Map<String, Place> classes = new HashMap<>();
    final Map<String, List<Condition>> conditions = new HashMap<>();
    final List<Unsupported> refused = new ArrayList<>();
    private final List<Place> fields = new ArrayList<>();
    private final Set<String> own = new HashSet<>();
    private final SourcePositions positions;

    /** Parses and attributes the program. The caller lets the compiler finish afterwards. */
    Meaning(JavacTaskImpl task, DiagnosticCollector<?> found) throws IOException {
        positions = Trees.instance(task).getSourcePositions();
        List<CompilationUnitTree> units = new ArrayList<>();
        for (CompilationUnitTree unit : task.parse()) {
            units.add(unit);
        }
        if (failed(found)) {
            return;
        }
        for (CompilationUnitTree unit : units) {
            new Syntax(unit).scan(unit, null);
        }
        if (!refused.isEmpty()) {
            return;
        }
        task.analyze();
        if (failed(found)) {
            return;
        }
        for (CompilationUnitTree unit : units) {
            new Types(unit).scan(unit, null);
        }
    }

    static boolean failed(DiagnosticCollector<?> found) {
        for (Diagnostic<?> d : found.getDiagnostics()) {
            if (d.getKind() == Diagnostic.Kind.ERROR) {
                return true;
            }
        }
        return false;
    }

    boolean startsField(String file, int line, int column) {
        for (Place p : fields) {
            if (p.file.equals(file) && p.contains(line, column)) {
                return true;
            }
        }
        return false;
    }

    Condition condition(String file, int line, int column) {
        Condition best = null;
        List<Condition> all = conditions.get(file);
        for (Condition c : all == null ? new ArrayList<Condition>() : all) {
            if (c.place.contains(line, column)) {
                best = c;
            }
        }
        return best;
    }

    private abstract class Reader extends TreePathScanner<Void, Void> {
        final CompilationUnitTree unit;
        final String file;
        final LineMap lines;

        Reader(CompilationUnitTree unit) {
            this.unit = unit;
            file = unit.getSourceFile().getName().replaceFirst("^/", "");
            lines = unit.getLineMap();
        }

        Place place(Tree tree) {
            long start = positions.getStartPosition(unit, tree);
            return new Place(file, lines, start, Math.max(start, positions.getEndPosition(unit, tree)));
        }

        Void refuse(Tree tree, String code, String message) {
            Place p = place(tree);
            refused.add(new Unsupported(code, message, file, p.line, p.column));
            return null;
        }
    }

    /** Runs before the compiler adds anything of its own to the tree. */
    private class Syntax extends Reader {
        Syntax(CompilationUnitTree unit) {
            super(unit);
            conditions.put(file, new ArrayList<Condition>());
            if (unit.getPackageName() != null) {
                refuse(unit.getPackageName(), "package", "A package is not supported.");
            }
            for (Tree type : unit.getTypeDecls()) {
                if (type instanceof ClassTree) {
                    own.add(((ClassTree) type).getSimpleName().toString());
                }
            }
        }

        @Override
        public Void scan(Tree tree, Void none) {
            if (tree != null && !ALLOWED.contains(tree.getKind())) {
                return refuse(tree, "syntax", name(tree.getKind()) + " is not supported.");
            }
            return super.scan(tree, none);
        }

        private String name(Tree.Kind kind) {
            return "\"" + kind.toString().toLowerCase().replace('_', ' ') + "\"";
        }

        @Override
        public Void visitAnnotation(AnnotationTree tree, Void none) {
            return tree.getAnnotationType().toString().equals("Override") ? null : refuse(tree, "syntax", "This annotation is not supported.");
        }

        @Override
        public Void visitClass(ClassTree tree, Void none) {
            if (!(getCurrentPath().getParentPath().getLeaf() instanceof CompilationUnitTree)) {
                return refuse(tree, "nested-class", "A class inside another class is not supported.");
            }
            if (tree.getExtendsClause() != null || !tree.getImplementsClause().isEmpty() || tree.getModifiers().getFlags().contains(Modifier.ABSTRACT)) {
                return refuse(tree, "inheritance", "Inheritance is not supported yet.");
            }
            if (!tree.getTypeParameters().isEmpty()) {
                return refuse(tree, "generics", "Generic classes are not supported.");
            }
            long start = positions.getStartPosition(unit, tree);
            classes.put(tree.getSimpleName().toString(), new Place(file, lines, start, start));
            for (Tree member : tree.getMembers()) {
                if (member instanceof BlockTree) {
                    refuse(member, "initializer", "An initializer block is not supported.");
                } else if (member instanceof VariableTree) {
                    VariableTree field = (VariableTree) member;
                    if (field.getModifiers().getFlags().contains(Modifier.STATIC)) {
                        refuse(member, "static-field", "Static fields are not supported yet.");
                    }
                    fields.add(place(member));
                }
            }
            return super.visitClass(tree, none);
        }

        @Override
        public Void visitMethod(MethodTree tree, Void none) {
            Set<Modifier> flags = tree.getModifiers().getFlags();
            if (!tree.getTypeParameters().isEmpty()) {
                return refuse(tree, "generics", "Generic methods are not supported.");
            }
            if (!tree.getThrows().isEmpty()) {
                return refuse(tree, "throws", "Methods with \"throws\" are not supported.");
            }
            if (tree.getName().contentEquals("finalize")) {
                return refuse(tree, "finalize", "A method that Java calls by itself is not supported.");
            }
            if (flags.contains(Modifier.SYNCHRONIZED) || flags.contains(Modifier.NATIVE)) {
                return refuse(tree, "modifier", "This kind of method is not supported.");
            }
            for (VariableTree p : tree.getParameters()) {
                if ((((JCTree.JCVariableDecl) p).mods.flags & com.sun.tools.javac.code.Flags.VARARGS) != 0) {
                    return refuse(p, "varargs", "A variable number of arguments is not supported.");
                }
            }
            return super.visitMethod(tree, none);
        }

        @Override
        public Void visitVariable(VariableTree tree, Void none) {
            Tree parent = getCurrentPath().getParentPath().getLeaf();
            if (tree.getInitializer() == null && !(parent instanceof ClassTree) && !(parent instanceof MethodTree)) {
                return refuse(tree, "no-first-value", "A variable without a first value is not supported yet.");
            }
            return super.visitVariable(tree, none);
        }

        private void condition(Tree whole, ExpressionTree tree, boolean loop) {
            if (tree == null) {
                refuse(whole, "no-condition", "A loop without a condition is not supported.");
                return;
            }
            ExpressionTree inner = TreeInfo.skipParens((JCTree.JCExpression) tree);
            Condition c = new Condition();
            c.place = place(inner);
            c.text = inner.toString();
            c.loop = loop;
            c.atTheEnd = whole instanceof DoWhileLoopTree;
            conditions.get(file).add(c);
        }

        @Override
        public Void visitIf(IfTree tree, Void none) {
            condition(tree, tree.getCondition(), false);
            return super.visitIf(tree, none);
        }

        @Override
        public Void visitForLoop(ForLoopTree tree, Void none) {
            condition(tree, tree.getCondition(), true);
            return super.visitForLoop(tree, none);
        }

        @Override
        public Void visitWhileLoop(WhileLoopTree tree, Void none) {
            condition(tree, tree.getCondition(), true);
            return super.visitWhileLoop(tree, none);
        }

        @Override
        public Void visitDoWhileLoop(DoWhileLoopTree tree, Void none) {
            condition(tree, tree.getCondition(), true);
            return super.visitDoWhileLoop(tree, none);
        }

        @Override
        public Void visitNewClass(NewClassTree tree, Void none) {
            return tree.getClassBody() != null ? refuse(tree, "nested-class", "A class inside another class is not supported.") : super.visitNewClass(tree, none);
        }

        @Override
        public Void visitNewArray(NewArrayTree tree, Void none) {
            return tree.getDimensions().size() > 1 ? refuse(tree, "array-of-arrays", "Arrays of arrays are not supported.") : super.visitNewArray(tree, none);
        }
    }

    /** Runs after the compiler has decided what every name and expression means. */
    private class Types extends Reader {
        Types(CompilationUnitTree unit) {
            super(unit);
        }

        @Override
        public Void scan(Tree tree, Void none) {
            if (tree instanceof ExpressionTree && !(tree instanceof AnnotationTree)) {
                Type type = ((JCTree) tree).type;
                Symbol symbol = TreeInfo.symbol((JCTree) tree);
                boolean names = symbol != null && (symbol.kind == com.sun.tools.javac.code.Kinds.TYP || symbol.kind == com.sun.tools.javac.code.Kinds.PCK || symbol.kind == com.sun.tools.javac.code.Kinds.MTH);
                if (!names && type != null && !shown(type) && !isConsole(tree)) {
                    return refuse(tree, "type", "Values of the type " + type + " are not supported.");
                }
                for (Condition c : conditions.get(file)) {
                    Place p = place(tree);
                    if (type != null && type.constValue() != null && p.line == c.place.line && p.column == c.place.column && p.endLine == c.place.endLine && p.endColumn == c.place.endColumn) {
                        return refuse(tree, "constant-condition", "The compiler already knows the result of this condition, so nothing is checked here when the program runs.");
                    }
                }
            }
            return super.scan(tree, none);
        }

        private boolean isConsole(Tree tree) {
            return tree instanceof MemberSelectTree && tree.toString().equals("System.out");
        }

        private boolean simple(Type type) {
            return type.isPrimitive() || type.hasTag(TypeTag.BOT) || type.toString().equals(STRING);
        }

        private boolean shown(Type type) {
            if (type.hasTag(TypeTag.ARRAY)) {
                Type inner = ((Type.ArrayType) type).elemtype;
                return !inner.hasTag(TypeTag.ARRAY) && shown(inner);
            }
            return simple(type) || type.hasTag(TypeTag.VOID) || type.hasTag(TypeTag.CLASS) && (own.contains(type.toString()) || type.toString().equals("java.lang.Object"));
        }

        @Override
        public Void visitMethod(MethodTree tree, Void none) {
            JCTree.JCMethodDecl method = (JCTree.JCMethodDecl) tree;
            if (tree.getName().contentEquals("main") && !isMain(method.sym)) {
                return refuse(tree, "main", "Only the method where the program starts can be called main here.");
            }
            Head head = new Head();
            String type = method.sym.owner.name.toString();
            if ((method.sym.flags() & com.sun.tools.javac.code.Flags.GENERATEDCONSTR) != 0) {
                head.name = classes.get(type);
            } else {
                String name = method.sym.isConstructor() ? type : tree.getName().toString();
                head.name = new Place(file, lines, method.pos, method.pos + name.length());
            }
            StringBuilder descriptor = new StringBuilder(type + "." + method.name + "(");
            for (JCTree.JCVariableDecl p : method.params) {
                if (!shown(p.sym.type)) {
                    return refuse(p, "type", "Values of the type " + p.sym.type + " are not supported.");
                }
                head.parameters.add(place(p));
                descriptor.append(descriptor(p.sym.type));
            }
            heads.put(descriptor.append(')').toString(), head);
            return super.visitMethod(tree, none);
        }

        private String descriptor(Type type) {
            if (type.hasTag(TypeTag.ARRAY)) {
                return "[" + descriptor(((Type.ArrayType) type).elemtype);
            }
            switch (type.getTag()) {
                case BYTE: return "B";
                case CHAR: return "C";
                case SHORT: return "S";
                case INT: return "I";
                case LONG: return "J";
                case FLOAT: return "F";
                case DOUBLE: return "D";
                case BOOLEAN: return "Z";
                default: return "L" + type.toString().replace('.', '/') + ";";
            }
        }

        @Override
        public Void visitIdentifier(IdentifierTree tree, Void none) {
            Symbol symbol = ((JCTree.JCIdent) tree).sym;
            if (symbol != null && symbol.kind == com.sun.tools.javac.code.Kinds.VAR && symbol.owner.name.contentEquals("main") && symbol.owner.kind == com.sun.tools.javac.code.Kinds.MTH && isArguments(symbol)) {
                return refuse(tree, "args", "The parameter of main is not shown, so it cannot be used.");
            }
            return super.visitIdentifier(tree, none);
        }

        private boolean isArguments(Symbol symbol) {
            return ((Symbol.MethodSymbol) symbol.owner).params.contains(symbol) && isMain(symbol.owner);
        }

        private boolean isMain(Symbol method) {
            return method.name.contentEquals("main") && method.type.getParameterTypes().toString().equals("java.lang.String[]");
        }

        @Override
        public Void visitVariable(VariableTree tree, Void none) {
            Type type = ((JCTree.JCVariableDecl) tree).sym.type;
            if (!shown(type)) {
                return refuse(tree, "type", "Values of the type " + type + " are not supported.");
            }
            return super.visitVariable(tree, none);
        }

        @Override
        public Void visitNewClass(NewClassTree tree, Void none) {
            Type type = ((JCTree) tree).type;
            return own.contains(type.toString()) ? super.visitNewClass(tree, none) : refuse(tree, "library", "Objects of the class " + type + " are not supported.");
        }

        /** Text from an object calls its own toString, or shows a number that differs in every run. */
        @Override
        public Void visitBinary(BinaryTree tree, Void none) {
            if (((JCTree) tree).type.toString().equals(STRING) && !(simple(((JCTree) tree.getLeftOperand()).type) && simple(((JCTree) tree.getRightOperand()).type))) {
                return refuse(tree, "object-as-text", "An object cannot be joined with a string here.");
            }
            return super.visitBinary(tree, none);
        }

        @Override
        public Void visitCompoundAssignment(CompoundAssignmentTree tree, Void none) {
            return simple(((JCTree) tree.getExpression()).type) ? super.visitCompoundAssignment(tree, none) : refuse(tree, "object-as-text", "An object cannot be joined with a string here.");
        }

        @Override
        public Void visitMethodInvocation(MethodInvocationTree tree, Void none) {
            Symbol method = TreeInfo.symbol((JCTree) tree.getMethodSelect());
            String owner = method.owner.toString();
            if (own.contains(owner)) {
                if (isMain(method)) {
                    return refuse(tree, "args", "main cannot be called by the program here.");
                }
                return super.visitMethodInvocation(tree, none);
            }
            if (method.isConstructor() && owner.equals("java.lang.Object")) {
                return super.visitMethodInvocation(tree, none);
            }
            String name = method.name.toString();
            boolean prints = owner.equals("java.io.PrintStream") && (name.equals("print") || name.equals("println")) && tree.getMethodSelect().toString().startsWith("System.out.");
            boolean known = prints || owner.equals(STRING) || owner.equals("java.lang.Math") && !name.equals("random");
            if (!known || ((Symbol.MethodSymbol) method).isVarArgs()) {
                return refuse(tree, "library", "The method " + owner.replaceAll(".*\\.", "") + "." + name + " is not supported.");
            }
            for (ExpressionTree argument : tree.getArguments()) {
                if (!simple(((JCTree) argument).type)) {
                    return refuse(argument, "object-as-text", "Only numbers, characters, booleans and strings can be given to a method of Java itself.");
                }
            }
            return super.visitMethodInvocation(tree, none);
        }
    }
}
