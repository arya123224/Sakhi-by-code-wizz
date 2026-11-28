import React, { useRef, useState } from 'react';
import {
  AlertTriangle,
  BookmarkPlus,
  Check,
  ClipboardCopy,
  Paperclip,
  RotateCcw,
  Send,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-react';
import type {
  ActivePersonaId,
  ChatAttachment,
  ChatMessage,
  CurrentChatSummary,
  LanguagePreference,
  MemoryCategory,
  PersonaPreference,
  ProposedMemorySave,
  SavedMemoryItem,
  SessionContextMode,
  StylePreference,
  VisitPrepItem,
} from '../types/sia';
import {
  PERSONA_CATALOG,
  PERSONA_SELECTOR_OPTIONS,
} from '../utils/personaRouter';
import { SafeMarkdown } from '../utils/safeMarkdown';

interface CompanionViewProps {
  messages: ChatMessage[];
  isLoading: boolean;
  errorMessage: string | null;
  sessionContextMode: SessionContextMode;
  hasSavedContextAvailable: boolean;
  savedMemoriesCount: number;
  languagePref: LanguagePreference;
  stylePref: StylePreference;
  personaPref: PersonaPreference;
  activePersona: ActivePersonaId;
  isAdultConfirmed: boolean;
  pendingAdultConsentForPlayful: boolean;
  currentChatSummary: CurrentChatSummary;
  visitPrepItems: VisitPrepItem[];
  visitPrepExportText: string;
  onChooseSessionContext: (mode: 'saved' | 'fresh') => void;
  onChangeLanguage: (lang: LanguagePreference) => void;
  onChangeStyle: (style: StylePreference) => void;
  onChangePersona: (persona: PersonaPreference) => void;
  onConfirmAdultForPlayful: (confirmed: boolean) => void;
  onSendMessage: (text: string, attachment?: ChatAttachment | null) => Promise<void>;
  onMemoryDecision: (messageId: string, decision: 'accepted' | 'declined', proposal: ProposedMemorySave) => void;
  onAddVisitPrepItem: (text: string, type: 'question' | 'symptom_note', sourceLabel: string) => void;
  onRemoveVisitPrepItem: (id: string) => void;
  onResetChatSummary: () => void;
  onOpenPrivacyTab: () => void;
  onAddManualMemory?: (item: Omit<SavedMemoryItem, 'id' | 'savedAt'>) => void;
}

const STARTER_PROMPTS: Array<{ label: string; prompt: string }> = [
  {
    label: 'Late period worry',
    prompt: 'I am feeling worried because my period is 5 days late compared to my usual timing.',
  },
  {
    label: 'Just need a friend',
    prompt: 'I had a really bad day today and just want someone to talk to.',
  },
  {
    label: 'Explain pointers in C',
    prompt: 'Explain pointers in C clearly with a small example.',
  },
  {
    label: 'Beginner gym routine',
    prompt: 'Make me a balanced beginner gym routine for 3 days a week.',
  },
];

const CATEGORY_LABELS: Record<MemoryCategory, string> = {
  cycleDates: 'Cycle dates',
  symptomsAndNotes: 'Symptoms & notes',
  healthProfile: 'Health profile',
  wellbeingAndSleep: 'Sleep & wellbeing',
  wearablePatterns: 'Wearable patterns',
};

export function CompanionView({
  messages,
  isLoading,
  errorMessage,
  sessionContextMode,
  hasSavedContextAvailable,
  savedMemoriesCount,
  languagePref,
  stylePref,
  personaPref,
  activePersona,
  isAdultConfirmed,
  pendingAdultConsentForPlayful,
  currentChatSummary,
  visitPrepItems,
  visitPrepExportText,
  onChooseSessionContext,
  onChangeLanguage,
  onChangeStyle,
  onChangePersona,
  onConfirmAdultForPlayful,
  onSendMessage,
  onMemoryDecision,
  onAddVisitPrepItem,
  onRemoveVisitPrepItem,
  onResetChatSummary,
  onOpenPrivacyTab,
}: CompanionViewProps) {
  const [draft, setDraft] = useState('');
  const [attachment, setAttachment] = useState<ChatAttachment | null>(null);
  const [newPrepText, setNewPrepText] = useState('');
  const [copiedPrep, setCopiedPrep] = useState(false);
  const [showMobileSummary, setShowMobileSummary] = useState(false);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = draft.trim();
    if (!trimmed && !attachment) return;
    if (isLoading) return;
    const activeAttachment = attachment;
    setDraft('');
    setAttachment(null);
    await onSendMessage(trimmed, activeAttachment);
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = () => {
        const result = typeof reader.result === 'string' ? reader.result : '';
        const base64 = result.includes(',') ? result.split(',')[1] : result;
        setAttachment({
          name: file.name,
          mimeType: file.type,
          dataBase64: base64,
        });
      };
      reader.readAsDataURL(file);
    } else {
      const reader = new FileReader();
      reader.onload = () => {
        const text = typeof reader.result === 'string' ? reader.result : '';
        setAttachment({
          name: file.name,
          mimeType: file.type || 'text/plain',
          textContent: text.slice(0, 12000),
        });
      };
      reader.readAsText(file);
    }
    e.target.value = '';
  };

  const handleCopyVisitPrep = async () => {
    try {
      await navigator.clipboard.writeText(visitPrepExportText);
      setCopiedPrep(true);
      window.setTimeout(() => setCopiedPrep(false), 2000);
    } catch {
      // Fallback ignored if clipboard permission unavailable
    }
  };

  const handleAddPrep = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newPrepText.trim();
    if (!trimmed) return;
    onAddVisitPrepItem(trimmed, 'question', 'Added in Companion');
    setNewPrepText('');
  };

  const needsMemoryChoice =
    hasSavedContextAvailable && sessionContextMode === 'undecided';

  const activePersonaInfo = PERSONA_CATALOG[activePersona];

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-6 pb-24 md:pb-8">
      {/* Workspace context & controls bar */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4 border-b border-stone-200 pb-4">
        <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-[#6B6560]">
          <span className="font-medium text-[#1C1917]">
            {sessionContextMode === 'saved'
              ? `Using approved saved context (${savedMemoriesCount} ${savedMemoriesCount === 1 ? 'note' : 'notes'})`
              : sessionContextMode === 'fresh'
                ? 'Fresh conversation · Saved context paused'
                : 'Waiting for your context choice'}
          </span>
          <span aria-hidden="true">·</span>
          <span data-testid="active-persona-indicator">
            Active persona:{' '}
            <span className={`font-semibold ${activePersonaInfo.toneClass}`}>
              {activePersonaInfo.label}
            </span>
            {personaPref === 'auto' ? ' (Auto)' : ' (Manual)'}
          </span>
          {personaPref !== 'auto' && (
            <>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => onChangePersona('auto')}
                className="font-medium text-[#2D6A5E] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D6A5E] rounded"
              >
                Return to Auto
              </button>
            </>
          )}
          {hasSavedContextAvailable && sessionContextMode !== 'undecided' && (
            <>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() =>
                  onChooseSessionContext(
                    sessionContextMode === 'saved' ? 'fresh' : 'saved'
                  )
                }
                className="font-medium text-[#2D6A5E] hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D6A5E] rounded"
              >
                {sessionContextMode === 'saved'
                  ? 'Switch to fresh chat'
                  : 'Use saved context'}
              </button>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-xs text-[#6B6560]">
            <span>Persona</span>
            <select
              aria-label="Conversation persona selector"
              value={personaPref}
              onChange={(e) => onChangePersona(e.target.value as PersonaPreference)}
              className="rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-medium text-[#1C1917] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D6A5E]"
            >
              {PERSONA_SELECTOR_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
          </label>

          <label className="flex items-center gap-2 text-xs text-[#6B6560]">
            <span>Language</span>
            <select
              aria-label="Conversation language preference"
              value={languagePref}
              onChange={(e) => onChangeLanguage(e.target.value as LanguagePreference)}
              className="rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-medium text-[#1C1917] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D6A5E]"
            >
              <option value="auto">Auto (EN / HI / Hinglish)</option>
              <option value="en">English</option>
              <option value="hi">Hindi (Devanagari)</option>
              <option value="hinglish">Hinglish</option>
            </select>
          </label>

          <label className="flex items-center gap-2 text-xs text-[#6B6560]">
            <span>Tone</span>
            <select
              aria-label="Response style preference"
              value={stylePref}
              onChange={(e) => onChangeStyle(e.target.value as StylePreference)}
              className="rounded-lg border border-stone-300 bg-white px-2.5 py-1.5 text-xs font-medium text-[#1C1917] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D6A5E]"
            >
              <option value="balanced">Warm &amp; balanced</option>
              <option value="concise">Concise &amp; practical</option>
              <option value="listening">Gentle listening</option>
            </select>
          </label>

          <button
            type="button"
            onClick={() => setShowMobileSummary((prev) => !prev)}
            className="lg:hidden rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-[#1C1917] hover:bg-stone-50"
          >
            {showMobileSummary ? 'Hide visit prep' : `Visit prep (${visitPrepItems.length})`}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Main Conversation Column */}
        <section
          aria-label="Sia companion conversation"
          className="lg:col-span-8 flex flex-col rounded-2xl border border-stone-200 bg-white"
        >
          {/* Memory Choice Gate */}
          {needsMemoryChoice && (
            <div
              data-testid="memory-choice-gate"
              className="m-4 sm:m-6 rounded-xl border border-stone-200 bg-[#F3F1ED] p-5"
            >
              <p className="text-xs font-medium text-[#6B6560] mb-1.5">
                Session privacy check
              </p>
              <p className="text-[15px] leading-relaxed text-[#1C1917] mb-4">
                Would you like me to continue using the health and wellness details you chose to save, or start fresh? You can change this anytime.
              </p>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onChooseSessionContext('saved')}
                  className="rounded-lg bg-[#2D6A5E] px-4 py-2 text-sm font-medium text-white hover:bg-[#23544B] transition-colors whitespace-nowrap min-h-[40px]"
                >
                  Continue with saved context
                </button>
                <button
                  type="button"
                  onClick={() => onChooseSessionContext('fresh')}
                  className="rounded-lg border border-stone-300 bg-white px-4 py-2 text-sm font-medium text-[#1C1917] hover:bg-stone-50 transition-colors whitespace-nowrap min-h-[40px]"
                >
                  Start fresh
                </button>
                <button
                  type="button"
                  onClick={onOpenPrivacyTab}
                  className="text-xs font-medium text-[#6B6560] hover:text-[#1C1917] underline underline-offset-2 ml-auto"
                >
                  Review saved details
                </button>
              </div>
            </div>
          )}

          {/* Adult 18+ consent card when Playful mode is requested without prior 18+ confirmation */}
          {pendingAdultConsentForPlayful && !isAdultConfirmed && (
            <div
              data-testid="playful-adult-consent"
              className="mx-4 mt-4 sm:mx-6 rounded-xl border border-stone-200 bg-[#F3F1ED] p-4"
            >
              <p className="text-xs font-medium text-[#6B6560] mb-1">
                Adult consent check (18+)
              </p>
              <p className="text-sm leading-relaxed text-[#1C1917] mb-3">
                Playful and light flirty banter is strictly for consenting adults (18+) and never replaces serious health or safety support. Please confirm you are 18 or older to enable Playful mode.
              </p>
              <div className="flex flex-wrap items-center gap-2.5">
                <button
                  type="button"
                  onClick={() => onConfirmAdultForPlayful(true)}
                  className="rounded-lg bg-[#2D6A5E] px-3.5 py-2 text-xs font-medium text-white hover:bg-[#23544B] transition-colors whitespace-nowrap"
                >
                  Confirm I am 18+ &amp; enable Playful mode
                </button>
                <button
                  type="button"
                  onClick={() => onConfirmAdultForPlayful(false)}
                  className="rounded-lg border border-stone-300 bg-white px-3.5 py-2 text-xs font-medium text-[#1C1917] hover:bg-stone-50 transition-colors whitespace-nowrap"
                >
                  Keep friendly mode instead
                </button>
              </div>
            </div>
          )}

          {/* Messages Stream */}
          <div className="flex-1 space-y-5 p-4 sm:p-6 min-h-[120px] sm:min-h-[240px] max-h-[620px] overflow-y-auto">
            {!messages.some((m) => m.role === 'user') && !needsMemoryChoice && (
              <div className="py-4 max-w-xl">
                <h1 className="font-display text-2xl sm:text-3xl font-medium text-[#1C1917] mb-2 text-balance">
                  Take a breath. What is on your mind today?
                </h1>
                <p className="text-[15px] leading-relaxed text-[#6B6560] mb-5">
                  Talk to me like a friend, ask about health or cycle changes, get calm safety and legal support, debug code, study step by step, or plan a workout. I adapt automatically—or you can pick a persona above.
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {STARTER_PROMPTS.map((item) => (
                    <button
                      key={item.label}
                      type="button"
                      onClick={() => {
                        void onSendMessage(item.prompt);
                      }}
                      className="text-left rounded-xl border border-stone-200 bg-[#FAF9F7] px-4 py-3 transition-colors hover:border-stone-300 hover:bg-[#F3F1ED] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D6A5E]"
                    >
                      <span className="block text-sm font-medium text-[#1C1917]">
                        {item.label}
                      </span>
                      <span className="mt-1 block text-xs text-[#6B6560] line-clamp-2">
                        {item.prompt}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {messages.map((msg) => {
              if (msg.role === 'user') {
                return (
                  <div key={msg.id} className="flex justify-end">
                    <div className="max-w-[85%] sm:max-w-[75%] rounded-2xl rounded-tr-sm bg-[#2D6A5E] px-4 py-3 text-white">
                      {msg.attachmentName && (
                        <div className="mb-1.5 flex items-center gap-1.5 text-xs text-white/85">
                          <Paperclip className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Attached: {msg.attachmentName}</span>
                        </div>
                      )}
                      <p className="text-[15px] leading-relaxed whitespace-pre-wrap">
                        {msg.text}
                      </p>
                      <div className="mt-1.5 text-right text-[11px] text-white/75 tabular-nums">
                        {msg.timestamp}
                      </div>
                    </div>
                  </div>
                );
              }

              if (msg.role === 'system_notice') {
                return (
                  <div
                    key={msg.id}
                    className="rounded-xl border border-stone-200 bg-[#F3F1ED] px-4 py-3 text-sm text-[#292524]"
                  >
                    {msg.text}
                  </div>
                );
              }

              const msgPersonaInfo = msg.activePersona
                ? PERSONA_CATALOG[msg.activePersona]
                : null;

              return (
                <article
                  key={msg.id}
                  className="max-w-[95%] sm:max-w-[88%] space-y-3"
                >
                  <div className="flex flex-wrap items-center gap-2 text-xs text-[#6B6560]">
                    <span className="font-semibold text-[#1C1917]">Sia</span>
                    {msgPersonaInfo && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className={`font-medium ${msgPersonaInfo.toneClass}`}>
                          {msgPersonaInfo.label}
                        </span>
                      </>
                    )}
                    {msg.mode && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span>{msg.mode}</span>
                      </>
                    )}
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{msg.timestamp}</span>
                  </div>

                  {msg.personaSwitchNotice && (
                    <p className="text-xs text-[#6B6560] italic">
                      {msg.personaSwitchNotice}
                    </p>
                  )}

                  {msg.urgentSafety && (
                    <div
                      role="alert"
                      className="rounded-xl border border-[#9D4D5D] bg-[#9D4D5D]/8 p-4 text-sm text-[#1C1917]"
                    >
                      <div className="flex items-start gap-2.5">
                        <ShieldAlert
                          className="h-5 w-5 text-[#9D4D5D] shrink-0 mt-0.5"
                          aria-hidden="true"
                        />
                        <div className="space-y-2">
                          <p className="font-semibold text-[#7A2E3E]">
                            {msg.urgentSafety.level === 'crisis'
                              ? 'Immediate crisis & human support'
                              : msg.urgentSafety.level === 'safety_danger'
                                ? 'Immediate safety & protection guidance'
                                : 'Urgent medical attention recommended'}
                          </p>
                          <p className="leading-relaxed text-[#292524]">
                            {msg.urgentSafety.guidance}
                          </p>
                          {msg.urgentSafety.immediateSteps &&
                            msg.urgentSafety.immediateSteps.length > 0 && (
                              <ol className="list-decimal space-y-1 pl-5 text-xs text-[#1C1917]">
                                {msg.urgentSafety.immediateSteps.map((step, idx) => (
                                  <li key={idx}>{step}</li>
                                ))}
                              </ol>
                            )}
                          {msg.urgentSafety.disclaimer && (
                            <p className="text-[11px] text-[#6B6560]">
                              {msg.urgentSafety.disclaimer}
                            </p>
                          )}
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="rounded-2xl rounded-tl-sm border border-stone-200 bg-[#FAF9F7] px-4 py-3.5">
                    <SafeMarkdown content={msg.text} />

                    {msg.citations && msg.citations.length > 0 && (
                      <div className="mt-3 border-t border-stone-200 pt-2.5">
                        <p className="text-xs font-medium text-[#6B6560] mb-1.5">
                          Sources referenced
                        </p>
                        <ul className="space-y-1">
                          {msg.citations.map((src) => (
                            <li key={src.uri} className="text-xs">
                              <a
                                href={src.uri}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-[#2D6A5E] underline underline-offset-2 hover:text-[#23544B]"
                              >
                                {src.title}
                              </a>
                            </li>
                          ))}
                        </ul>
                      </div>
                    )}

                    {msg.suggestedVisitQuestion && (
                      <div className="mt-3 border-t border-stone-200 pt-2.5 flex flex-wrap items-center justify-between gap-2">
                        <span className="text-xs text-[#6B6560]">
                          Question idea: &ldquo;{msg.suggestedVisitQuestion}&rdquo;
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            onAddVisitPrepItem(
                              msg.suggestedVisitQuestion!,
                              'question',
                              'Suggested by Sia'
                            )
                          }
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#2D6A5E] hover:underline whitespace-nowrap shrink-0"
                        >
                          <BookmarkPlus className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>Save to visit prep</span>
                        </button>
                      </div>
                    )}
                  </div>

                  {msg.proposedMemory && msg.memoryDecision === null && (
                    <div className="rounded-xl border border-stone-200 bg-[#F3F1ED] p-3.5 text-sm">
                      <p className="font-medium text-[#1C1917]">
                        Save to your memory vault? ({CATEGORY_LABELS[msg.proposedMemory.category]})
                      </p>
                      <p className="mt-1 text-xs text-[#6B6560]">
                        {msg.proposedMemory.label}: &ldquo;{msg.proposedMemory.value}&rdquo; — {msg.proposedMemory.rationale}
                      </p>
                      <div className="mt-2.5 flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() =>
                            onMemoryDecision(msg.id, 'accepted', msg.proposedMemory!)
                          }
                          className="rounded-lg bg-[#2D6A5E] px-3 py-1.5 text-xs font-medium text-white hover:bg-[#23544B]"
                        >
                          Confirm &amp; save
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            onMemoryDecision(msg.id, 'declined', msg.proposedMemory!)
                          }
                          className="rounded-lg border border-stone-300 bg-white px-3 py-1.5 text-xs font-medium text-[#1C1917] hover:bg-stone-50"
                        >
                          Keep in this chat only
                        </button>
                      </div>
                    </div>
                  )}

                  {msg.proposedMemory && msg.memoryDecision === 'accepted' && (
                    <p className="text-xs text-[#2D6A5E] flex items-center gap-1">
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Saved to your memory vault ({msg.proposedMemory.label}).</span>
                    </p>
                  )}

                  {msg.proposedMemory && msg.memoryDecision === 'declined' && (
                    <p className="text-xs text-[#6B6560]">
                      Not saved across chats — kept only in this conversation.
                    </p>
                  )}
                </article>
              );
            })}

            {isLoading && (
              <div
                aria-live="polite"
                className="flex items-center gap-2 text-sm text-[#6B6560] py-2"
              >
                <span className="inline-block h-2 w-2 rounded-full bg-[#2D6A5E] animate-pulse" />
                <span>Sia is thinking carefully…</span>
              </div>
            )}

            {errorMessage && (
              <div
                role="alert"
                className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950 flex items-start gap-2.5"
              >
                <AlertTriangle className="h-4 w-4 text-amber-700 shrink-0 mt-0.5" aria-hidden="true" />
                <div>
                  <p className="font-medium">Unable to reach Sia right now</p>
                  <p className="mt-0.5 text-xs text-amber-900">{errorMessage}</p>
                </div>
              </div>
            )}
          </div>

          {/* Composer */}
          <form
            onSubmit={handleSubmit}
            className="border-t border-stone-200 p-3 sm:p-4 bg-[#FAF9F7] rounded-b-2xl"
          >
            {attachment && (
              <div className="mb-2.5 flex items-center justify-between rounded-lg border border-stone-200 bg-white px-3 py-2 text-xs text-[#1C1917]">
                <span className="truncate">Attached: {attachment.name}</span>
                <button
                  type="button"
                  onClick={() => setAttachment(null)}
                  aria-label="Remove attachment"
                  className="text-[#6B6560] hover:text-[#1C1917] p-1"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            )}

            <div className="flex items-end gap-2">
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*,.txt,.csv,.json"
                onChange={handleFileSelect}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                aria-label="Attach lab report image or text file"
                title="Attach report or text"
                className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-stone-300 bg-white text-[#6B6560] hover:bg-stone-50 hover:text-[#1C1917] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D6A5E]"
              >
                <Paperclip className="h-4 w-4" aria-hidden="true" />
              </button>

              <label htmlFor="sia-chat-input" className="sr-only">
                Message Sia
              </label>
              <textarea
                id="sia-chat-input"
                rows={2}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    void handleSubmit(e);
                  }
                }}
                placeholder={
                  needsMemoryChoice
                    ? 'Choose whether to continue with saved context above, or start typing…'
                    : 'Talk to Sia in English, Hindi, or Hinglish—about anything on your mind…'
                }
                className="flex-1 resize-none rounded-xl border border-stone-300 bg-white px-3.5 py-2.5 text-[15px] text-[#1C1917] placeholder:text-[#6B6560]/70 focus:border-[#2D6A5E] focus:outline-none focus:ring-2 focus:ring-[#2D6A5E]/20"
              />

              <button
                type="submit"
                disabled={isLoading || (!draft.trim() && !attachment)}
                aria-label="Send message"
                className="inline-flex h-11 items-center gap-1.5 rounded-xl bg-[#2D6A5E] px-4 text-sm font-medium text-white transition-colors hover:bg-[#23544B] disabled:opacity-40 disabled:cursor-not-allowed whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#2D6A5E]"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
                <span className="hidden sm:inline">Send</span>
              </button>
            </div>
            <p className="mt-2 text-[11px] text-[#6B6560]">
              Sia adapts its persona to your situation while keeping safety, privacy, and accuracy first. Not a licensed doctor, lawyer, or emergency service.
            </p>
          </form>
        </section>

        {/* Right Rail: Current-Chat Working Summary & Doctor-Visit Prep */}
        <aside
          aria-label="Current chat summary and visit preparation"
          className={`lg:col-span-4 space-y-5 ${
            showMobileSummary ? 'block' : 'hidden lg:block'
          }`}
        >
          {/* Current-Chat Summary Card */}
          <div className="rounded-2xl border border-stone-200 bg-white p-5">
            <div className="flex items-center justify-between gap-2 mb-3">
              <h2 className="font-display text-lg font-medium text-[#1C1917]">
                This conversation
              </h2>
              <button
                type="button"
                onClick={onResetChatSummary}
                aria-label="Clear current chat summary"
                className="inline-flex items-center gap-1 text-xs text-[#6B6560] hover:text-[#1C1917]"
              >
                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Clear</span>
              </button>
            </div>

            <div className="space-y-3 text-sm">
              <div>
                <p className="text-xs font-medium text-[#6B6560]">Main focus</p>
                <p className="mt-0.5 text-[#1C1917]">
                  {currentChatSummary.mainConcern || 'Nothing summarized yet'}
                </p>
              </div>

              {currentChatSummary.sharedDetails.length > 0 && (
                <div>
                  <p className="text-xs font-medium text-[#6B6560]">Details shared here</p>
                  <ul className="mt-1 list-disc space-y-1 pl-4 text-xs text-[#292524]">
                    {currentChatSummary.sharedDetails.map((item, idx) => (
                      <li key={idx}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}

              {currentChatSummary.openQuestion && (
                <div>
                  <p className="text-xs font-medium text-[#6B6560]">Open follow-up</p>
                  <p className="mt-0.5 text-xs text-[#292524]">
                    {currentChatSummary.openQuestion}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* Clinician Visit Prep Organizer */}
          <div className="rounded-2xl border border-stone-200 bg-white p-5">
            <div className="flex items-center justify-between gap-2 mb-3">
              <h2 className="font-display text-lg font-medium text-[#1C1917]">
                Clinician visit prep
              </h2>
              <button
                type="button"
                onClick={() => void handleCopyVisitPrep()}
                className="inline-flex items-center gap-1 rounded-lg border border-stone-300 bg-[#FAF9F7] px-2.5 py-1 text-xs font-medium text-[#1C1917] hover:bg-stone-100 whitespace-nowrap"
              >
                {copiedPrep ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-[#2D6A5E]" aria-hidden="true" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <ClipboardCopy className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Copy summary</span>
                  </>
                )}
              </button>
            </div>

            <p className="text-xs text-[#6B6560] mb-3">
              Collect questions and symptom timeline notes to bring to an appointment. Nothing is ever sent externally.
            </p>

            <form onSubmit={handleAddPrep} className="flex gap-2 mb-3">
              <label htmlFor="visit-prep-input" className="sr-only">
                Add question for your clinician
              </label>
              <input
                id="visit-prep-input"
                type="text"
                value={newPrepText}
                onChange={(e) => setNewPrepText(e.target.value)}
                placeholder="Add a question for your doctor…"
                className="flex-1 rounded-lg border border-stone-300 bg-[#FAF9F7] px-3 py-1.5 text-xs text-[#1C1917] focus:border-[#2D6A5E] focus:outline-none"
              />
              <button
                type="submit"
                className="rounded-lg bg-[#1C1917] px-3 py-1.5 text-xs font-medium text-white hover:bg-stone-800 whitespace-nowrap"
              >
                Add
              </button>
            </form>

            {visitPrepItems.length === 0 ? (
              <p className="text-xs text-[#6B6560] py-2">
                No questions saved yet. Add one above or save suggestions from Sia or Report Explainer.
              </p>
            ) : (
              <ul className="divide-y divide-stone-100">
                {visitPrepItems.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-start justify-between gap-2 py-2.5 text-xs"
                  >
                    <div>
                      <p className="text-[#1C1917] leading-relaxed">{item.text}</p>
                      <span className="text-[11px] text-[#6B6560]">
                        {item.sourceLabel} · <span className="tabular-nums">{item.createdAt}</span>
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemoveVisitPrepItem(item.id)}
                      aria-label={`Remove visit prep item: ${item.text}`}
                      className="text-[#6B6560] hover:text-[#9D4D5D] p-1 shrink-0"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </aside>
      </div>
    </div>
  );
}
