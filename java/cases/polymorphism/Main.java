import java.util.Arrays;
import java.util.Comparator;

interface Drawable {
    String draw();

    default String twice() {
        return draw() + draw();
    }
}

abstract class Shape implements Drawable, Comparable<Shape> {
    protected String name = "shape";

    Shape() {
        System.out.println("Shape() " + describe());
    }

    abstract double area();

    String describe() {
        return "generic " + name;
    }

    @Override
    public int compareTo(Shape other) {
        return Double.compare(area(), other.area());
    }

    @Override
    public String draw() {
        return "[" + getClass().getSimpleName() + "]";
    }
}

class Circle extends Shape {
    private double radius = 1;

    Circle(double radius) {
        super();
        this.radius = radius;
        name = "circle";
        System.out.println("Circle() " + describe());
    }

    @Override
    double area() {
        return Math.PI * radius * radius;
    }

    @Override
    String describe() {
        return "circle r=" + radius;
    }
}

class Square extends Shape {
    private final double side;

    Square(double side) {
        this.side = side;
    }

    @Override
    double area() {
        return side * side;
    }
}

public class Main {
    public static void main(String[] args) {
        Shape[] shapes = {new Circle(2), new Square(3), new Circle(0.5)};
        Arrays.sort(shapes);
        for (Shape s : shapes) {
            System.out.println(s.getClass().getName() + " " + s.area() + " " + s.twice());
        }
        Arrays.sort(shapes, new Comparator<Shape>() {
            @Override
            public int compare(Shape a, Shape b) {
                return a.describe().compareTo(b.describe());
            }
        });
        for (Shape s : shapes) {
            System.out.println(s.describe() + " " + (s instanceof Circle) + " " + (s.getClass() == Square.class));
        }
        Object o = shapes[0];
        System.out.println(o instanceof Drawable);
    }
}
