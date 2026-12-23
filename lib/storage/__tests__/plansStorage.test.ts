import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  PLANS_STORAGE_KEY,
  deletePlan,
  loadPlans,
  resetPlans,
  savePlan,
} from '../plansStorage';
import type { WorkoutPlan } from '@/types/workout';

const makePlan = (id: string, title: string): WorkoutPlan => ({
  id,
  title,
  createdAt: '2026-12-23T10:00:00.000Z',
  exercises: [{ id: `${id}-ex-1`, name: 'Bench Press', bodyPart: 'chest', restSeconds: 90 }],
});

describe('plansStorage', () => {
  beforeEach(async () => {
    await AsyncStorage.clear();
  });

  it('saves, updates in place, loads and deletes plans', async () => {
    expect(await loadPlans()).toEqual([]);

    const push = makePlan('p1', 'Push A');
    const pull = makePlan('p2', 'Pull A');
    await savePlan(push);
    await savePlan(pull);

    expect((await loadPlans()).map((p) => p.id)).toEqual(['p2', 'p1']);

    await savePlan({ ...push, title: 'Push B' });
    const updated = await loadPlans();
    expect(updated.map((p) => p.id)).toEqual(['p1', 'p2']);
    expect(updated[0].title).toBe('Push B');

    await deletePlan('p2');
    expect((await loadPlans()).map((p) => p.id)).toEqual(['p1']);

    await resetPlans();
    expect(await loadPlans()).toEqual([]);
  });

  it('drops invalid entries when reading corrupted storage', async () => {
    await AsyncStorage.setItem(
      PLANS_STORAGE_KEY,
      JSON.stringify([
        { id: 'bad', title: '   ', exercises: [] },
        { id: 'ok', title: 'Legs', group: '  PPL  ', exercises: [{ id: 'e1', name: 'Squat', bodyPart: 'unknown', restSeconds: -5 }] },
        { id: 'blank-group', title: 'Arms', group: '   ', exercises: [] },
      ])
    );

    const plans = await loadPlans();
    expect(plans).toHaveLength(2);
    expect(plans[0].group).toBe('PPL');
    expect(plans[0].exercises[0]).toEqual({
      id: 'e1',
      name: 'Squat',
      bodyPart: 'chest',
      restSeconds: 0,
    });
    expect(plans[1].group).toBeUndefined();
  });
});
