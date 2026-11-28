import React, { useState } from 'react';
import { Download, Pencil, Plus, Trash2 } from 'lucide-react';
import type {
  MemoryCategory,
  PersonaPreference,
  SavedMemoryItem,
  SessionPreference,
  SiaSettings,
} from '../types/sia';
import { PERSONA_SELECTOR_OPTIONS } from '../utils/personaRouter';

interface MemoryPrivacyViewProps {
  settings: SiaSettings;
  savedMemories: SavedMemoryItem[];
  onUpdateSettings: (next: SiaSettings) => void;
  onAddMemory: (item: Omit<SavedMemoryItem, 'id' | 'savedAt'>) => void;
  onUpdateMemory: (id: string, value: string) => void;
  onDeleteMemory: (id: string) => void;
  onWipeAllMemories: () => void;
  onExportAllData: () => void;
}

const CATEGORY_METADATA: Array<{
  key: MemoryCategory;
  title: string;
  description: string;
}> = [
  {
    key: 'cycleDates',
    title: 'Cycle dates & baseline notes',
    description: 'Allows Sia to use approved cycle notes and logged period dates across chats.',
  },
  {
    key: 'symptomsAndNotes',
    title: 'Symptoms & personal notes',
    description: 'Allows Sia to reference symptoms and context notes you logged.',
  },
  {
    key: 'healthProfile',
    title: 'Health & communication preferences',
    description: 'Language, tone, and general context notes you chose to save.',
  },
  {
    key: 'wellbeingAndSleep',
    title: 'Sleep & wellbeing notes',
    description: 'Self-logged sleep hours and mood notes.',
  },
  {
    key: 'wearablePatterns',
    title: 'Imported wearable summaries',
    description: 'Allows Sia to view imported sleep/resting HR patterns when connected.',
  },
];

