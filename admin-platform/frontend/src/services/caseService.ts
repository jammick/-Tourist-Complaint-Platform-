import type { ComplaintCase } from '../types/case';
import { INITIAL_MOCK_CASES } from './mockCases';

const STORAGE_KEY = 'haizhou_admin_cases_v1';

function cloneCases(cases: ComplaintCase[]): ComplaintCase[] {
  return JSON.parse(JSON.stringify(cases)) as ComplaintCase[];
}

export function loadStoredCases(): ComplaintCase[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return cloneCases(INITIAL_MOCK_CASES);
    const parsed = JSON.parse(raw) as ComplaintCase[];
    if (!Array.isArray(parsed) || parsed.length === 0) {
      return cloneCases(INITIAL_MOCK_CASES);
    }
    return parsed;
  } catch {
    return cloneCases(INITIAL_MOCK_CASES);
  }
}

export function saveStoredCases(cases: ComplaintCase[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cases));
  } catch {
    // Ignore storage quota errors in restricted environments
  }
}

export async function fetchCasesMock(delayMs = 180): Promise<ComplaintCase[]> {
  await new Promise((resolve) => window.setTimeout(resolve, delayMs));
  return loadStoredCases();
}

export async function resetCasesMock(delayMs = 200): Promise<ComplaintCase[]> {
  await new Promise((resolve) => window.setTimeout(resolve, delayMs));
  const fresh = cloneCases(INITIAL_MOCK_CASES);
  saveStoredCases(fresh);
  return fresh;
}
