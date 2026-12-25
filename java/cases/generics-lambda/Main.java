import java.util.*;
import java.util.function.*;
import java.util.stream.Collectors;

class Pair<K extends Comparable<K>, V> {
    private final K key;
    private final V value;

    Pair(K key, V value) {
        this.key = key;
        this.value = value;
    }

    K getKey() {
        return key;
    }

    V getValue() {
        return value;
    }

    @Override
    public String toString() {
        return "(" + key + ", " + value + ")";
    }
}

public class Main {
    static <T extends Comparable<T>> T max(List<? extends T> items) {
        T best = items.get(0);
        for (T item : items) {
            if (item.compareTo(best) > 0) {
                best = item;
            }
        }
        return best;
    }

    public static void main(String[] args) {
        List<Pair<String, Integer>> pairs = new ArrayList<>();
        pairs.add(new Pair<>("Noura", 91));
        pairs.add(new Pair<>("Ali", 78));
        pairs.add(new Pair<>("Hind", 91));
        pairs.sort(Comparator.comparing((Pair<String, Integer> p) -> p.getValue()).reversed().thenComparing(Pair::getKey));
        System.out.println(pairs);
        System.out.println(max(Arrays.asList(3, 11, 7)) + " " + max(Arrays.asList("pear", "apple")));
        Function<Integer, Integer> square = x -> x * x;
        BiFunction<Integer, Integer, Integer> add = Integer::sum;
        Predicate<String> isLong = s -> s.length() > 4;
        System.out.println(square.andThen(x -> x + 1).apply(5) + " " + add.apply(2, 3) + " " + isLong.negate().test("Java"));
        pairs.forEach(p -> System.out.print(p.getKey().charAt(0)));
        System.out.println();
        System.out.println(pairs.stream().filter(p -> p.getValue() > 80).map(Pair::getKey).collect(Collectors.joining("|")));
    }
}