export function MemoryPrivacyView({
  settings,
  savedMemories,
  onUpdateSettings,
  onAddMemory,
  onUpdateMemory,
  onDeleteMemory,
  onWipeAllMemories,
  onExportAllData,
}: MemoryPrivacyViewProps) {
  const [newCategory, setNewCategory] = useState<MemoryCategory>('healthProfile');
  const [newLabel, setNewLabel] = useState('');
  const [newValue, setNewValue] = useState('');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingValue, setEditingValue] = useState('');
  const [confirmWipe, setConfirmWipe] = useState(false);

  const handleAdd = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newLabel.trim() || !newValue.trim()) return;
    onAddMemory({
      category: newCategory,
      label: newLabel.trim(),
      value: newValue.trim(),
      confirmedByUser: true,
    });
    setNewLabel('');
    setNewValue('');
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 pb-24 md:pb-10 space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-stone-200 pb-5">
        <div>
          <h1 className="font-display text-2xl sm:text-3xl font-medium text-[#1C1917]">
            Memory &amp; privacy controls
          </h1>
          <p className="mt-1 text-sm text-[#6B6560] max-w-2xl">
            Health details are stored locally in your browser. Nothing is shared across chats without your session choice and category permissions, and Sia never sends outbound messages.
          </p>
        </div>

        <button
          type="button"
          onClick={onExportAllData}
          className="inline-flex items-center gap-1.5 rounded-lg border border-stone-300 bg-white px-3.5 py-2 text-xs font-medium text-[#1C1917] hover:bg-stone-50 min-h-[40px]"
        >
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Export personal JSON</span>
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Permissions & Session Preferences */}
        <section
          aria-label="Consent and session preferences"
          className="lg:col-span-5 space-y-6"
        >
          <div className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-6 space-y-4">
            <h2 className="font-display text-xl font-medium text-[#1C1917]">
              New chat behavior
            </h2>

            <fieldset className="space-y-2.5">
              <legend className="text-xs text-[#6B6560] mb-1">
                When saved details are available at the start of a new chat:
              </legend>
              {(
                [
                  {
                    value: 'ask',
                    title: 'Ask each time',
                    desc: 'Sia asks whether to continue with saved context or start fresh.',
                  },
                  {
                    value: 'always_continue',
                    title: 'Continue automatically',
                    desc: 'Use approved saved categories unless you switch to fresh.',
                  },
                  {
                    value: 'always_fresh',
                    title: 'Always start fresh',
                    desc: 'Do not load saved cross-chat context into new chats.',
                  },
                ] as Array<{ value: SessionPreference; title: string; desc: string }>
              ).map((opt) => (
                <label
                  key={opt.value}
                  className="flex items-start gap-3 rounded-xl border border-stone-200 bg-[#FAF9F7] p-3 cursor-pointer hover:bg-[#F3F1ED]"
                >
                  <input
                    type="radio"
                    name="sessionPreference"
                    checked={settings.sessionPreference === opt.value}
                    onChange={() =>
                      onUpdateSettings({ ...settings, sessionPreference: opt.value })
                    }
                    className="mt-1 h-4 w-4 accent-[#2D6A5E]"
                  />
                  <div>
                    <span className="block text-sm font-medium text-[#1C1917]">
                      {opt.title}
                    </span>
                    <span className="block text-xs text-[#6B6560]">{opt.desc}</span>
                  </div>
                </label>
              ))}
            </fieldset>
          </div>

          <div className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-6 space-y-4">
            <h2 className="font-display text-xl font-medium text-[#1C1917]">
              Approved memory categories
            </h2>
            <div className="space-y-3">
              {CATEGORY_METADATA.map((cat) => (
                <label
                  key={cat.key}
                  className="flex items-start gap-3 cursor-pointer"
                >
                  <input
                    type="checkbox"
                    checked={settings.memoryPermissions[cat.key]}
                    onChange={(e) =>
                      onUpdateSettings({
                        ...settings,
                        memoryPermissions: {
                          ...settings.memoryPermissions,
                          [cat.key]: e.target.checked,
                        },
                      })
                    }
                    className="mt-1 h-4 w-4 rounded border-stone-300 accent-[#2D6A5E]"
                  />
                  <div>
                    <span className="block text-sm font-medium text-[#1C1917]">
                      {cat.title}
                    </span>
                    <span className="block text-xs text-[#6B6560]">
                      {cat.description}
                    </span>
                  </div>
                </label>
              ))}
            </div>
          </div>

          <div className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-6 space-y-4">
            <h2 className="font-display text-xl font-medium text-[#1C1917]">
              Persona, boundaries &amp; check-ins
            </h2>

            <div>
              <label
                htmlFor="privacy-default-persona"
                className="block text-xs font-medium text-[#6B6560] mb-1"
              >
                Preferred persona mode
              </label>
              <select
                id="privacy-default-persona"
                value={settings.personaPreference}
                onChange={(e) =>
                  onUpdateSettings({
                    ...settings,
                    personaPreference: e.target.value as PersonaPreference,
                  })
                }
                className="w-full rounded-lg border border-stone-300 bg-[#FAF9F7] px-3 py-2 text-xs font-medium text-[#1C1917]"
              >
                {PERSONA_SELECTOR_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="privacy-country-region"
                className="block text-xs font-medium text-[#6B6560] mb-1"
              >
                Country or state (optional, for verified local legal &amp; safety resources)
              </label>
              <input
                id="privacy-country-region"
                type="text"
                value={settings.countryOrRegion ?? ''}
                onChange={(e) =>
                  onUpdateSettings({
                    ...settings,
                    countryOrRegion: e.target.value,
                  })
                }
                placeholder="e.g. India (Maharashtra), United States"
                className="w-full rounded-lg border border-stone-300 bg-[#FAF9F7] px-3 py-2 text-xs text-[#1C1917]"
              />
            </div>

            <label className="flex items-start gap-3 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={settings.inAppPromptsEnabled}
                onChange={(e) =>
                  onUpdateSettings({
                    ...settings,
                    inAppPromptsEnabled: e.target.checked,
                  })
                }
                className="mt-1 h-4 w-4 rounded border-stone-300 accent-[#2D6A5E]"
              />
              <div>
                <span className="block text-sm font-medium text-[#1C1917]">
                  Optional in-app log check-in (off by default)
                </span>
                <span className="block text-xs text-[#6B6560]">
                  Shows at most one dismissible prompt while you are actively using the app. Never sends SMS, email, WhatsApp, or push notifications.
                </span>
              </div>
            </label>

            <label className="flex items-start gap-3 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={settings.allowLightPlayfulness}
                onChange={(e) =>
                  onUpdateSettings({
                    ...settings,
                    allowLightPlayfulness: e.target.checked,
                  })
                }
                className="mt-1 h-4 w-4 rounded border-stone-300 accent-[#2D6A5E]"
              />
              <div>
                <span className="block text-sm font-medium text-[#1C1917]">
                  Allow light warmth &amp; playful banter when welcomed
                </span>
                <span className="block text-xs text-[#6B6560]">
                  Never used during health, symptom, report, crisis, or safety conversations.
                </span>
              </div>
            </label>

            <label className="flex items-start gap-3 cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={settings.isAdultConfirmed}
                onChange={(e) =>
                  onUpdateSettings({
                    ...settings,
                    isAdultConfirmed: e.target.checked,
                  })
                }
                className="mt-1 h-4 w-4 rounded border-stone-300 accent-[#2D6A5E]"
              />
              <div>
                <span className="block text-sm font-medium text-[#1C1917]">
                  Confirm I am an adult (18+) for Playful mode
                </span>
                <span className="block text-xs text-[#6B6560]">
                  Required before Sia engages in light, non-explicit flirting when welcomed.
                </span>
              </div>
            </label>
          </div>
        </section>

        {/* Saved Memory Vault Ledger */}
        <section
          aria-label="Saved memory ledger"
          className="lg:col-span-7 rounded-2xl border border-stone-200 bg-white p-5 sm:p-6 space-y-5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-medium text-[#1C1917]">
                Saved memory ledger
              </h2>
              <p className="text-xs text-[#6B6560]">
                View, edit, or delete any saved note. Deletions take effect immediately.
              </p>
            </div>

            {savedMemories.length > 0 && !confirmWipe && (
              <button
                type="button"
                onClick={() => setConfirmWipe(true)}
                className="rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-medium text-[#9D4D5D] hover:bg-stone-50"
              >
                Delete all saved memory
              </button>
            )}

            {confirmWipe && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onWipeAllMemories();
                    setConfirmWipe(false);
                  }}
                  className="rounded-lg bg-[#9D4D5D] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#7A2E3E]"
                >
                  Confirm delete all
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmWipe(false)}
                  className="rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-medium text-[#1C1917]"
                >
                  Cancel
                </button>
              </div>
            )}
          </div>

          {/* Add manual memory form */}
          <form
            onSubmit={handleAdd}
            className="rounded-xl border border-stone-200 bg-[#FAF9F7] p-4 space-y-3"
          >
            <p className="text-xs font-medium text-[#1C1917]">Add a saved note yourself</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="mem-cat" className="block text-xs text-[#6B6560] mb-1">
                  Category
                </label>
                <select
                  id="mem-cat"
                  value={newCategory}
                  onChange={(e) => setNewCategory(e.target.value as MemoryCategory)}
                  className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs text-[#1C1917]"
                >
                  {CATEGORY_METADATA.map((c) => (
                    <option key={c.key} value={c.key}>
                      {c.title}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="mem-label" className="block text-xs text-[#6B6560] mb-1">
                  Label
                </label>
                <input
                  id="mem-label"
                  type="text"
                  value={newLabel}
                  onChange={(e) => setNewLabel(e.target.value)}
                  placeholder="e.g. Preferred language"
                  className="w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs text-[#1C1917]"
                />
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <label htmlFor="mem-value" className="sr-only">
                Note details
              </label>
              <input
                id="mem-value"
                type="text"
                value={newValue}
                onChange={(e) => setNewValue(e.target.value)}
                placeholder="Write the exact detail you want Sia to remember…"
                className="flex-1 min-w-[200px] rounded-lg border border-stone-300 bg-white px-3 py-2 text-xs text-[#1C1917]"
              />
              <button
                type="submit"
                className="inline-flex items-center gap-1 rounded-lg bg-[#2D6A5E] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#23544B] whitespace-nowrap"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Save note</span>
              </button>
            </div>
          </form>

          {savedMemories.length === 0 ? (
            <p className="py-10 text-center text-sm text-[#6B6560]">
              Your saved memory ledger is empty. Sia only saves details you explicitly confirm.
            </p>
          ) : (
            <ul className="divide-y divide-stone-200">
              {savedMemories.map((item) => {
                const isEditing = editingId === item.id;
                const catTitle =
                  CATEGORY_METADATA.find((c) => c.key === item.category)?.title ??
                  item.category;

                return (
                  <li key={item.id} className="py-4 space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="text-xs text-[#6B6560]">
                        <span className="font-semibold text-[#1C1917]">{item.label}</span>
                        <span aria-hidden="true"> · </span>
                        <span>{catTitle}</span>
                        <span aria-hidden="true"> · </span>
                        <span className="tabular-nums">Saved {item.savedAt}</span>
                      </div>

                      <div className="flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(item.id);
                            setEditingValue(item.value);
                          }}
                          aria-label={`Edit memory ${item.label}`}
                          className="rounded p-1.5 text-[#6B6560] hover:bg-stone-100 hover:text-[#1C1917]"
                        >
                          <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onDeleteMemory(item.id)}
                          aria-label={`Delete memory ${item.label}`}
                          className="rounded p-1.5 text-[#6B6560] hover:bg-stone-100 hover:text-[#9D4D5D]"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </div>

                    {isEditing ? (
                      <div className="flex flex-wrap gap-2">
                        <input
                          type="text"
                          aria-label={`Edit text for ${item.label}`}
                          value={editingValue}
                          onChange={(e) => setEditingValue(e.target.value)}
                          className="flex-1 rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-sm text-[#1C1917]"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            if (editingValue.trim()) {
                              onUpdateMemory(item.id, editingValue.trim());
                            }
                            setEditingId(null);
                          }}
                          className="rounded-lg bg-[#2D6A5E] px-3 py-1.5 text-xs font-medium text-white"
                        >
                          Save
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="rounded-lg border border-stone-300 px-3 py-1.5 text-xs font-medium text-[#1C1917]"
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <p className="text-sm text-[#292524] leading-relaxed">
                        {item.value}
                      </p>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
