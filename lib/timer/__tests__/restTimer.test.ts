import {
  adjustRestTimer,
  formatClock,
  remainingSeconds,
  startRestTimer,
  stopForExercise,
  stopForSet,
} from '@/lib/timer/restTimer';

describe('restTimer', () => {
  it('does not start when rest is off', () => {
    expect(startRestTimer(0, 's1', 'e1', 0)).toBeNull();
  });

  it('counts down from the full rest and restarts from scratch on a new start', () => {
    const first = startRestTimer(90, 's1', 'e1', 1000)!;
    expect(remainingSeconds(first, 1000)).toBe(90);
    expect(remainingSeconds(first, 31000)).toBe(60);
    const second = startRestTimer(90, 's2', 'e1', 31000)!;
    expect(remainingSeconds(second, 31000)).toBe(90);
  });

  it('adjusts by 15 s and ends when nothing is left', () => {
    const timer = startRestTimer(30, 's1', 'e1', 0)!;
    expect(remainingSeconds(adjustRestTimer(timer, 15, 0)!, 0)).toBe(45);
    expect(adjustRestTimer(timer, -30, 0)).toBeNull();
  });

  it('only stops for the set or exercise that owns the timer', () => {
    const timer = startRestTimer(30, 's1', 'e1', 0)!;
    expect(stopForSet(timer, 's2')).toBe(timer);
    expect(stopForSet(timer, 's1')).toBeNull();
    expect(stopForExercise(timer, 'e2')).toBe(timer);
    expect(stopForExercise(timer, 'e1')).toBeNull();
  });

  it('formats clocks', () => {
    expect(formatClock(90)).toBe('1:30');
    expect(formatClock(3725)).toBe('1:02:05');
  });
});
