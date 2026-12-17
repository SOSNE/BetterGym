import React, { createContext, useContext, useMemo, useState } from 'react';

interface ActiveWorkoutValue {
  /** True while a workout is in progress (even when the screen is collapsed). */
  active: boolean;
  title: string;
  setWorkout: (workout: { active: boolean; title: string }) => void;
}

const ActiveWorkoutContext = createContext<ActiveWorkoutValue>({
  active: false,
  title: '',
  setWorkout: () => {},
});

export function ActiveWorkoutProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState({ active: false, title: '' });
  const value = useMemo(() => ({ ...state, setWorkout: setState }), [state]);
  return <ActiveWorkoutContext.Provider value={value}>{children}</ActiveWorkoutContext.Provider>;
}

export const useActiveWorkout = () => useContext(ActiveWorkoutContext);
