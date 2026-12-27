package cs102run;

/** Something that this prototype cannot show correctly. It is refused with its place and never shown in part. */
class Unsupported extends RuntimeException {
    final String code;
    final String file;
    final int line;
    final int column;

    Unsupported(String code, String message, String file, int line, int column) {
        super(message);
        this.code = code;
        this.file = file;
        this.line = line;
        this.column = column;
    }
}
