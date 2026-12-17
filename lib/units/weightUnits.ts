import type { WeightUnit, WorkoutSession } from '@/types/workout';

export const KG_PER_LB = 0.45359237;

export const BUILTIN_WEIGHT_UNITS: readonly WeightUnit[] = [
  { id: 'kg', name: 'kg', massKg: 1, isBuiltin: true },
  { id: 'lbs', name: 'lbs', massKg: KG_PER_LB, isBuiltin: true },
];

export const PRESET_REFERENCE_UNITS: readonly WeightUnit[] = [
  { id: 'banana', name: 'banana', massKg: 0.12, isPreset: true },
  { id: 'car', name: 'car', massKg: 1400, isPreset: true },
];

export function getAllWeightUnits(customUnits: readonly WeightUnit[] = []): WeightUnit[] {
  const seen = new Set<string>();
  const result: WeightUnit[] = [];

  for (const unit of [...BUILTIN_WEIGHT_UNITS, ...PRESET_REFERENCE_UNITS, ...customUnits]) {
    if (!seen.has(unit.id) && Number.isFinite(unit.massKg) && unit.massKg > 0 && unit.name.trim()) {
      seen.add(unit.id);
      result.push(unit);
    }
  }

  return result;
}

export function findWeightUnit(
  unitId: string,
  customUnits: readonly WeightUnit[] = []
): WeightUnit {
  const all = getAllWeightUnits(customUnits);
  return all.find((u) => u.id === unitId) ?? BUILTIN_WEIGHT_UNITS[0];
}

export function toKg(value: number, unit: WeightUnit): number {
  if (!Number.isFinite(value) || value < 0) {
    throw new Error('Weight value must be a non-negative finite number');
  }
  if (!Number.isFinite(unit.massKg) || unit.massKg <= 0) {
    throw new Error('Unit massKg must be a positive finite number');
  }
  return value * unit.massKg;
}

export function fromKg(kg: number, unit: WeightUnit): number {
  if (!Number.isFinite(kg) || kg < 0) {
    throw new Error('Canonical kg value must be a non-negative finite number');
  }
  if (!Number.isFinite(unit.massKg) || unit.massKg <= 0) {
    throw new Error('Unit massKg must be a positive finite number');
  }
  return kg / unit.massKg;
}

export function formatWeightValue(value: number): string {
  if (!Number.isFinite(value) || value < 0) {
    return '0';
  }
  const abs = Math.abs(value);
  const decimals = abs >= 100 ? 0 : abs >= 10 ? 1 : 2;
  return Number(value.toFixed(decimals)).toString();
}

export function calculateSessionVolumeKg(session: Pick<WorkoutSession, 'exercises'>): number {
  let total = 0;
  for (const exercise of session.exercises) {
    for (const set of exercise.sets) {
      if (Number.isFinite(set.weightKg) && set.weightKg >= 0 && Number.isFinite(set.reps) && set.reps > 0) {
        total += set.weightKg * set.reps;
      }
    }
  }
  return total;
}

export type CustomUnitValidationResult =
  | { valid: true; name: string; massKg: number }
  | { valid: false; reason: 'empty_name' | 'invalid_mass' };

export function validateCustomUnitInput(
  rawName: string,
  massKg: number
): CustomUnitValidationResult {
  const name = rawName.trim();
  if (!name) {
    return { valid: false, reason: 'empty_name' };
  }
  if (!Number.isFinite(massKg) || massKg <= 0) {
    return { valid: false, reason: 'invalid_mass' };
  }
  return { valid: true, name, massKg };
}
