// A small, deterministic cornering demo. This is not a trained racing policy.
const clamp = (n: number, max = 1) => Math.min(max, Math.max(0, n));
const frequency = 2.56 * Math.PI;
const amplitude = (bend: number) => .04 + .004 * clamp(bend, 100);
export const APEX = 1 / 3;

/** Normalised board coordinates: 0 is the top, 1 the bottom. */
export function curveHeight(x: number, bend: number) {
  return .5 - amplitude(bend) * Math.cos(frequency * (x - APEX));
}

// Sample the same path drawn on the board at a virtual scale of 18 m × 7 m.
// Speeds are in m/s; acceleration and braking limits are in m/s².
const steps = 120;
const length = 18, height = 7;
const topSpeed = 12, cornerGrip = 7, brake = 6, acceleration = 4;

function plan(bend: number) {
  const offset = height * amplitude(bend);
  const wave = frequency / length;
  const speeds: number[] = [];
  const distances: number[] = [];
  for (let i = 0; i <= steps; i++) {
    const x = i / steps;
    const angle = frequency * (x - APEX);
    const slope = offset * wave * Math.sin(angle);
    const curvature = Math.abs(offset * wave ** 2 * Math.cos(angle)) / (1 + slope ** 2) ** 1.5;
    // Lateral acceleration is speed² × curvature.
    speeds.push(curvature ? Math.min(topSpeed, Math.sqrt(cornerGrip / curvature)) : topSpeed);
    if (i) {
      const dy = height * (curveHeight(x, bend) - curveHeight((i - 1) / steps, bend));
      distances.push(Math.hypot(length / steps, dy));
    }
  }

  // Plan backwards to brake before a bend, then forwards to limit acceleration.
  for (let i = steps - 1; i >= 0; i--) {
    speeds[i] = Math.min(speeds[i], Math.sqrt(speeds[i + 1] ** 2 + 2 * brake * distances[i]));
  }
  const times = [0];
  for (let i = 1; i <= steps; i++) {
    const distance = distances[i - 1];
    speeds[i] = Math.min(speeds[i], Math.sqrt(speeds[i - 1] ** 2 + 2 * acceleration * distance));
    times.push(times[i - 1] + 2000 * distance / (speeds[i - 1] + speeds[i]));
  }
  return { times, speed: Math.round(Math.min(...speeds) * 3.6), duration: times[steps] };
}

// Only 101 possible tracks; don't solve the dynamics again on each animation frame.
const plans = new Map<number, ReturnType<typeof plan>>();
function getPlan(bend: number) {
  const key = clamp(Math.round(bend), 100);
  if (!plans.has(key)) plans.set(key, plan(key));
  return plans.get(key)!;
}

/** Duration in milliseconds and the slowest corner speed in km/h. */
export function simulateTurn(bend: number) {
  const { duration, speed } = getPlan(bend);
  return { duration, speed };
}

/** Translate an elapsed time fraction into the horizontal position on the board. */
export function progressAt(t: number, bend: number) {
  if (t <= 0 || t >= 1) return clamp(t);
  const { duration, times } = getPlan(bend);
  const elapsed = duration * t;
  const i = times.findIndex(time => time >= elapsed);
  return (i - 1 + (elapsed - times[i - 1]) / (times[i] - times[i - 1])) / steps;
}
