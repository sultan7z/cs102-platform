import com.sun.source.tree.ClassTree;
import com.sun.source.tree.CompilationUnitTree;
import com.sun.source.tree.ConditionalExpressionTree;
import com.sun.source.tree.DoWhileLoopTree;
import com.sun.source.tree.EnhancedForLoopTree;
import com.sun.source.tree.ExpressionTree;
import com.sun.source.tree.ForLoopTree;
import com.sun.source.tree.IfTree;
import com.sun.source.tree.LineMap;
import com.sun.source.tree.MethodInvocationTree;
import com.sun.source.tree.MethodTree;
import com.sun.source.tree.Tree;
import com.sun.source.tree.VariableTree;
import com.sun.source.tree.WhileLoopTree;
import com.sun.source.util.JavacTask;
import com.sun.source.util.SourcePositions;
import com.sun.source.util.TreeScanner;
import com.sun.source.util.Trees;
import com.sun.tools.javac.tree.JCTree;
import com.sun.tools.javac.tree.TreeInfo;

import java.io.File;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import javax.tools.JavaCompiler;
import javax.tools.StandardJavaFileManager;
import javax.tools.ToolProvider;

/** Compiles the program and asks the compiler's own syntax tree where things stand in the source. */
class SourceMap {
    /** Lines and columns count from 1. The end column is not included. */
    static class Place {
        String file;
        int line;
        int column;
        int endColumn;
    }

    static class Condition {
        /** branch, loop or do. */
        String kind;
        String file;
        String text;
        Place place;
        int endLine;
        int endColumn;
    }

    static class Header {
        Place name;
        int endLine;
        final Map<String, Place> parameters = new HashMap<>();
    }

    private final List<Condition> conditions = new ArrayList<>();
    private final List<Header> headers = new ArrayList<>();
    private final Map<String, Place> classes = new HashMap<>();
    private final Set<String> constructorCalls = new HashSet<>();
    private final List<int[]> fieldLines = new ArrayList<>();
    private final List<String> fieldFiles = new ArrayList<>();

    SourceMap(File folder, File[] sources) throws Exception {
        JavaCompiler compiler = ToolProvider.getSystemJavaCompiler();
        StandardJavaFileManager files = compiler.getStandardFileManager(null, null, null);
        JavacTask task = (JavacTask) compiler.getTask(null, files, null,
            Arrays.asList("-g", "-Xjcov", "-proc:none", "-XDignore.symbol.file", "-d", folder.getPath()), null, files.getJavaFileObjects(sources));
        Iterable<? extends CompilationUnitTree> units = task.parse();
        for (CompilationUnitTree unit : units) {
            read(unit, Trees.instance(task).getSourcePositions());
        }
        if (!task.generate().iterator().hasNext()) {
            throw new IllegalStateException("The program does not compile");
        }
    }

    /** The innermost condition of an if or a loop at this place. Null for an expression such as `a == b` in an argument. */
    Condition condition(String file, int line, int column) {
        Condition found = null;
        for (Condition c : conditions) {
            boolean after = line > c.place.line || (line == c.place.line && column >= c.place.column);
            boolean before = line < c.endLine || (line == c.endLine && column < c.endColumn);
            if (c.file.equals(file) && after && before) {
                found = c;
            }
        }
        return found;
    }

    /** The declaration that contains this line, or null for a constructor that the compiler added. */
    Header header(String file, int line) {
        for (Header h : headers) {
            if (h.name.file.equals(file) && line >= h.name.line && line <= h.endLine) {
                return h;
            }
        }
        return null;
    }

    /** Whether `super(...)` or `this(...)` stands on this line. Otherwise the compiler added the call. */
    boolean callsConstructor(String file, int line) {
        return constructorCalls.contains(file + ":" + line);
    }

    Place type(String name) {
        return classes.get(name);
    }

    boolean initialisesField(String file, int line) {
        for (int i = 0; i < fieldLines.size(); i++) {
            if (fieldFiles.get(i).equals(file) && line >= fieldLines.get(i)[0] && line <= fieldLines.get(i)[1]) {
                return true;
            }
        }
        return false;
    }

