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

// Keep rotation values small and clamp each sample before coalescing updates.
// Reversing direction at a stop must take effect on the very next tick.
export function turnDial(value: number, ticks: number, unit: number, count: boolean) {
  'worklet';
  const next = value + ticks * unit;
  if (!Number.isFinite(next)) return value;
  return count ? Math.max(2, Math.min(20, next)) : Math.max(-999999, Math.min(999999, next));
}

export function dialAngle(value: number, count: boolean) {
  'worklet';
  return count ? value * 12 - 16 : (value % 30) * 12;
}
