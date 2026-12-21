# 3-Way Switch Trainer

Practice wiring a pair of 3-way switches at the bottom and top of a flight of stairs: breaker off, prove it dead, drag in the switches, wire both boxes, power up, test. Open `index.html` in a browser; there is nothing to build or install.

The layout taught is panel → bottom box → top box → light, with 14/2, 14/3 and 14/2 cable.

- `engine.js`: the electrical simulation and the lesson's right answers, no DOM.
- `views.js`: the SVG drawings. The panel comes from Dead Circuit (TheElectrician).
- `main.js`: input, the step-by-step guide and the results.

```bash
node --test test/engine.test.cjs
```

Live: https://junkerfamily.github.io/3-way-switch-trainer/
