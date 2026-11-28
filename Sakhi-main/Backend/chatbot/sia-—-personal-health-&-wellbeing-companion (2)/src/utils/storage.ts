import type {
  CycleLogEntry,
  MedicalReportAnalysis,
  SavedMemoryItem,
  SiaSettings,
  VisitPrepItem,
  WearableRecord,
  WearableSummaryState,
} from '../types/sia';

export interface PersistedSiaState {
  settings: SiaSettings;
  savedMemories: SavedMemoryItem[];
  cycleLogs: CycleLogEntry[];
  wearable: WearableSummaryState;
  reports: MedicalReportAnalysis[];
  visitPrepItems: VisitPrepItem[];
}

const STORAGE_KEY = 'sia_wellbeing_state_v1';

export const DEFAULT_SETTINGS: SiaSettings = {
  sessionPreference: 'ask',
  languagePreference: 'auto',
  stylePreference: 'balanced',
  personaPreference: 'auto',
  isAdultConfirmed: false,
  allowLightPlayfulness: true,
  inAppPromptsEnabled: false,
  memoryPermissions: {
    cycleDates: true,
    symptomsAndNotes: true,
    healthProfile: true,
    wellbeingAndSleep: true,
    wearablePatterns: false,
  },
  countryOrRegion: '',
};

export const SAMPLE_WEARABLE_RECORDS: WearableRecord[] = [
  { date: '2026-11-13', sleepHours: 7.4, restingHr: 64, steps: 7200 },
  { date: '2026-11-14', sleepHours: 7.1, restingHr: 65, steps: 6800 },
  { date: '2026-11-15', sleepHours: 6.1, restingHr: 68, steps: 5400 },
  { date: '2026-11-16', sleepHours: 5.8, restingHr: 69, steps: 4900 },
  { date: '2026-11-17', sleepHours: 6.0, restingHr: 69, steps: 5100 },
  { date: '2026-11-18', sleepHours: 6.4, restingHr: 67, steps: 6200 },
  { date: '2026-11-19', sleepHours: 5.9, restingHr: 70, steps: 4100 },
  { date: '2026-11-20', sleepHours: 6.2, restingHr: 68, steps: 4500 },
  { date: '2026-11-21', sleepHours: 6.8, restingHr: 66, steps: 6100 },
  { date: '2026-11-22', sleepHours: 7.3, restingHr: 64, steps: 7500 },
  { date: '2026-11-23', sleepHours: 6.0, restingHr: 67, steps: 5800 },
  { date: '2026-11-24', sleepHours: 5.7, restingHr: 68, steps: 5000 },
  { date: '2026-11-25', sleepHours: 6.9, restingHr: 65, steps: 6900 },
  { date: '2026-11-26', sleepHours: 7.2, restingHr: 64, steps: 7100 },
];

const INITIAL_MEMORIES: SavedMemoryItem[] = [
  {
    id: 'mem-seed-1',
    category: 'cycleDates',
    label: 'Cycle baseline note',
    value: 'Cycles have varied between 28 and 33 days over recent months.',
    savedAt: '2026-11-12',
    confirmedByUser: true,
  },
  {
    id: 'mem-seed-2',
    category: 'healthProfile',
    label: 'Communication preference',
    value: 'Prefers calm, plain-language explanations with practical next steps.',
    savedAt: '2026-11-14',
    confirmedByUser: true,
  },
];

const INITIAL_CYCLE_LOGS: CycleLogEntry[] = [
  {
    id: 'log-seed-1',
    date: '2026-10-19',
    flow: 'Medium',
    symptoms: ['Cramps', 'Fatigue'],
    sleepHours: 6.2,
    mood: 'Tired',
    note: 'First day of October period',
  },
  {
    id: 'log-seed-2',
    date: '2026-11-19',
    flow: 'Medium',
    symptoms: ['Cramps', 'Bloating'],
    sleepHours: 5.9,
    mood: 'Low energy',
    note: 'Period started after a busy work week',
  },
  {
    id: 'log-seed-3',
    date: '2026-11-20',
    flow: 'Light',
    symptoms: ['Fatigue'],
    sleepHours: 6.2,
    mood: 'Calm',
    note: 'Lighter flow on day 2',
  },
  {
    id: 'log-seed-4',
    date: '2026-11-24',
    flow: 'None',
    symptoms: ['Fatigue', 'Headache'],
    sleepHours: 5.7,
    mood: 'Stressed',
    note: 'Short night of sleep before early meeting',
  },
];

const INITIAL_VISIT_PREP: VisitPrepItem[] = [
  {
    id: 'vp-seed-1',
    type: 'question',
    text: 'My cycle intervals have varied between 28 and 33 days — is there anything helpful for me to track before my next checkup?',
    createdAt: '2026-11-24',
    sourceLabel: 'Cycle & Logs',
  },
];

export function createInitialPersistedState(): PersistedSiaState {
  return {
    settings: { ...DEFAULT_SETTINGS, memoryPermissions: { ...DEFAULT_SETTINGS.memoryPermissions } },
    savedMemories: [...INITIAL_MEMORIES],
    cycleLogs: [...INITIAL_CYCLE_LOGS],
    wearable: {
      connected: false,
      sourceName: 'Not connected',
      dateRange: '',
      approvedFields: { sleep: false, restingHr: false, steps: false },
      records: [],
    },
    reports: [],
    visitPrepItems: [...INITIAL_VISIT_PREP],
  };
}

export function loadPersistedState(): PersistedSiaState {
  const fallback = createInitialPersistedState();
  if (typeof window === 'undefined') return fallback;

  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Partial<PersistedSiaState>;

    return {
      settings: {
        ...DEFAULT_SETTINGS,
        ...(parsed.settings ?? {}),
        memoryPermissions: {
          ...DEFAULT_SETTINGS.memoryPermissions,
          ...(parsed.settings?.memoryPermissions ?? {}),
        },
      },
      savedMemories: Array.isArray(parsed.savedMemories)
        ? parsed.savedMemories
        : fallback.savedMemories,
      cycleLogs: Array.isArray(parsed.cycleLogs)
        ? parsed.cycleLogs
        : fallback.cycleLogs,
      wearable: parsed.wearable ?? fallback.wearable,
      reports: Array.isArray(parsed.reports) ? parsed.reports : [],
      visitPrepItems: Array.isArray(parsed.visitPrepItems)
        ? parsed.visitPrepItems
        : fallback.visitPrepItems,
    };
  } catch {
    return fallback;
  }
}

export function savePersistedState(state: PersistedSiaState): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota errors cleanly
  }
}

export function clearAllPersistedState(): PersistedSiaState {
  const fresh = createInitialPersistedState();
  fresh.savedMemories = [];
  if (typeof window !== 'undefined') {
    try {
      const current = loadPersistedState();
      const updated: PersistedSiaState = {
        ...current,
        savedMemories: [],
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
      return updated;
    } catch {
      return fresh;
    }
  }
  return fresh;
}
