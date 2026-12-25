import java.lang.reflect.*;
import java.util.*;

/** Prints the structure of the compiled classes named on the input. The class diagrams are drawn from this. */
class ClassInfo {
    public static void main(String[] args) throws Exception {
        for (Scanner in = new Scanner(System.in); in.hasNext();) {
            Class<?> c = Class.forName(in.next(), false, ClassInfo.class.getClassLoader());
            String kind = c.isInterface() ? "interface" : Modifier.isAbstract(c.getModifiers()) ? "abstract class" : "class";
            print("type", kind, c.getSimpleName(), list(c.getTypeParameters(), "<", ">"));
            if (c.getSuperclass() != null && c.getSuperclass() != Object.class) {
                print("extends", c.getGenericSuperclass().getTypeName());
            }
            for (Type t : c.getGenericInterfaces()) {
                print(c.isInterface() ? "extends" : "implements", t.getTypeName());
            }
            List<String> members = new ArrayList<>();
            for (Field f : c.getDeclaredFields()) {
                add(members, "field", f, f.getName(), f.getName() + ": " + f.getGenericType().getTypeName());
            }
            for (Constructor<?> k : c.getDeclaredConstructors()) {
                add(members, "constructor", k, c.getSimpleName(), c.getSimpleName() + list(k.getGenericParameterTypes(), "(", ")"));
            }
            for (Method m : c.getDeclaredMethods()) {
                String type = m.getGenericReturnType().getTypeName();
                add(members, "method", m, m.getName(), m.getName() + list(m.getGenericParameterTypes(), "(", ")") + (type.equals("void") ? "" : ": " + type));
            }
            Collections.sort(members);
            for (String m : members) {
                print(m);
            }
        }
    }

    private static void add(List<String> members, String kind, Member m, String name, String text) {
        int mod = m.getModifiers();
        String sign = Modifier.isPublic(mod) ? "+" : Modifier.isPrivate(mod) ? "-" : Modifier.isProtected(mod) ? "#" : "~";
        String style = Modifier.isStatic(mod) ? "static" : Modifier.isAbstract(mod) ? "abstract" : "";
        if (!m.isSynthetic()) {
            members.add(String.join("\t", kind, name, sign, style, text));
        }
    }

    private static String list(Type[] types, String open, String close) {
        StringJoiner names = new StringJoiner(", ", open, close);
        for (Type t : types) {
            names.add(t.getTypeName());
        }
        return types.length == 0 && open.equals("<") ? "" : names.toString();
    }

    private static void print(String... parts) {
        System.out.println(String.join("\t", parts));
    }
}
