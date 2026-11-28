import React, { useMemo, useRef, useState } from 'react';
import { Activity, MessageSquare, Plus, Trash2, Upload } from 'lucide-react';
import type {
  CycleLogEntry,
  CyclePatternObservation,
  WearableSummaryState,
} from '../types/sia';
import { parseWearableCsv } from '../utils/healthLogic';
import { SAMPLE_WEARABLE_RECORDS } from '../utils/storage';

interface CycleLogsViewProps {
  logs: CycleLogEntry[];
  wearable: WearableSummaryState;
  wearablePermissionEnabled: boolean;
  observation: CyclePatternObservation;
  onAddLog: (entry: Omit<CycleLogEntry, 'id'>) => void;
  onDeleteLog: (id: string) => void;
  onUpdateWearable: (next: WearableSummaryState) => void;
  onToggleWearablePermission: (enabled: boolean) => void;
  onDiscussPatternWithSia: (prompt: string) => void;
}

const SYMPTOM_OPTIONS = [
  'Cramps',
  'Fatigue',
  'Headache',
  'Bloating',
  'Mood shift',
  'Sleep disruption',
  'Breast tenderness',
];

export function CycleLogsView({
  logs,
  wearable,
  wearablePermissionEnabled,
  observation,
  onAddLog,
  onDeleteLog,
  onUpdateWearable,
  onToggleWearablePermission,
  onDiscussPatternWithSia,
}: CycleLogsViewProps) {
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [flow, setFlow] = useState<CycleLogEntry['flow']>('None');
  const [selectedSymptoms, setSelectedSymptoms] = useState<string[]>([]);
  const [sleepInput, setSleepInput] = useState('7.0');
  const [mood, setMood] = useState('Steady');
  const [note, setNote] = useState('');
  const [formError, setFormError] = useState<string | null>(null);
  const [filterFlow, setFilterFlow] = useState<'All' | CycleLogEntry['flow']>('All');
  const [csvError, setCsvError] = useState<string | null>(null);
  const csvInputRef = useRef<HTMLInputElement | null>(null);

  const toggleSymptom = (symptom: string) => {
    setSelectedSymptoms((prev) =>
      prev.includes(symptom) ? prev.filter((s) => s !== symptom) : [...prev, symptom]
    );
  };

  const handleSaveLog = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      setFormError('Please enter a valid date.');
      return;
    }

    let sleepHours: number | null = null;
    if (sleepInput.trim() !== '') {
      const parsed = Number(sleepInput);
      if (Number.isNaN(parsed) || parsed < 0 || parsed > 24) {
        setFormError('Sleep hours must be a number between 0 and 24.');
        return;
      }
      sleepHours = Number(parsed.toFixed(1));
    }

    onAddLog({
      date,
      flow,
      symptoms: selectedSymptoms,
      sleepHours,
      mood: mood.trim() || 'Not noted',
      note: note.trim(),
    });

    setSelectedSymptoms([]);
    setNote('');
  };

  const handleLoadSampleWearable = () => {
    setCsvError(null);
    onToggleWearablePermission(true);
    onUpdateWearable({
      connected: true,
      sourceName: 'Sample 14-day sleep & HR export',
      dateRange: '2026-11-13 to 2026-11-26',
      approvedFields: { sleep: true, restingHr: true, steps: false },
      records: SAMPLE_WEARABLE_RECORDS,
    });
  };

  const handleUploadCsv = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setCsvError(null);
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      const parsed = parseWearableCsv(text);
      if (parsed.error) {
        setCsvError(parsed.error);
        return;
      }
      const firstDate = parsed.records[0].date;
      const lastDate = parsed.records[parsed.records.length - 1].date;
      onToggleWearablePermission(true);
      onUpdateWearable({
        connected: true,
        sourceName: file.name,
        dateRange: `${firstDate} to ${lastDate}`,
        approvedFields: { sleep: true, restingHr: true, steps: true },
        records: parsed.records,
      });
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleDisconnectWearable = () => {
    onToggleWearablePermission(false);
    onUpdateWearable({
      connected: false,
      sourceName: 'Not connected',
      dateRange: '',
      approvedFields: { sleep: false, restingHr: false, steps: false },
      records: [],
    });
  };

  const filteredLogs = useMemo(() => {
    return [...logs]
      .filter((l) => (filterFlow === 'All' ? true : l.flow === filterFlow))
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [logs, filterFlow]);

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 pb-24 md:pb-10 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-stone-200 pb-5">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-medium text-[#1C1917]">
            Cycle, symptom &amp; sleep log
          </h1>
          <p className="mt-1 text-sm text-[#6B6560] max-w-2xl">
            Track only what feels useful to you. Cycle day counts and ranges are personal observations, never guarantees or a method of pregnancy prevention.
          </p>
        </div>
      </div>

      {/* Summary Metrics Row */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div className="rounded-2xl border border-stone-200 bg-white p-5">
          <p className="text-xs font-medium text-[#6B6560]">Observed cycle day</p>
          <p className="mt-1.5 font-mono text-2xl font-medium text-[#1C1917] tabular-nums">
            {observation.currentCycleDay !== null
              ? `Day ${observation.currentCycleDay}`
              : 'Not logged'}
          </p>
          <p className="mt-1 text-xs text-[#6B6560]">
            {observation.lastPeriodStart
              ? `Since ${observation.lastPeriodStart}`
              : 'Log a bleeding day to track'}
          </p>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-5">
          <p className="text-xs font-medium text-[#6B6560]">Recorded interval range</p>
          <p className="mt-1.5 font-mono text-2xl font-medium text-[#1C1917] tabular-nums">
            {observation.observedCycleRangeDays
              ? observation.observedCycleRangeDays.min === observation.observedCycleRangeDays.max
                ? `${observation.observedCycleRangeDays.min} days`
                : `${observation.observedCycleRangeDays.min}–${observation.observedCycleRangeDays.max} days`
              : 'Need 2+ cycles'}
          </p>
          <p className="mt-1 text-xs text-[#6B6560]">
            Variability is normal; estimates are not diagnostic
          </p>
        </div>

        <div className="rounded-2xl border border-stone-200 bg-white p-5">
          <p className="text-xs font-medium text-[#6B6560]">Total entries saved</p>
          <p className="mt-1.5 font-mono text-2xl font-medium text-[#1C1917] tabular-nums">
            {logs.length}
          </p>
          <p className="mt-1 text-xs text-[#6B6560]">
            Stored locally on this device
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Log Entry Form */}
        <section
          aria-label="Log daily entry"
          className="lg:col-span-5 rounded-2xl border border-stone-200 bg-white p-5 sm:p-6"
        >
          <h2 className="font-display text-xl font-medium text-[#1C1917] mb-4">
            Add daily entry
          </h2>

          <form onSubmit={handleSaveLog} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="log-date"
                  className="block text-xs font-medium text-[#6B6560] mb-1"
                >
                  Date
                </label>
                <input
                  id="log-date"
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full rounded-lg border border-stone-300 bg-[#FAF9F7] px-3 py-2 text-sm text-[#1C1917] tabular-nums focus:border-[#2D6A5E] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="log-flow"
                  className="block text-xs font-medium text-[#6B6560] mb-1"
                >
                  Flow / bleeding
                </label>
                <select
                  id="log-flow"
                  value={flow}
                  onChange={(e) => setFlow(e.target.value as CycleLogEntry['flow'])}
                  className="w-full rounded-lg border border-stone-300 bg-[#FAF9F7] px-3 py-2 text-sm text-[#1C1917] focus:border-[#2D6A5E] focus:outline-none"
                >
                  <option value="None">None</option>
                  <option value="Spotting">Spotting</option>
                  <option value="Light">Light</option>
                  <option value="Medium">Medium</option>
                  <option value="Heavy">Heavy</option>
                </select>
              </div>
            </div>

            <div>
              <span className="block text-xs font-medium text-[#6B6560] mb-1.5">
                Symptoms (optional)
              </span>
              <div className="flex flex-wrap gap-2">
                {SYMPTOM_OPTIONS.map((symptom) => {
                  const active = selectedSymptoms.includes(symptom);
                  return (
                    <button
                      key={symptom}
                      type="button"
                      onClick={() => toggleSymptom(symptom)}
                      aria-pressed={active}
                      className={`rounded-lg border px-3 py-1.5 text-xs font-medium transition-colors ${
                        active
                          ? 'border-[#2D6A5E] bg-[#2D6A5E] text-white'
                          : 'border-stone-300 bg-[#FAF9F7] text-[#1C1917] hover:bg-stone-100'
                      }`}
                    >
                      {symptom}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label
                  htmlFor="log-sleep"
                  className="block text-xs font-medium text-[#6B6560] mb-1"
                >
                  Sleep duration (hours)
                </label>
                <input
                  id="log-sleep"
                  type="number"
                  step="0.5"
                  min="0"
                  max="24"
                  value={sleepInput}
                  onChange={(e) => setSleepInput(e.target.value)}
                  className="w-full rounded-lg border border-stone-300 bg-[#FAF9F7] px-3 py-2 text-sm text-[#1C1917] tabular-nums focus:border-[#2D6A5E] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor="log-mood"
                  className="block text-xs font-medium text-[#6B6560] mb-1"
                >
                  Mood / energy
                </label>
                <input
                  id="log-mood"
                  type="text"
                  value={mood}
                  onChange={(e) => setMood(e.target.value)}
                  placeholder="e.g. Calm, Tired, Focused"
                  className="w-full rounded-lg border border-stone-300 bg-[#FAF9F7] px-3 py-2 text-sm text-[#1C1917] focus:border-[#2D6A5E] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="log-note"
                className="block text-xs font-medium text-[#6B6560] mb-1"
              >
                Personal note (optional)
              </label>
              <textarea
                id="log-note"
                rows={2}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder="Context, triggers, or anything helpful to remember…"
                className="w-full resize-none rounded-lg border border-stone-300 bg-[#FAF9F7] px-3 py-2 text-sm text-[#1C1917] focus:border-[#2D6A5E] focus:outline-none"
              />
            </div>

            {formError && (
              <p role="alert" className="text-xs font-medium text-[#9D4D5D]">
                {formError}
              </p>
            )}

            <button
              type="submit"
              className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-[#2D6A5E] px-4 py-2.5 text-sm font-medium text-white hover:bg-[#23544B] transition-colors min-h-[44px]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Save log entry</span>
            </button>
          </form>
        </section>

        {/* Right Column: Pattern Correlation & Wearable Consent */}
        <div className="lg:col-span-7 space-y-6">
          {/* Wearable & Pattern Correlation Card */}
          <section
            aria-label="Wearable data and pattern correlation"
            className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-6 space-y-4"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h2 className="font-display text-xl font-medium text-[#1C1917]">
                  Wearable &amp; pattern observations
                </h2>
                <p className="mt-1 text-xs text-[#6B6560]">
                  Sia only sees wearable metrics if you import them and approve each field below.
                </p>
              </div>
              <Activity className="h-5 w-5 text-[#2D6A5E]" aria-hidden="true" />
            </div>

            {observation.patternStatement && (
              <div className="rounded-xl border border-stone-200 bg-[#F3F1ED] p-4 text-sm text-[#292524]">
                <p className="leading-relaxed">{observation.patternStatement}</p>
                <button
                  type="button"
                  onClick={() =>
                    onDiscussPatternWithSia(
                      `Here is what I noticed in my recent logs: ${observation.patternStatement} Does anything stand out that might be worth tracking or asking a clinician about?`
                    )
                  }
                  className="mt-3 inline-flex items-center gap-1.5 text-xs font-medium text-[#2D6A5E] hover:underline"
                >
                  <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Ask Sia about this pattern</span>
                </button>
              </div>
            )}

            {!wearable.connected ? (
              <div className="rounded-xl border border-dashed border-stone-300 bg-[#FAF9F7] p-4 space-y-3">
                <p className="text-sm text-[#292524]">
                  No wearable or health export is connected. Import a CSV export (`date,sleepHours,restingHr,steps`) or load a clearly labeled sample 14-day export to inspect how Sia compares timing without diagnosing causes.
                </p>
                <div className="flex flex-wrap items-center gap-3">
                  <input
                    ref={csvInputRef}
                    type="file"
                    accept=".csv,text/csv"
                    onChange={handleUploadCsv}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => csvInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3.5 py-2 text-xs font-medium text-[#1C1917] hover:bg-stone-50 min-h-[40px]"
                  >
                    <Upload className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Import CSV export</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleLoadSampleWearable}
                    className="rounded-lg bg-[#1C1917] px-3.5 py-2 text-xs font-medium text-white hover:bg-stone-800 min-h-[40px]"
                  >
                    Load sample 14-day export
                  </button>
                </div>
                {csvError && (
                  <p role="alert" className="text-xs font-medium text-[#9D4D5D]">
                    {csvError}
                  </p>
                )}
              </div>
            ) : (
              <div className="rounded-xl border border-stone-200 bg-[#FAF9F7] p-4 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="text-xs text-[#6B6560]">
                    <span className="font-medium text-[#1C1917]">{wearable.sourceName}</span>
                    <span aria-hidden="true"> · </span>
                    <span className="tabular-nums">{wearable.dateRange}</span>
                    <span aria-hidden="true"> · </span>
                    <span className="tabular-nums">{wearable.records.length} days</span>
                  </div>
                  <button
                    type="button"
                    onClick={handleDisconnectWearable}
                    className="text-xs font-medium text-[#9D4D5D] hover:underline"
                  >
                    Remove wearable data
                  </button>
                </div>

                <div className="flex flex-wrap items-center gap-4 text-xs text-[#292524]">
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={wearablePermissionEnabled}
                      onChange={(e) => onToggleWearablePermission(e.target.checked)}
                      className="h-4 w-4 rounded border-stone-300 accent-[#2D6A5E]"
                    />
                    <span className="font-medium">Allow Sia to read wearable summary</span>
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={wearable.approvedFields.sleep}
                      onChange={(e) =>
                        onUpdateWearable({
                          ...wearable,
                          approvedFields: {
                            ...wearable.approvedFields,
                            sleep: e.target.checked,
                          },
                        })
                      }
                      className="h-4 w-4 rounded border-stone-300 accent-[#2D6A5E]"
                    />
                    <span>Sleep</span>
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={wearable.approvedFields.restingHr}
                      onChange={(e) =>
                        onUpdateWearable({
                          ...wearable,
                          approvedFields: {
                            ...wearable.approvedFields,
                            restingHr: e.target.checked,
                          },
                        })
                      }
                      className="h-4 w-4 rounded border-stone-300 accent-[#2D6A5E]"
                    />
                    <span>Resting HR</span>
                  </label>
                  <label className="inline-flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={wearable.approvedFields.steps}
                      onChange={(e) =>
                        onUpdateWearable({
                          ...wearable,
                          approvedFields: {
                            ...wearable.approvedFields,
                            steps: e.target.checked,
                          },
                        })
                      }
                      className="h-4 w-4 rounded border-stone-300 accent-[#2D6A5E]"
                    />
                    <span>Steps</span>
                  </label>
                </div>
              </div>
            )}
          </section>

          {/* Log History Table */}
          <section
            aria-label="Logged entries history"
            className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-6"
          >
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <h2 className="font-display text-xl font-medium text-[#1C1917]">
                Log history
              </h2>

              <div className="flex items-center gap-1 rounded-lg bg-[#F3F1ED] p-1">
                {(['All', 'None', 'Light', 'Medium', 'Heavy'] as const).map((option) => (
                  <button
                    key={option}
                    type="button"
                    onClick={() => setFilterFlow(option)}
                    className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors whitespace-nowrap ${
                      filterFlow === option
                        ? 'bg-white text-[#1C1917] shadow-xs'
                        : 'text-[#6B6560] hover:text-[#1C1917]'
                    }`}
                  >
                    {option}
                  </button>
                ))}
              </div>
            </div>

            {filteredLogs.length === 0 ? (
              <p className="py-8 text-center text-sm text-[#6B6560]">
                No entries match this filter yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-stone-200 text-xs text-[#6B6560]">
                      <th className="py-2.5 pr-3 font-medium">Date</th>
                      <th className="py-2.5 pr-3 font-medium">Flow</th>
                      <th className="py-2.5 pr-3 font-medium">Symptoms &amp; mood</th>
                      <th className="py-2.5 pr-3 font-medium text-right">Sleep</th>
                      <th className="py-2.5 pl-2 text-right font-medium">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-stone-100">
                    {filteredLogs.map((entry) => (
                      <tr key={entry.id} className="hover:bg-[#FAF9F7]">
                        <td className="py-3 pr-3 font-mono text-xs text-[#1C1917] tabular-nums whitespace-nowrap">
                          {entry.date}
                        </td>
                        <td className="py-3 pr-3 text-xs text-[#292524] whitespace-nowrap">
                          {entry.flow}
                        </td>
                        <td className="py-3 pr-3 text-xs text-[#292524]">
                          <div className="font-medium text-[#1C1917]">
                            {entry.symptoms.length > 0
                              ? entry.symptoms.join(', ')
                              : 'No symptoms'}
                            {entry.mood ? ` · ${entry.mood}` : ''}
                          </div>
                          {entry.note && (
                            <p className="mt-0.5 text-[#6B6560] line-clamp-1">
                              {entry.note}
                            </p>
                          )}
                        </td>
                        <td className="py-3 pr-3 text-right font-mono text-xs text-[#1C1917] tabular-nums whitespace-nowrap">
                          {entry.sleepHours !== null ? `${entry.sleepHours}h` : '—'}
                        </td>
                        <td className="py-3 pl-2 text-right">
                          <button
                            type="button"
                            onClick={() => onDeleteLog(entry.id)}
                            aria-label={`Delete log entry for ${entry.date}`}
                            className="inline-flex items-center justify-center rounded-md p-1.5 text-[#6B6560] hover:text-[#9D4D5D] hover:bg-stone-100"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
}
