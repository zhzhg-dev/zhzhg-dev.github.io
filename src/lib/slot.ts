// A tabletop slot car: the guide holds it to the rail. The player controls
// momentum. Going into a corner too fast makes the rear step out and costs time.
export type Pedal = "gas" | "brake" | "coast";
export const newLap = () => ({
  distance: 0, speed: 0, time: 0, slide: 0, sliding: false, slips: 0, complete: false,
});
export type Lap = ReturnType<typeof newLap>;
export const cornerLimit = (curvature: number) =>
  Math.min(17, Math.sqrt(10.6 / Math.max(Math.abs(curvature), .001)));

export function drive(lap: Lap, pedal: Pedal, curvature: number, length: number, dt: number) {
  if (lap.complete || dt <= 0) return;
  const limit = cornerLimit(curvature);
  const acceleration = pedal === "gas" ? 8.2 : pedal === "brake" ? -16 : -4.5;
  if (!lap.sliding && lap.speed > limit + 1.65 && Math.abs(curvature) > .04) {
    lap.sliding = true;
    lap.slips++;
  }
  if (lap.speed < limit - 1 || Math.abs(curvature) < .035) lap.sliding = false;
  lap.slide += ((lap.sliding ? Math.sign(curvature) : 0) - lap.slide) * Math.min(1, dt * 9);
  const v = Math.max(0, Math.min(17, lap.speed + (acceleration - (lap.sliding ? 22 : 0)) * dt));
  const step = (lap.speed + v) * dt / 2;
  if (lap.distance || v > 0) lap.time += dt * (step ? Math.min(1, (length - lap.distance) / step) : 1);
  lap.speed = v;
  lap.distance = Math.min(length, lap.distance + step);
  if (lap.distance >= length) {
    lap.complete = true;
    lap.speed = 0;
    lap.slide = 0;
    lap.sliding = false;
  }
}
