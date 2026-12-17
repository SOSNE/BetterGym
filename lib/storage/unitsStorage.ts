import AsyncStorage from '@react-native-async-storage/async-storage';

import { findWeightUnit, validateCustomUnitInput } from '@/lib/units/weightUnits';
import type { WeightUnit, WeightUnitsState } from '@/types/workout';

export const WEIGHT_UNITS_STORAGE_KEY = 'bettergym:weight_units:v1';

export function getDefaultWeightUnitsState(): WeightUnitsState {
  return {
    selectedUnitId: 'kg',
    customUnits: [],
  };
}

function sanitizeCustomUnits(raw: unknown): WeightUnit[] {
  if (!Array.isArray(raw)) {
    return [];
  }
  const units: WeightUnit[] = [];
  for (const item of raw) {
    if (!item || typeof item !== 'object') continue;
    const record = item as Record<string, unknown>;
    if (
      typeof record.id === 'string' &&
      record.id.trim() &&
      typeof record.name === 'string' &&
      record.name.trim() &&
      typeof record.massKg === 'number' &&
      Number.isFinite(record.massKg) &&
      record.massKg > 0
    ) {
      units.push({
        id: record.id,
        name: record.name.trim(),
        massKg: record.massKg,
      });
    }
  }
  return units;
}

function sanitizeState(raw: unknown): WeightUnitsState {
  const defaults = getDefaultWeightUnitsState();
  if (!raw || typeof raw !== 'object') {
    return defaults;
  }
  const record = raw as Record<string, unknown>;
  const customUnits = sanitizeCustomUnits(record.customUnits);
  const selectedId =
    typeof record.selectedUnitId === 'string'
      ? findWeightUnit(record.selectedUnitId, customUnits).id
      : defaults.selectedUnitId;

  return {
    selectedUnitId: selectedId,
    customUnits,
  };
}

let pendingWrite: Promise<void> = Promise.resolve();

async function readStateRaw(): Promise<WeightUnitsState> {
  try {
    const raw = await AsyncStorage.getItem(WEIGHT_UNITS_STORAGE_KEY);
    if (!raw) {
      return getDefaultWeightUnitsState();
    }
    return sanitizeState(JSON.parse(raw));
  } catch {
    return getDefaultWeightUnitsState();
  }
}

async function persistState(next: WeightUnitsState): Promise<void> {
  try {
    await AsyncStorage.setItem(WEIGHT_UNITS_STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Keep offline UI responsive if device storage write fails temporarily.
  }
}

function enqueue<T>(fn: () => Promise<T>): Promise<T> {
  const result = pendingWrite.then(fn, fn);
  pendingWrite = result.then(
    () => undefined,
    () => undefined
  );
  return result;
}

export async function loadWeightUnitsState(): Promise<WeightUnitsState> {
  await pendingWrite;
  return readStateRaw();
}

export async function setSelectedWeightUnit(unitId: string): Promise<WeightUnitsState> {
  return enqueue(async () => {
    const current = await readStateRaw();
    const resolved = findWeightUnit(unitId, current.customUnits);
    const next: WeightUnitsState = {
      ...current,
      selectedUnitId: resolved.id,
    };
    await persistState(next);
    return next;
  });
}

export async function addCustomWeightUnit(
  rawName: string,
  massKg: number
): Promise<WeightUnitsState> {
  const check = validateCustomUnitInput(rawName, massKg);
  if (!check.valid) {
    throw new Error(check.reason);
  }

  return enqueue(async () => {
    const current = await readStateRaw();
    const newUnit: WeightUnit = {
      id: `custom-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name: check.name,
      massKg: check.massKg,
    };
    const next: WeightUnitsState = {
      selectedUnitId: current.selectedUnitId,
      customUnits: [...current.customUnits, newUnit],
    };
    await persistState(next);
    return next;
  });
}

export async function removeCustomWeightUnit(unitId: string): Promise<WeightUnitsState> {
  return enqueue(async () => {
    const current = await readStateRaw();
    const customUnits = current.customUnits.filter((u) => u.id !== unitId);
    const selectedUnitId =
      current.selectedUnitId === unitId ? 'kg' : findWeightUnit(current.selectedUnitId, customUnits).id;
    const next: WeightUnitsState = {
      selectedUnitId,
      customUnits,
    };
    await persistState(next);
    return next;
  });
}

export async function resetWeightUnitsState(): Promise<WeightUnitsState> {
  return enqueue(async () => {
    const defaults = getDefaultWeightUnitsState();
    try {
      await AsyncStorage.removeItem(WEIGHT_UNITS_STORAGE_KEY);
    } catch {
      // Ignore storage removal errors.
    }
    return defaults;
  });
}
