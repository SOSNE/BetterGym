import {
  BUILTIN_WEIGHT_UNITS,
  PRESET_REFERENCE_UNITS,
  calculateSessionVolumeKg,
  findWeightUnit,
  formatWeightValue,
  fromKg,
  toKg,
  validateCustomUnitInput,
} from '@/lib/units/weightUnits';

describe('weightUnits', () => {
  it('converts lbs to canonical kg and back accurately', () => {
    const lbs = BUILTIN_WEIGHT_UNITS.find((u) => u.id === 'lbs')!;
    const kg = toKg(220.462262, lbs);
    expect(kg).toBeCloseTo(100, 3);
    expect(fromKg(100, lbs)).toBeCloseTo(220.462, 2);
  });

  it('converts canonical kg volume into reference unit counts (banana & car)', () => {
    const banana = PRESET_REFERENCE_UNITS.find((u) => u.id === 'banana')!;
    const car = PRESET_REFERENCE_UNITS.find((u) => u.id === 'car')!;

    expect(fromKg(1200, banana)).toBeCloseTo(10000, 5);
    expect(formatWeightValue(fromKg(1200, banana))).toBe('10000');

    expect(fromKg(700, car)).toBeCloseTo(0.5, 5);
    expect(formatWeightValue(fromKg(700, car))).toBe('0.5');
  });

  it('rejects negative weights and non-positive unit masses', () => {
    const kgUnit = BUILTIN_WEIGHT_UNITS[0];
    expect(() => toKg(-5, kgUnit)).toThrow();
    expect(() => fromKg(-1, kgUnit)).toThrow();
    expect(() => toKg(10, { id: 'bad', name: 'bad', massKg: 0 })).toThrow();

    expect(validateCustomUnitInput('  ', 1)).toEqual({ valid: false, reason: 'empty_name' });
    expect(validateCustomUnitInput('Brick', 0)).toEqual({ valid: false, reason: 'invalid_mass' });
    expect(validateCustomUnitInput('Brick', -2)).toEqual({ valid: false, reason: 'invalid_mass' });
    expect(validateCustomUnitInput(' Brick ', 2.5)).toEqual({
      valid: true,
      name: 'Brick',
      massKg: 2.5,
    });
  });

  it('calculates total session volume in canonical kg and falls back to kg on unknown unit', () => {
    const volume = calculateSessionVolumeKg({
      exercises: [
        {
          id: 'ex-1',
          name: 'Bench Press',
          bodyPart: 'chest',
          restSeconds: 90,
          sets: [
            { id: 's1', weightKg: 80, reps: 8, completed: true },
            { id: 's2', weightKg: 85, reps: 6, completed: false },
          ],
        },
      ],
    });
    expect(volume).toBe(80 * 8 + 85 * 6);
    expect(findWeightUnit('unknown-id').id).toBe('kg');
  });
});
