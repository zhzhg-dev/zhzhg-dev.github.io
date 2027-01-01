// Distances in metres, time in seconds. Only input samples advance this clock:
// a repeat run can use the same inputs without consulting the render loop.
export const STEP = 1 / 60;
export type Rules = {
  cooldown: number;
  drift: number;
  catchup: number;
  bends: number;
  rival: "calm" | "bold" | "smart";
};
export const defaults: Rules = { cooldown: 4, drift: 60, catchup: 35, bends: 50, rival: "smart" };

export type Driver = {
  distance: number;
  speed: number;
  boost: number;    // tank, 0..1
  cooling: number;  // seconds until the next launch
  nitro: number;    // seconds of thrust left
  slide: number;    // signed rear slip, -1..1
  finish: number;   // interpolated crossing time, 0 until finished
};
export type Run = { time: number; player: Driver; rival: Driver; done: boolean };

function driver(): Driver {
  return { distance: 0, speed: 0, boost: .35, cooling: 0, nitro: 0, slide: 0, finish: 0 };
}

export function newRun(): Run {
  return { time: 0, player: driver(), rival: driver(), done: false };
}

type Curvature = (distance: number) => number;
const unit = (n: number) => Math.min(1, Math.max(0, n));
const severity = (curve: number) => unit((Math.abs(curve) - .012) / .128);
const countdown = (timer: number) => timer <= STEP + 1e-9 ? 0 : timer - STEP;

function advance(car: Driver, time: number, length: number, rules: Rules,
  curve: number, gap: number, drift: boolean, boost: boolean, pace: number) {
  if (car.finish) return;
  const turn = severity(curve);
  car.nitro = countdown(car.nitro);
  car.cooling = countdown(car.cooling);
  if (!drift && boost && car.boost >= 1 && !car.cooling) {
    car.boost = 0;
    car.nitro = 1;
    car.cooling = rules.cooldown;
  }

  // Drift through the apex to fill the tank. Dragging the brake down
  // a straight costs speed, and firing nitro mid-bend wastes its thrust.
  const sliding = drift && !car.nitro;
  const grip = sliding ? unit(turn * 3) * unit(car.speed / 7) : 0;
  car.slide += (Math.sign(curve) * grip - car.slide) * .17;
  if (!car.nitro) {
    const charge = .065 + grip * (.25 + rules.drift * .009);
    car.boost = unit(car.boost + charge * STEP);
  }
  const cornerCost = turn * (3.4 + rules.bends * .009);
  const driftGain = sliding ? .65 * grip - 2.4 * (1 - grip) : 0;
  const burst = car.nitro ? 5.8 * (1 - .85 * turn) : 0;
  // Rubber-banding only helps the trailing car. No teleport or leader penalty.
  const tow = rules.catchup * .018 * unit(gap / 5);
  const target = 12.45 + pace - cornerCost + driftGain + burst + tow;
  const acceleration = car.nitro ? 17 : 8;
  const dv = Math.max(-12 * STEP, Math.min(acceleration * STEP, target - car.speed));
  const distance = (car.speed + dv / 2) * STEP;
  car.speed += dv;
  if (car.distance + distance >= length) {
    car.finish = time + STEP * (length - car.distance) / distance;
    car.distance = length;
    car.speed = car.nitro = car.slide = 0;
  } else car.distance += distance;
}

export function stepRun(run: Run, rules: Rules, length: number, curvature: Curvature,
  drift: boolean, boost: boolean): void {
  if (run.done) return;
  const { player, rival, time } = run;
  // Sample both cars before progression: the leader has no update-order bonus.
  const gap = rival.distance - player.distance;
  const k = curvature(rival.distance);
  const turn = severity(k);
  const bold = rules.rival === "bold", calm = rules.rival === "calm";
  const rivalDrift = !calm && turn > (bold ? .22 : .4);
  // The bold driver spends a charge immediately. The tactical driver
  // checks the run-out ahead and saves it until there's room to accelerate.
  const rivalBoost = !calm && rival.boost >= 1 && !rival.cooling &&
    (bold || (turn < .16 && severity(curvature(Math.min(length, rival.distance + 5))) < .25));
  advance(player, time, length, rules, curvature(player.distance), gap, drift, boost, 0);
  advance(rival, time, length, rules, k, -gap, rivalDrift && !rivalBoost, rivalBoost,
    calm ? -.4 : bold ? -.65 : -1.2);
  run.time += STEP;
  run.done = player.finish > 0 && rival.finish > 0;
}
