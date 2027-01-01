import test from "node:test";
import assert from "node:assert/strict";
import { resolve } from "node:path";
import { loadSource, repository } from "./support/source-harness.mjs";

const { defaults, STEP, newRun, stepRun } = loadSource(resolve(repository, "src/lib/lastCorner.ts"));
const { cornerRoute } = loadSource(resolve(repository, "src/lib/cornerWorld.ts"));
const raceLine = curve => [Math.abs(curve) > .04, true];
const idle = () => [false, false];

function simulate(input, settings = {}) {
  const rules = { ...defaults, ...settings };
  const run = newRun(), track = cornerRoute(rules.bends);
  const curvature = d => track.sample(d).curvature;
  const trace = [];
  while (!run.done && run.time < 21) {
    const controls = input(curvature(run.player.distance), trace.length);
    const start = run.time;
    const before = [run.player.distance, run.rival.distance];
    stepRun(run, rules, track.length, curvature, ...controls);
    for (const [i, car] of [run.player, run.rival].entries()) {
      assert.ok(car.distance >= before[i] && car.distance <= track.length);
      assert.ok(car.boost >= 0 && car.boost <= 1 && car.cooling >= 0);
      assert.ok(Math.abs(car.slide) <= 1 && car.speed >= 0);
      if (before[i] < track.length && car.finish) {
        assert.ok(car.finish > start && car.finish <= run.time);
      }
    }
    trace.push({ controls, distance: run.player.distance, other: run.rival.distance });
  }
  assert.ok(run.done && run.rival.finish && run.player.finish);
  assert.equal(run.player.distance, track.length);
  assert.equal(run.rival.distance, track.length);
  const final = structuredClone(run);
  stepRun(run, rules, track.length, curvature, false, true);
  assert.deepEqual(run, final, "the first finisher and the final result must stay frozen");
  return { run, trace };
}

test("Last Corner runs hands-free but timed drifts and exit boosts can overturn the result", () => {
  const { run: slow } = simulate(idle);
  const { run: fast } = simulate(raceLine);
  const { run: dragging } = simulate(() => [true, true]);
  assert.ok(slow.time > 14 && slow.time < 20);
  assert.ok(slow.player.finish > slow.rival.finish);
  assert.ok(fast.player.finish < fast.rival.finish);
  assert.ok(fast.player.finish < slow.player.finish - .5);
  assert.ok(dragging.player.finish > fast.player.finish);
});

test("fixed-step controls reproduce both ghost trajectories exactly, without mutating the first attempt", () => {
  assert.equal(STEP, 1 / 60);
  const first = simulate(raceLine);
  const saved = first.trace.map(point => point.controls);
  const replay = (_, i) => saved[i] ?? [false, false];
  assert.deepEqual(simulate(replay), first);
  const changed = simulate(replay, { cooldown: 8 });
  assert.notEqual(changed.run.player.finish, first.run.player.finish);
  assert.deepEqual(simulate(replay), first);
});

test("boost consumes one full tank on release, and the cooldown gates another full tank", () => {
  const run = newRun(), car = run.player;
  const tick = (held, launch, k) => stepRun(run, defaults, 200, () => k, held, launch);
  tick(false, true, 0);
  assert.equal(car.nitro, 0);
  for (let i = 0; i < 120; i++) tick(true, true, -.13);
  assert.equal(car.boost, 1);
  assert.equal(car.nitro, 0);
  assert.ok(car.slide < -.9);
  const initialSpeed = car.speed;
  tick(false, true, 0);
  assert.equal(car.boost, 0);
  assert.equal(car.nitro, 1);
  for (let i = 1; i < 60; i++) tick(false, true, 0);
  assert.ok(car.speed > initialSpeed + 4);
  for (let i = 60; i < 60 * defaults.cooldown - 1; i++) tick(true, false, .12);
  assert.ok(car.slide > .9);
  tick(false, true, 0);
  assert.equal(car.boost, 1);
  assert.equal(car.nitro, 0);
  tick(false, true, 0);
  assert.equal(car.nitro, 1);
});

test("all five design controls change the same measured race; catch-up helps only the trailing car", () => {
  const timed = options => simulate(raceLine, { catchup: 0, ...options }).run;
  assert.ok(timed({ bends: 0 }).player.finish < timed({ bends: 100 }).player.finish);
  assert.ok(timed({ drift: 100 }).player.finish < timed({ drift: 0 }).player.finish);
  assert.ok(timed({ cooldown: 2 }).player.finish < timed({ cooldown: 8 }).player.finish);
  const styles = ["calm", "bold", "smart"].map(rival => timed({ rival }).rival.finish);
  assert.equal(new Set(styles).size, 3);
  const unaided = timed({ rival: "calm" });
  const assisted = timed({ rival: "calm", catchup: 100 });
  assert.equal(assisted.player.finish, unaided.player.finish);
  assert.ok(assisted.rival.finish < unaided.rival.finish);
});
