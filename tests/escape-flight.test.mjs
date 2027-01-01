import test from "node:test";
import assert from "node:assert/strict";
import { resolve } from "node:path";
import { Raycaster, Vector3 } from "three";
import { loadSource, repository } from "./support/source-harness.mjs";

const { escapeSet, flightPoint, PORTAL, JUMP, LAND, INTRO } =
  loadSource(resolve(repository, "src/lib/escapeSet.ts"));
const { cornerRoute } = loadSource(resolve(repository, "src/lib/cornerWorld.ts"));

test("one continuous forward path crosses the monitor, launches, lands and stops", () => {
  assert.ok(0 < PORTAL && PORTAL < JUMP && JUMP < LAND && LAND < INTRO);
  let previous = flightPoint(0);
  assert.ok(previous.z < 0);
  for (let frame = 1; frame <= Math.ceil(INTRO * 120); frame++) {
    const p = flightPoint(Math.min(frame / 120, INTRO));
    assert.ok(p.z > previous.z && p.y >= 0, "the car never reverses or sinks through the floor");
    assert.ok(p.distanceTo(previous) < .2, "no cut between positions at 120 Hz");
    previous = p;
  }
  for (const time of [PORTAL, JUMP, LAND, INTRO]) {
    assert.ok(flightPoint(time - 1e-6).distanceTo(flightPoint(time + 1e-6)) < .00005);
  }
  assert.ok(flightPoint(INTRO + 1).equals(previous));
});

test("the car passes through an open mesh aperture and runs on real road surfaces", () => {
  const set = escapeSet("gold");
  set.updateMatrixWorld();
  const portal = flightPoint(PORTAL);
  assert.equal(portal.z, 0);
  const across = (x, y) => new Raycaster(portal.clone().add(new Vector3(x, y, -1)),
    new Vector3(0, 0, 1), 0, 2).intersectObject(set);
  // Probe a little wider and taller than the 1.64 x 1.34 m car.
  for (const x of [-.85, 0, .85]) {
    for (const y of [.1, .7, 1.4]) assert.equal(across(x, y).length, 0);
  }
  for (const side of [-1, 1]) assert.ok(across(side * 8.25, .7).length > 0);
  for (const time of [0, PORTAL, (PORTAL + JUMP) / 2, JUMP - .05, LAND, INTRO]) {
    const origin = flightPoint(time).add(new Vector3(0, 2, 0));
    const [hit] = new Raycaster(origin, new Vector3(0, -1, 0), 0, 2.1).intersectObject(set);
    assert.ok(hit && Math.abs(hit.distance - 2) < .025, "tyres meet the deck or a painted line");
  }
});

test("the jump clears the lip and falls under constant gravity to the landing strip", () => {
  const points = Array.from({ length: 9 }, (_, i) => flightPoint(JUMP + (LAND - JUMP) * i / 8));
  assert.ok(points[1].y > points[0].y);
  assert.equal(points.at(-1).y, 0);
  const drop = points[0].y - 2 * points[1].y + points[2].y;
  assert.ok(drop < 0);
  for (let i = 1; i < points.length - 1; i++) {
    const change = points[i - 1].clone().add(points[i + 1]).addScaledVector(points[i], -2);
    assert.ok(change.distanceTo(new Vector3(0, drop, 0)) < 1e-9);
    assert.ok(points[i].y > 0);
  }
});

test("braking blends into the player lane without a position or heading cut on any layout", () => {
  const stop = flightPoint(INTRO);
  const approach = stop.clone().sub(flightPoint(INTRO - .01));
  assert.ok(approach.length() < .001);
  for (const bends of [0, 50, 100]) {
    const { sample } = cornerRoute(bends);
    const { p, dir } = sample(0);
    const lane = new Vector3(-dir.z, 0, dir.x).multiplyScalar(1.25);
    assert.ok(stop.distanceTo(p.add(lane)) < 1e-9);
    assert.ok(approach.clone().normalize().dot(dir) > .9999);
    const touchdown = flightPoint(LAND);
    const back = touchdown.distanceTo(stop);
    assert.ok(touchdown.distanceTo(sample(-back).p.add(lane)) < 1e-9);
  }
});
