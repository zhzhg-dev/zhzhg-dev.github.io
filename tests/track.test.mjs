import assert from "node:assert/strict";
import { resolve } from "node:path";
import test from "node:test";
import { componentHarness, loadSource, repository, treeNodes, treeText } from "./support/source-harness.mjs";

const { APEX, curveHeight, progressAt, simulateTurn } = loadSource(resolve(repository, "src/lib/track.ts"));

test("the orange magnet controls a continuous family of progressively tighter and slower bends", () => {
  let previous = { duration: 0, speed: Infinity };
  for (let bend = 0; bend <= 100; bend++) {
    const result = simulateTurn(bend);
    assert.ok(result.duration > previous.duration && result.duration < 5000);
    assert.ok(result.speed > 0 && result.speed <= previous.speed);
    const peak = curveHeight(APEX, bend);
    if (bend) assert.ok(peak < curveHeight(APEX, bend - 1));
    for (let i = 0; i <= 120; i++) {
      const y = curveHeight(i / 120, bend);
      assert.ok(y >= peak && y < 1);
    }
    previous = result;
  }
  assert.ok(previous.speed < simulateTurn(0).speed / 2);
});

test("a run stays on the track, slows before its apex and accelerates out", () => {
  for (const bend of [0, 15, 55, 85, 100]) {
    assert.equal(progressAt(-.01, bend), 0);
    assert.equal(progressAt(0, bend), 0);
    assert.equal(progressAt(1, bend), 1);
    assert.equal(progressAt(1.01, bend), 1);
    const { duration, speed } = simulateTurn(bend);
    const distances = [];
    for (let i = 0; i < 100; i++) {
      const from = progressAt(i / 100, bend), to = progressAt((i + 1) / 100, bend);
      assert.ok(to > from);
      distances.push(Math.hypot(18 * (to - from), 7 * (curveHeight(to, bend) - curveHeight(from, bend))));
    }
    assert.ok(distances[30] < distances[20]);
    assert.ok(distances[35] < distances[45]);
    const measuredCornerSpeed = Math.min(...distances) / (duration / 100_000) * 3.6;
    assert.ok(Math.abs(measuredCornerSpeed - speed) < 1);
  }
});

test("the board has a keyboard-accessible control, reset during a run, and a labelled simulation result", () => {
  const calls = [];
  const props = {
    phase: "idle", progress: 0, bend: 55,
    onRun: () => calls.push("run"), onReset: () => calls.push("reset"),
    onBend: value => calls.push(value), onBack: () => calls.push("back"),
  };
  const board = componentHarness("TrackBoard", props);
  const nodes = () => treeNodes(board.render());
  const slider = () => nodes().find(node => node.props.type === "range").props;
  const button = label => nodes().find(node => node.type === "button" && treeText(node) === label).props;
  try {
    assert.equal(slider()["aria-orientation"], "vertical");
    assert.equal(slider().value, props.bend);
    slider().onChange({ currentTarget: { valueAsNumber: 85 } });
    button("Run the car").onClick();
    props.phase = "running";
    props.progress = .4;
    assert.ok(slider().disabled);
    assert.equal(button("Running…").onClick, undefined);
    button("Reset").onClick();
    props.phase = "finished";
    props.progress = 1;
    const result = nodes().find(node => node.props.role === "status");
    assert.equal(treeText(result), `Simulated corner speed: ${simulateTurn(props.bend).speed} km/h.`);
    button("Run again").onClick();
    button("Back to studio").onClick();
    assert.deepEqual(calls, [85, "run", "reset", "run", "back"]);
  } finally { board.dispose(); }
});
