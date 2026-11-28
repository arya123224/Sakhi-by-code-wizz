import type {
  CurrentChatSummary,
  CycleLogEntry,
  CyclePatternObservation,
  MemoryCategory,
  SavedMemoryItem,
  SessionContextMode,
  UrgentSafetyInfo,
  VisitPrepItem,
  WearableRecord,
  WearableSummaryState,
} from '../types/sia';
import { routePersona } from './personaRouter';

const BLEEDING_FLOWS = new Set<CycleLogEntry['flow']>(['Light', 'Medium', 'Heavy']);

function daysBetweenIso(earlierIso: string, laterIso: string): number {
  const start = new Date(`${earlierIso}T00:00:00Z`).getTime();
  const end = new Date(`${laterIso}T00:00:00Z`).getTime();
  return Math.round((end - start) / (1000 * 60 * 60 * 24));
}

export function analyzeCycleAndPatterns(
  logs: CycleLogEntry[],
  wearable: WearableSummaryState | null,
  todayIso: string
): CyclePatternObservation {
  const sortedAsc = [...logs].sort((a, b) => a.date.localeCompare(b.date));
  const bleedingDays = sortedAsc.filter((l) => BLEEDING_FLOWS.has(l.flow));

  // Identify cycle start dates (bleeding day with > 7 days gap from previous bleeding day)
  const periodStarts: string[] = [];
  for (const entry of bleedingDays) {
    const prev = periodStarts[periodStarts.length - 1];
    if (!prev || daysBetweenIso(prev, entry.date) > 7) {
      periodStarts.push(entry.date);
    }
  }

  const lastPeriodStart = periodStarts.length > 0 ? periodStarts[periodStarts.length - 1] : null;
  const currentCycleDay = lastPeriodStart
    ? Math.max(1, daysBetweenIso(lastPeriodStart, todayIso) + 1)
    : null;

  let observedCycleRangeDays: { min: number; max: number } | null = null;
  if (periodStarts.length >= 2) {
    const intervals: number[] = [];
    for (let i = 1; i < periodStarts.length; i++) {
      const diff = daysBetweenIso(periodStarts[i - 1], periodStarts[i]);
      if (diff >= 15 && diff <= 90) {
        intervals.push(diff);
      }
    }
    if (intervals.length > 0) {
      observedCycleRangeDays = {
        min: Math.min(...intervals),
        max: Math.max(...intervals),
      };
    }
  }

  // Pattern correlation across logged sleep/symptoms and optional approved wearable data
  const lowSleepLogs = logs.filter((l) => l.sleepHours !== null && l.sleepHours < 6.5);
  const lowSleepWearable =
    wearable && wearable.connected && wearable.approvedFields.sleep
      ? wearable.records.filter((r) => r.sleepHours !== null && r.sleepHours < 6.5)
      : [];

  const totalLowSleepDays = Math.max(lowSleepLogs.length, lowSleepWearable.length);
  const symptomDates = new Set(
    logs
      .filter((l) =>
        l.symptoms.some((s) =>
          ['Fatigue', 'Mood shift', 'Headache', 'Sleep disruption'].includes(s)
        )
      )
      .map((l) => l.date)
  );

  const overlapCount = lowSleepLogs.filter((l) => symptomDates.has(l.date)).length +
    lowSleepWearable.filter((r) => symptomDates.has(r.date)).length;

  let patternStatement: string | null = null;
  if (totalLowSleepDays > 0 && overlapCount > 0) {
    patternStatement = `You logged shorter sleep (under 6.5 hrs) on ${totalLowSleepDays} ${
      totalLowSleepDays === 1 ? 'day' : 'days'
    }, and ${overlapCount} of those overlapped with fatigue, headache, or mood changes. That timing could be related, though correlation alone does not prove a cause.`;
  } else if (logs.length >= 3) {
    const symptomCount = logs.filter((l) => l.symptoms.length > 0).length;
    patternStatement = `Across ${logs.length} logged days, symptoms were noted on ${symptomCount} ${
      symptomCount === 1 ? 'day' : 'days'
    }. Continuing brief notes can help spot trends to discuss with a clinician if needed.`;
  }

  return {
    currentCycleDay,
    lastPeriodStart,
    observedCycleRangeDays,
    patternStatement,
  };
}

export function detectUrgentSafetyKeywords(text: string): UrgentSafetyInfo | null {
  const decision = routePersona({ message: text });
  return decision.urgentSafety;
}

