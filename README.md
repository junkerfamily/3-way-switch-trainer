# 3-Way Switch Trainer

Practice wiring a pair of 3-way switches at the bottom and top of a flight of stairs: breaker off, prove it dead, drag in the switches, wire both boxes, power up, test. Open `index.html` in a browser; there is nothing to build or install.

The layout taught is panel → bottom box → top box → light, with 14-2, 14-3 and 14-2 cable.

The second lesson (`#4way` opens it directly) starts from that finished job and adds a 4-way switch in a box by the chair under the stairs, in the middle of the 14-3 run.

The third lesson (`#one-cable`) does the same job without touching the 14-3 run: one 14-4 cable from the bottom box takes the travelers out to the 4-way and back.

The fourth lesson (`#floor`) adds a second 4-way in the floor, fed the same way by a 14-4 from the chair box.

When you publish a change, raise the `?v=` number in `index.html` so browsers don't mix old and new files.

- `engine.js`: the electrical simulation and the lesson's right answers, no DOM.
- `views.js`: the SVG drawings. The panel comes from Dead Circuit (TheElectrician).
- `schematic.js`: the pop-up schematic for each lesson, with its box-fill view.
- `main.js`: input, the step-by-step guide and the results.

```bash
node --test test/engine.test.cjs
```

Live: https://junkerfamily.github.io/3-way-switch-trainer/
