package cs102run;

/** The most that one trace may use. A request can ask for less and never for more. */
class Limits {
    final int millis;
    final int events;
    final int frames;
    final int objects;
    final int elements;
    final int text;
    final int output;
    final int payload;

    Limits(String packed) {
        String[] wanted = packed.split(",");
        millis = least(wanted, 0, 2000);
        events = least(wanted, 1, 1500);
        frames = least(wanted, 2, 40);
        objects = least(wanted, 3, 50);
        elements = least(wanted, 4, 50);
        text = least(wanted, 5, 400);
        output = least(wanted, 6, 4000);
        payload = least(wanted, 7, 600_000);
    }

    private static int least(String[] wanted, int index, int most) {
        if (index >= wanted.length || wanted[index].isEmpty()) {
            return most;
        }
        return Math.max(1, Math.min(most, Integer.parseInt(wanted[index])));
    }
}
