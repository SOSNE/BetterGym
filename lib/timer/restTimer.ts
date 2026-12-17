export interface RestTimer {
  endsAt: number;
  setId: string;
  exerciseId: string;
}

export const REST_OPTIONS_SECONDS = [0, 30, 60, 90, 120, 180] as const;

/** Returns null when the exercise has rest turned off (restSeconds <= 0). */
export function startRestTimer(
  restSeconds: number,
  setId: string,
  exerciseId: string,
  now: number
): RestTimer | null {
  return restSeconds > 0 ? { endsAt: now + restSeconds * 1000, setId, exerciseId } : null;
}

export function remainingSeconds(timer: RestTimer, now: number): number {
  return Math.max(0, Math.ceil((timer.endsAt - now) / 1000));
}

/** Shifts the end by deltaSeconds; returns null once nothing is left. */
export function adjustRestTimer(timer: RestTimer, deltaSeconds: number, now: number): RestTimer | null {
  const next = { ...timer, endsAt: timer.endsAt + deltaSeconds * 1000 };
  return remainingSeconds(next, now) > 0 ? next : null;
}

/** Un-ticking a set only stops the timer that this very set started. */
export function stopForSet(timer: RestTimer | null, setId: string): RestTimer | null {
  return timer?.setId === setId ? null : timer;
}

export function stopForExercise(timer: RestTimer | null, exerciseId: string): RestTimer | null {
  return timer?.exerciseId === exerciseId ? null : timer;
}

/** m:ss, or h:mm:ss from one hour up. */
export function formatClock(totalSeconds: number): string {
  const s = Math.max(0, Math.floor(totalSeconds));
  const h = Math.floor(s / 3600);
  const mm = Math.floor((s % 3600) / 60);
  const ss = String(s % 60).padStart(2, '0');
  return h > 0 ? `${h}:${String(mm).padStart(2, '0')}:${ss}` : `${mm}:${ss}`;
}