    private void read(final CompilationUnitTree unit, final SourcePositions positions) {
        final LineMap lines = unit.getLineMap();
        final String file = new File(unit.getSourceFile().getName()).getName();
        new TreeScanner<Void, Void>() {
            private String type = "";

            private Place place(long start, long end) {
                Place p = new Place();
                p.file = file;
                p.line = (int) lines.getLineNumber(start);
                p.column = (int) lines.getColumnNumber(start);
                p.endColumn = p.column + (int) (end - start);
                return p;
            }

            private long start(Tree tree) {
                return positions.getStartPosition(unit, tree);
            }

            private long end(Tree tree) {
                return positions.getEndPosition(unit, tree);
            }

            private void condition(String kind, ExpressionTree tree) {
                if (tree == null) {
                    throw new IllegalStateException("A loop without a condition is not supported");
                }
                ExpressionTree inner = TreeInfo.skipParens((JCTree.JCExpression) tree);
                if (inner.getKind() == Tree.Kind.CONDITIONAL_AND || inner.getKind() == Tree.Kind.CONDITIONAL_OR || inner instanceof ConditionalExpressionTree) {
                    throw new IllegalStateException("Combined conditions are not supported: " + inner);
                }
                Condition c = new Condition();
                c.kind = kind;
                c.file = file;
                c.text = inner.toString();
                c.place = place(start(inner), end(inner));
                c.endLine = (int) lines.getLineNumber(end(inner));
                c.endColumn = (int) lines.getColumnNumber(end(inner));
                conditions.add(c);
            }

            @Override
            public Void visitIf(IfTree tree, Void none) {
                condition("branch", tree.getCondition());
                return super.visitIf(tree, none);
            }

            @Override
            public Void visitForLoop(ForLoopTree tree, Void none) {
                condition("loop", tree.getCondition());
                return super.visitForLoop(tree, none);
            }

            @Override
            public Void visitWhileLoop(WhileLoopTree tree, Void none) {
                condition("loop", tree.getCondition());
                return super.visitWhileLoop(tree, none);
            }

            @Override
            public Void visitDoWhileLoop(DoWhileLoopTree tree, Void none) {
                condition("do", tree.getCondition());
                return super.visitDoWhileLoop(tree, none);
            }

            @Override
            public Void visitEnhancedForLoop(EnhancedForLoopTree tree, Void none) {
                condition("each", tree.getExpression());
                return super.visitEnhancedForLoop(tree, none);
            }

            @Override
            public Void visitClass(ClassTree tree, Void none) {
                Place p = place(start(tree), start(tree));
                classes.put(tree.getSimpleName().toString(), p);
                for (Tree member : tree.getMembers()) {
                    if (member instanceof VariableTree) {
                        fieldFiles.add(file);
                        fieldLines.add(new int[] {(int) lines.getLineNumber(start(member)), (int) lines.getLineNumber(end(member))});
                    }
                }
                String outer = type;
                type = tree.getSimpleName().toString();
                super.visitClass(tree, none);
                type = outer;
                return null;
            }

            @Override
            public Void visitMethodInvocation(MethodInvocationTree tree, Void none) {
                String name = tree.getMethodSelect().toString();
                if (name.equals("super") || name.equals("this")) {
                    constructorCalls.add(file + ":" + lines.getLineNumber(start(tree)));
                }
                return super.visitMethodInvocation(tree, none);
            }

            @Override
            public Void visitMethod(MethodTree tree, Void none) {
                if (start(tree) >= 0 && end(tree) >= 0) {
                    int position = ((JCTree.JCMethodDecl) tree).pos;
                    String name = tree.getReturnType() == null ? type : tree.getName().toString();
                    Header header = new Header();
                    header.name = place(position, position + name.length());
                    header.endLine = (int) lines.getLineNumber(end(tree));
                    for (VariableTree parameter : tree.getParameters()) {
                        header.parameters.put(parameter.getName().toString(), place(start(parameter), end(parameter)));
                    }
                    headers.add(header);
                }
                return super.visitMethod(tree, none);
            }
        }.scan(unit, null);
    }
}
