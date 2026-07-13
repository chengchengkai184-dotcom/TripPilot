import type { BudgetInput, PresetName, StoredBudgetState } from '../types/budget'
import { DEFAULT_BUDGET_INPUT, DEFAULT_PRESET_NAME } from './budget'

const STORAGE_KEY = 'trippilot-budget-input'
const SCHEMA_VERSION = 3

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null
}

function toStringValue(value: unknown, fallback: string) {
  return typeof value === 'string' ? value : fallback
}

function toPresetName(value: unknown): PresetName | null {
  if (
    value === '穷游' ||
    value === '标准' ||
    value === '舒适' ||
    value === '豪华'
  ) {
    return value
  }

  return null
}

function mergeBudgetInput(value: unknown): BudgetInput {
  if (!isRecord(value)) {
    return DEFAULT_BUDGET_INPUT
  }

  return {
    days: toStringValue(value.days, DEFAULT_BUDGET_INPUT.days),
    hotelCost: toStringValue(value.hotelCost, DEFAULT_BUDGET_INPUT.hotelCost),
    foodCost: toStringValue(value.foodCost, DEFAULT_BUDGET_INPUT.foodCost),
    flightCost: toStringValue(value.flightCost, DEFAULT_BUDGET_INPUT.flightCost),
    otherCost: toStringValue(value.otherCost, DEFAULT_BUDGET_INPUT.otherCost),
    budgetLimit: toStringValue(
      value.budgetLimit,
      DEFAULT_BUDGET_INPUT.budgetLimit,
    ),
  }
}

export function loadBudgetState(): StoredBudgetState {
  const savedValue = localStorage.getItem(STORAGE_KEY)

  if (savedValue === null) {
    return {
      schemaVersion: SCHEMA_VERSION,
      input: DEFAULT_BUDGET_INPUT,
      selectedPresetName: DEFAULT_PRESET_NAME,
      isManuallyAdjusted: false,
    }
  }

  try {
    const parsedValue: unknown = JSON.parse(savedValue)

    if (
      isRecord(parsedValue) &&
      parsedValue.schemaVersion === SCHEMA_VERSION &&
      isRecord(parsedValue.input)
    ) {
      return {
        schemaVersion: SCHEMA_VERSION,
        input: mergeBudgetInput(parsedValue.input),
        selectedPresetName: toPresetName(parsedValue.selectedPresetName),
        isManuallyAdjusted: parsedValue.isManuallyAdjusted === true,
      }
    }

    if (isRecord(parsedValue) && isRecord(parsedValue.input)) {
      return {
        schemaVersion: SCHEMA_VERSION,
        input: mergeBudgetInput(parsedValue.input),
        selectedPresetName: toPresetName(parsedValue.selectedPresetName),
        isManuallyAdjusted: false,
      }
    }

    return {
      schemaVersion: SCHEMA_VERSION,
      input: mergeBudgetInput(parsedValue),
      selectedPresetName: null,
      isManuallyAdjusted: false,
    }
  } catch {
    return {
      schemaVersion: SCHEMA_VERSION,
      input: DEFAULT_BUDGET_INPUT,
      selectedPresetName: DEFAULT_PRESET_NAME,
      isManuallyAdjusted: false,
    }
  }
}

export function saveBudgetState(
  input: BudgetInput,
  selectedPresetName: PresetName | null,
  isManuallyAdjusted: boolean,
) {
  const nextValue: StoredBudgetState = {
    schemaVersion: SCHEMA_VERSION,
    input,
    selectedPresetName,
    isManuallyAdjusted,
  }

  localStorage.setItem(STORAGE_KEY, JSON.stringify(nextValue))
}

export function clearStorage() {
  localStorage.removeItem(STORAGE_KEY)
}
