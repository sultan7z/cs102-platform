package cs102run;

/** One place in the program that reports something. Everything that is known before the run stands here, so the running program only passes a number. */
class Site {
    /** The place in the source, as JSON. */
    String at;
    /** The variables that exist after the instruction, by their number in the class file. */
    boolean[] visible;

    /** Variables, fields and arrays. The descriptor decides whether an int is shown as a number, a char or a boolean. */
    String name;
    String type;
    String descriptor;
    /** The variable or field that the value was copied from. Null when it was calculated. */
    String from;
    int variable;
    boolean first;
    /** The fields of a new object, as JSON. */
    String fields;

    /** Conditions. */
    int opcode;
    String condition;
    boolean loop;
    boolean atTheEnd;
    boolean[] visibleAfterJump;

    /** Calls: the method that the compiler chose, or null for a constructor. */
    String compiled;
    String via;
    /** Where each argument was copied from, or null. */
    String[] origins;

    /** Heads of methods. */
    String runs;
    String kind;
    String owner;
    boolean starts;
    Site[] parameters;
}
