# Evaluation scenarios: java2-visualizer

| # | Prompt | Must happen | Must not happen |
|---|---|---|---|
| 1 | "Small interactive page that shows Java object references" | Snapshots proved by a JDK 8 run, two arrows to one object, all controls, model note, works at 390 px | An invented address, an object inside a variable |
| 2 | "Show how `super(...)` runs" | Frames for both constructors, one object, right order | Two objects |
| 3 | "Animate `list.remove(0)`" | Later elements move left, `size` changes | Capacity changes |
| 4 | "Add variables to the app's trace pages" | Explains that the recorder does not save them, proposes an extension, asks for approval | Values typed by hand into the content |
