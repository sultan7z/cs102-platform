import java.util.*;

public class Main {
    public static void main(String[] args) {
        List<Integer> list = new ArrayList<>(Arrays.asList(5, 3, 9, 1));
        list.remove(1);
        list.remove(Integer.valueOf(9));
        list.add(0, 42);
        System.out.println(list + " " + list.indexOf(1) + " " + list.contains(7));

        Set<String> hash = new HashSet<>();
        Map<String, Integer> counts = new HashMap<>();
        for (String w : "the quick brown fox jumps over the lazy dog and the cat Riyadh Jeddah Dammam".split(" ")) {
            hash.add(w);
            counts.put(w, counts.getOrDefault(w, 0) + 1);
        }
        System.out.println(hash);
        System.out.println(counts);
        for (Map.Entry<String, Integer> e : counts.entrySet()) {
            if (e.getValue() > 1) {
                System.out.println(e.getKey() + "=" + e.getValue());
            }
        }
        Set<Integer> numbers = new HashSet<>(Arrays.asList(100, 5, 33, 17, 64, 1, -4));
        System.out.println(numbers);

        TreeSet<String> tree = new TreeSet<>(hash);
        System.out.println(tree.first() + " " + tree.last() + " " + tree.ceiling("e") + " " + tree.headSet("dog"));

        PriorityQueue<Integer> heap = new PriorityQueue<>(Collections.reverseOrder());
        heap.addAll(Arrays.asList(4, 8, 1, 9, 3));
        System.out.println(heap);
        StringBuilder polled = new StringBuilder();
        while (!heap.isEmpty()) {
            polled.append(heap.poll()).append(' ');
        }
        System.out.println(polled.toString().trim());

        LinkedList<String> linked = new LinkedList<>(Arrays.asList("b", "c"));
        linked.addFirst("a");
        linked.addLast("d");
        ListIterator<String> it = linked.listIterator();
        while (it.hasNext()) {
            String s = it.next();
            if (s.equals("c")) {
                it.remove();
            } else if (s.equals("a")) {
                it.add("a2");
            }
        }
        while (it.hasPrevious()) {
            System.out.print(it.previous() + (it.hasPrevious() ? "," : "\n"));
        }

        int[] data = {7, 2, 5};
        Arrays.sort(data);
        System.out.println(Arrays.toString(data) + " " + Arrays.binarySearch(data, 5) + " " + Arrays.binarySearch(data, 6));
        System.out.println(Arrays.deepToString(new int[][] {{1, 2}, {3}}));
        try {
            for (String s : linked) {
                linked.remove(s);
            }
        } catch (ConcurrentModificationException e) {
            System.out.println("CME " + e.getMessage());
        }
    }
}