export function buildPermittedContextPayload(params: {
  sessionContextMode: SessionContextMode;
  currentChatSummary: CurrentChatSummary;
  savedMemories: SavedMemoryItem[];
  memoryPermissions: Record<MemoryCategory, boolean>;
  cycleLogs: CycleLogEntry[];
  wearable: WearableSummaryState;
}): {
  sessionContextMode: SessionContextMode;
  currentChatSummary: CurrentChatSummary;
  approvedMemories: Array<{ category: MemoryCategory; label: string; value: string }>;
  cycleSummary: string | null;
  wearableSummary: string | null;
} {
  const {
    sessionContextMode,
    currentChatSummary,
    savedMemories,
    memoryPermissions,
    cycleLogs,
    wearable,
  } = params;

  if (sessionContextMode !== 'saved') {
    return {
      sessionContextMode,
      currentChatSummary,
      approvedMemories: [],
      cycleSummary: null,
      wearableSummary: null,
    };
  }

  const approvedMemories = savedMemories
    .filter((m) => m.confirmedByUser && memoryPermissions[m.category])
    .map((m) => ({ category: m.category, label: m.label, value: m.value }));

  let cycleSummary: string | null = null;
  if (
    (memoryPermissions.cycleDates || memoryPermissions.symptomsAndNotes) &&
    cycleLogs.length > 0
  ) {
    const recent = [...cycleLogs]
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 7)
      .map((l) => {
        const parts = [`${l.date}: flow=${l.flow}`];
        if (memoryPermissions.symptomsAndNotes && l.symptoms.length > 0) {
          parts.push(`symptoms=[${l.symptoms.join(', ')}]`);
        }
        if (memoryPermissions.wellbeingAndSleep && l.sleepHours !== null) {
          parts.push(`sleep=${l.sleepHours}h`);
        }
        return parts.join(', ');
      });
    cycleSummary = recent.join(' | ');
  }

  let wearableSummary: string | null = null;
  if (
    memoryPermissions.wearablePatterns &&
    wearable.connected &&
    wearable.records.length > 0
  ) {
    const sleepVals = wearable.approvedFields.sleep
      ? wearable.records.map((r) => r.sleepHours).filter((v): v is number => v !== null)
      : [];
    const hrVals = wearable.approvedFields.restingHr
      ? wearable.records.map((r) => r.restingHr).filter((v): v is number => v !== null)
      : [];
    const parts: string[] = [`Source: ${wearable.sourceName} (${wearable.dateRange})`];
    if (sleepVals.length > 0) {
      const avgSleep = (sleepVals.reduce((a, b) => a + b, 0) / sleepVals.length).toFixed(1);
      parts.push(`Avg sleep: ${avgSleep}h across ${sleepVals.length} nights`);
    }
    if (hrVals.length > 0) {
      const avgHr = Math.round(hrVals.reduce((a, b) => a + b, 0) / hrVals.length);
      parts.push(`Avg resting HR: ${avgHr} bpm`);
    }
    wearableSummary = parts.join(' | ');
  }

  return {
    sessionContextMode,
    currentChatSummary,
    approvedMemories,
    cycleSummary,
    wearableSummary,
  };
}

export function formatVisitPrepExport(
  visitPrepItems: VisitPrepItem[],
  cycleLogs: CycleLogEntry[],
  includeCycleNotes: boolean
): string {
  const lines: string[] = ['CLINICIAN VISIT PREPARATION SUMMARY', ''];

  if (visitPrepItems.length > 0) {
    lines.push('Questions & notes to discuss:');
    visitPrepItems.forEach((item, idx) => {
      lines.push(`${idx + 1}. ${item.text} (${item.sourceLabel}, ${item.createdAt})`);
    });
    lines.push('');
  } else {
    lines.push('No questions added yet.');
    lines.push('');
  }

  if (includeCycleNotes && cycleLogs.length > 0) {
    lines.push('Recent self-logged observations:');
    [...cycleLogs]
      .sort((a, b) => b.date.localeCompare(a.date))
      .slice(0, 10)
      .forEach((entry) => {
        const sym = entry.symptoms.length > 0 ? entry.symptoms.join(', ') : 'none';
        const sleep = entry.sleepHours !== null ? `${entry.sleepHours}h sleep` : 'sleep not noted';
        lines.push(`- ${entry.date}: Flow ${entry.flow}, Symptoms: ${sym}, ${sleep}`);
      });
  }

  return lines.join('\n').trim();
}

export function parseWearableCsv(csvText: string): {
  records: WearableRecord[];
  error: string | null;
} {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length < 2) {
    return { records: [], error: 'CSV must include a header row and at least one data row.' };
  }

  const headers = lines[0].split(',').map((h) => h.trim().toLowerCase());
  const dateIdx = headers.indexOf('date');
  const sleepIdx = headers.findIndex((h) => h === 'sleephours' || h === 'sleep_hours' || h === 'sleep');
  const hrIdx = headers.findIndex((h) => h === 'restinghr' || h === 'resting_hr' || h === 'hr');
  const stepsIdx = headers.indexOf('steps');

  if (dateIdx === -1) {
    return { records: [], error: 'CSV must contain a "date" column (YYYY-MM-DD).' };
  }

  const records: WearableRecord[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split(',').map((c) => c.trim());
    const dateVal = cols[dateIdx] ?? '';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(dateVal)) continue;

    const parseNum = (idx: number): number | null => {
      if (idx === -1 || !cols[idx]) return null;
      const n = Number(cols[idx]);
      return Number.isFinite(n) ? n : null;
    };

    records.push({
      date: dateVal,
      sleepHours: parseNum(sleepIdx),
      restingHr: parseNum(hrIdx),
      steps: parseNum(stepsIdx),
    });
  }

  if (records.length === 0) {
    return {
      records: [],
      error: 'No valid rows with YYYY-MM-DD dates were found in this CSV.',
    };
  }

  records.sort((a, b) => a.date.localeCompare(b.date));
  return { records, error: null };
}
