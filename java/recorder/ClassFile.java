import java.io.ByteArrayInputStream;
import java.io.DataInputStream;
import java.io.IOException;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

/** The parts of a compiled class that the debugger interface does not offer: handlers and the source range of each instruction. */
class ClassFile {
    /** `type` is null for a handler that runs for everything, which is how a finally block is compiled. */
    static class Handler {
        int pc;
        String type;
    }

    /** One entry of the table that javac writes with -Xjcov. Lines and columns count from 1, and the end is included. */
    static class Range {
        int from;
        int to;
        int line;
        int column;
        int endLine;
        int endColumn;
    }

    static class Code {
        final List<Handler> handlers = new ArrayList<>();
        final List<Range> ranges = new ArrayList<>();
    }

    private final Object[] pool;
    private final Map<String, Code> methods = new HashMap<>();

    ClassFile(byte[] bytes) throws IOException {
        DataInputStream in = new DataInputStream(new ByteArrayInputStream(bytes));
        in.skipBytes(8);
        pool = new Object[in.readUnsignedShort()];
        for (int i = 1; i < pool.length; i++) {
            int tag = in.readUnsignedByte();
            switch (tag) {
                case 1: pool[i] = in.readUTF(); break;
                case 3: case 4: in.readInt(); break;
                case 5: case 6: in.readLong(); i++; break;
                case 7: case 8: case 16: pool[i] = new int[] {in.readUnsignedShort()}; break;
                case 15: in.skipBytes(3); break;
                default: pool[i] = new int[] {in.readUnsignedShort(), in.readUnsignedShort()};
            }
        }
        in.skipBytes(6);
        in.skipBytes(2 * in.readUnsignedShort());
        members(in);
        members(in);
    }

    Code code(String name, String signature) {
        return methods.get(name + signature);
    }

    /** Class, name and descriptor of the member that an instruction names. */
    String[] member(int index) {
        int[] ref = (int[]) pool[index];
        int[] nameAndType = (int[]) pool[ref[1]];
        return new String[] {className(ref[0]), (String) pool[nameAndType[0]], (String) pool[nameAndType[1]]};
    }

    String className(int index) {
        return ((String) pool[((int[]) pool[index])[0]]).replace('/', '.');
    }

    private void members(DataInputStream in) throws IOException {
        for (int count = in.readUnsignedShort(); count > 0; count--) {
            in.readUnsignedShort();
            String key = (String) pool[in.readUnsignedShort()] + pool[in.readUnsignedShort()];
            for (int attributes = in.readUnsignedShort(); attributes > 0; attributes--) {
                String name = (String) pool[in.readUnsignedShort()];
                int length = in.readInt();
                if (name.equals("Code")) {
                    methods.put(key, code(in));
                } else {
                    in.skipBytes(length);
                }
            }
        }
    }

    private Code code(DataInputStream in) throws IOException {
        Code code = new Code();
        in.skipBytes(4);
        in.skipBytes(in.readInt());
        for (int count = in.readUnsignedShort(); count > 0; count--) {
            Handler handler = new Handler();
            in.skipBytes(4);
            handler.pc = in.readUnsignedShort();
            int type = in.readUnsignedShort();
            handler.type = type == 0 ? null : className(type);
            code.handlers.add(handler);
        }
        for (int attributes = in.readUnsignedShort(); attributes > 0; attributes--) {
            String name = (String) pool[in.readUnsignedShort()];
            int length = in.readInt();
            if (!name.equals("CharacterRangeTable")) {
                in.skipBytes(length);
                continue;
            }
            for (int count = in.readUnsignedShort(); count > 0; count--) {
                Range range = new Range();
                range.from = in.readUnsignedShort();
                range.to = in.readUnsignedShort();
                int start = in.readInt();
                int end = in.readInt();
                in.readUnsignedShort();
                range.line = start >>> 10;
                range.column = start & 0x3ff;
                range.endLine = end >>> 10;
                range.endColumn = end & 0x3ff;
                code.ranges.add(range);
            }
        }
        return code;
    }
}
