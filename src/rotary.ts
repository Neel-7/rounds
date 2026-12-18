export function detents(
  previous: number,
  current: number,
  remainder: number,
  elapsed: number,
  accelerate: boolean,
) {
  'worklet';
  const delta = Math.atan2(Math.sin(current - previous), Math.cos(current - previous));
  const speed = Math.abs(delta) / Math.max(elapsed, 8);
  const multiplier = accelerate && speed > 0.012 ? 2 : 1;
  const steps = remainder + (delta * multiplier) / (Math.PI / 15);
  const ticks = Math.trunc(steps);
  return { ticks, remainder: steps - ticks };
}
