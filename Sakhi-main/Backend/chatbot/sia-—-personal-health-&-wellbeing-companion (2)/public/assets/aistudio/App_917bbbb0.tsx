import React, { useEffect, useMemo, useState } from 'react';
import { CompanionView } from './components/CompanionView';
import { CycleLogsView } from './components/CycleLogsView';
import { MemoryPrivacyView } from './components/MemoryPrivacyView';
import { ProactivePromptBanner } from './components/ProactivePromptBanner';
import { ReportExplainerView } from './components/ReportExplainerView';
import { TopNav } from './components/TopNav';
import type {
  ChatAttachment,
  ChatMessage,
  ConversationMode,
  CurrentChatSummary,
  CycleLogEntry,
  MedicalReportAnalysis,
  ProposedMemorySave,
  SavedMemoryItem,
  SessionContextMode,
  SiaSettings,
  VisitPrepItem,
  WearableSummaryState,
  WorkspaceTab,
} from './types/sia';
import {
  analyzeCycleAndPatterns,
  buildPermittedContextPayload,
  detectUrgentSafetyKeywords,
  formatVisitPrepExport,
} from './utils/healthLogic';
import {
  clearAllPersistedState,
  loadPersistedState,
  savePersistedState,
  type PersistedSiaState,
} from './utils/storage';

const EMPTY_CHAT_SUMMARY: CurrentChatSummary = {
  mainConcern: '',
  sharedDetails: [],
  alreadyExplained: [],
  openQuestion: '',
};

function formatTimeNow(): string {
  return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
}

function getInitialSessionContextMode(state: PersistedSiaState): SessionContextMode {
  if (typeof window !== 'undefined') {
    const params = new URLSearchParams(window.location.search);
    if (params.get('autostart') === '1') {
      return 'fresh';
    }
  }

  const hasSavedContext =
    state.savedMemories.length > 0 ||
    state.cycleLogs.length > 0 ||
    state.wearable.connected;

  if (!hasSavedContext) return 'fresh';
  if (state.settings.sessionPreference === 'always_continue') return 'saved';
  if (state.settings.sessionPreference === 'always_fresh') return 'fresh';
  return 'undecided';
}

export default function App() {
  const [persisted, setPersisted] = useState<PersistedSiaState>(() => loadPersistedState());
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('companion');

  // Session-only chat state
  const [sessionContextMode, setSessionContextMode] = useState<SessionContextMode>(() =>
    getInitialSessionContextMode(loadPersistedState())
  );
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [currentChatSummary, setCurrentChatSummary] =
    useState<CurrentChatSummary>(EMPTY_CHAT_SUMMARY);
  const [isChatLoading, setIsChatLoading] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);
  const [proactiveBannerDismissed, setProactiveBannerDismissed] = useState(false);

  useEffect(() => {
    savePersistedState(persisted);
  }, [persisted]);

  const hasSavedContextAvailable =
    persisted.savedMemories.length > 0 ||
    persisted.cycleLogs.length > 0 ||
    persisted.wearable.connected;

  const todayIso = new Date().toISOString().slice(0, 10);

  const cycleObservation = useMemo(
    () =>
      analyzeCycleAndPatterns(
        persisted.cycleLogs,
        persisted.settings.memoryPermissions.wearablePatterns ? persisted.wearable : null,
        todayIso
      ),
    [persisted.cycleLogs, persisted.wearable, persisted.settings.memoryPermissions.wearablePatterns, todayIso]
  );

  const visitPrepExportText = useMemo(
    () =>
      formatVisitPrepExport(
        persisted.visitPrepItems,
        persisted.cycleLogs,
        persisted.settings.memoryPermissions.cycleDates ||
          persisted.settings.memoryPermissions.symptomsAndNotes
      ),
    [persisted.visitPrepItems, persisted.cycleLogs, persisted.settings.memoryPermissions]
  );

  const handleChooseSessionContext = (mode: 'saved' | 'fresh') => {
    setSessionContextMode(mode);
    const confirmationText =
      mode === 'fresh'
        ? "Of course. I'll use what you share in this chat, and I won't rely on your saved context for this conversation."
        : "Got it — I'll use only the saved details and categories you've approved for this conversation. You can switch back to fresh anytime.";

    setMessages((prev) => [
      ...prev,
      {
        id: `sys-${Date.now()}`,
        role: 'system_notice',
        text: confirmationText,
        timestamp: formatTimeNow(),
      },
    ]);
  };

  const handleNewChat = () => {
    setMessages([]);
    setCurrentChatSummary(EMPTY_CHAT_SUMMARY);
    setChatError(null);
    setActiveTab('companion');

    if (!hasSavedContextAvailable) {
      setSessionContextMode('fresh');
    } else if (persisted.settings.sessionPreference === 'always_continue') {
      setSessionContextMode('saved');
    } else if (persisted.settings.sessionPreference === 'always_fresh') {
      setSessionContextMode('fresh');
    } else {
      setSessionContextMode('undecided');
    }
  };

  const handleSendMessage = async (
    rawText: string,
    attachment?: ChatAttachment | null
  ) => {
    const text = rawText.trim();
    if (!text && !attachment) return;

    // Never leak saved context if the user has not explicitly opted in yet
    const effectiveMode: SessionContextMode =
      sessionContextMode === 'undecided' ? 'fresh' : sessionContextMode;
    if (sessionContextMode === 'undecided') {
      setSessionContextMode('fresh');
    }

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: text || `Please review ${attachment?.name ?? 'this attachment'}.`,
      timestamp: formatTimeNow(),
      attachmentName: attachment?.name ?? null,
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setChatError(null);
    setIsChatLoading(true);

    const immediateSafety = detectUrgentSafetyKeywords(text);

    const permittedContext = buildPermittedContextPayload({
      sessionContextMode: effectiveMode,
      currentChatSummary,
      savedMemories: persisted.savedMemories,
      memoryPermissions: persisted.settings.memoryPermissions,
      cycleLogs: persisted.cycleLogs,
      wearable: persisted.wearable,
    });

    try {
      const res = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: text,
          history: messages.map((m) => ({ role: m.role, text: m.text })),
          permittedContext,
          languagePref: persisted.settings.languagePreference,
          stylePref: persisted.settings.stylePreference,
          allowLightPlayfulness: persisted.settings.allowLightPlayfulness,
          attachment: attachment ?? undefined,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Sia could not respond right now.');
      }

      if (data.updatedChatSummary) {
        setCurrentChatSummary({
          mainConcern: data.updatedChatSummary.mainConcern ?? currentChatSummary.mainConcern,
          sharedDetails: Array.isArray(data.updatedChatSummary.sharedDetails)
            ? data.updatedChatSummary.sharedDetails
            : currentChatSummary.sharedDetails,
          alreadyExplained: Array.isArray(data.updatedChatSummary.alreadyExplained)
            ? data.updatedChatSummary.alreadyExplained
            : currentChatSummary.alreadyExplained,
          openQuestion: data.updatedChatSummary.openQuestion ?? '',
        });
      }

      const siaMsg: ChatMessage = {
        id: `s-${Date.now()}`,
        role: 'sia',
        text: data.reply,
        timestamp: formatTimeNow(),
        mode: (data.activeMode as ConversationMode) || 'Companion',
        urgentSafety: data.urgentSafety || immediateSafety,
        citations: Array.isArray(data.citations) ? data.citations : [],
        proposedMemory: data.proposedMemory ?? null,
        memoryDecision: data.proposedMemory ? null : undefined,
        suggestedVisitQuestion: data.suggestedVisitQuestion ?? null,
      };

      setMessages((prev) => [...prev, siaMsg]);
    } catch (err) {
      const errMsg =
        err instanceof Error ? err.message : 'Unable to reach Sia right now.';
      setChatError(errMsg);

      // Even if the network/API call fails, still display deterministic safety guidance immediately if triggered
      if (immediateSafety) {
        setMessages((prev) => [
          ...prev,
          {
            id: `safety-${Date.now()}`,
            role: 'sia',
            text: immediateSafety.guidance,
            timestamp: formatTimeNow(),
            mode: 'Safety support',
            urgentSafety: immediateSafety,
          },
        ]);
      }
    } finally {
      setIsChatLoading(false);
    }
  };

  const handleMemoryDecision = (
    messageId: string,
    decision: 'accepted' | 'declined',
    proposal: ProposedMemorySave
  ) => {
    setMessages((prev) =>
      prev.map((m) => (m.id === messageId ? { ...m, memoryDecision: decision } : m))
    );

    if (decision === 'accepted') {
      const newItem: SavedMemoryItem = {
        id: `mem-${Date.now()}`,
        category: proposal.category,
        label: proposal.label,
        value: proposal.value,
        savedAt: new Date().toISOString().slice(0, 10),
        confirmedByUser: true,
      };
      setPersisted((prev) => ({
        ...prev,
        savedMemories: [newItem, ...prev.savedMemories],
      }));
    }
  };

  const handleUpdateSettings = (next: SiaSettings) => {
    setPersisted((prev) => ({ ...prev, settings: next }));
  };

  const handleAddCycleLog = (entry: Omit<CycleLogEntry, 'id'>) => {
    const nextEntry: CycleLogEntry = {
      ...entry,
      id: `log-${Date.now()}`,
    };
    setPersisted((prev) => ({
      ...prev,
      cycleLogs: [nextEntry, ...prev.cycleLogs],
    }));
  };

  const handleDeleteCycleLog = (id: string) => {
    setPersisted((prev) => ({
      ...prev,
      cycleLogs: prev.cycleLogs.filter((l) => l.id !== id),
    }));
  };

  const handleUpdateWearable = (next: WearableSummaryState) => {
    setPersisted((prev) => ({ ...prev, wearable: next }));
  };

  const handleToggleWearablePermission = (enabled: boolean) => {
    setPersisted((prev) => ({
      ...prev,
      settings: {
        ...prev.settings,
        memoryPermissions: {
          ...prev.settings.memoryPermissions,
          wearablePatterns: enabled,
        },
      },
    }));
  };

  const handleDiscussPatternWithSia = (prompt: string) => {
    setActiveTab('companion');
    void handleSendMessage(prompt);
  };

  const handleSaveReportAnalysis = (report: MedicalReportAnalysis) => {
    setPersisted((prev) => ({
      ...prev,
      reports: [report, ...prev.reports].slice(0, 10),
    }));
  };

  const handleAddVisitPrepItem = (
    text: string,
    type: 'question' | 'symptom_note',
    sourceLabel: string
  ) => {
    const item: VisitPrepItem = {
      id: `vp-${Date.now()}`,
      type,
      text,
      createdAt: new Date().toISOString().slice(0, 10),
      sourceLabel,
    };
    setPersisted((prev) => ({
      ...prev,
      visitPrepItems: [item, ...prev.visitPrepItems],
    }));
  };

  const handleRemoveVisitPrepItem = (id: string) => {
    setPersisted((prev) => ({
      ...prev,
      visitPrepItems: prev.visitPrepItems.filter((i) => i.id !== id),
    }));
  };

  const handleAddMemory = (item: Omit<SavedMemoryItem, 'id' | 'savedAt'>) => {
    const newItem: SavedMemoryItem = {
      ...item,
      id: `mem-${Date.now()}`,
      savedAt: new Date().toISOString().slice(0, 10),
    };
    setPersisted((prev) => ({
      ...prev,
      savedMemories: [newItem, ...prev.savedMemories],
    }));
  };

  const handleUpdateMemory = (id: string, value: string) => {
    setPersisted((prev) => ({
      ...prev,
      savedMemories: prev.savedMemories.map((m) =>
        m.id === id ? { ...m, value } : m
      ),
    }));
  };

  const handleDeleteMemory = (id: string) => {
    setPersisted((prev) => ({
      ...prev,
      savedMemories: prev.savedMemories.filter((m) => m.id !== id),
    }));
  };

  const handleWipeAllMemories = () => {
    const empty = clearAllPersistedState();
    setPersisted((prev) => ({
      ...prev,
      savedMemories: empty.savedMemories,
    }));
    setSessionContextMode('fresh');
  };

  const handleExportAllData = () => {
    const blob = new Blob([JSON.stringify(persisted, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `sia-personal-export-${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
  };

  const showProactiveBanner =
    persisted.settings.inAppPromptsEnabled &&
    !proactiveBannerDismissed &&
    activeTab === 'companion';

  return (
    <div className="min-h-screen bg-[#FAF9F7] text-[#1C1917]">
      <TopNav
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onNewChat={handleNewChat}
      />

      <ProactivePromptBanner
        visible={showProactiveBanner}
        onUpdateCycle={() => {
          setProactiveBannerDismissed(true);
          setActiveTab('cycle');
        }}
        onDismiss={() => setProactiveBannerDismissed(true)}
      />

      <main>
        {activeTab === 'companion' && (
          <CompanionView
            messages={messages}
            isLoading={isChatLoading}
            errorMessage={chatError}
            sessionContextMode={sessionContextMode}
            hasSavedContextAvailable={hasSavedContextAvailable}
            savedMemoriesCount={persisted.savedMemories.length}
            languagePref={persisted.settings.languagePreference}
            stylePref={persisted.settings.stylePreference}
            currentChatSummary={currentChatSummary}
            visitPrepItems={persisted.visitPrepItems}
            visitPrepExportText={visitPrepExportText}
            onChooseSessionContext={handleChooseSessionContext}
            onChangeLanguage={(languagePreference) =>
              handleUpdateSettings({ ...persisted.settings, languagePreference })
            }
            onChangeStyle={(stylePreference) =>
              handleUpdateSettings({ ...persisted.settings, stylePreference })
            }
            onSendMessage={handleSendMessage}
            onMemoryDecision={handleMemoryDecision}
            onAddVisitPrepItem={handleAddVisitPrepItem}
            onRemoveVisitPrepItem={handleRemoveVisitPrepItem}
            onResetChatSummary={() => setCurrentChatSummary(EMPTY_CHAT_SUMMARY)}
            onOpenPrivacyTab={() => setActiveTab('privacy')}
          />
        )}

        {activeTab === 'cycle' && (
          <CycleLogsView
            logs={persisted.cycleLogs}
            wearable={persisted.wearable}
            wearablePermissionEnabled={persisted.settings.memoryPermissions.wearablePatterns}
            observation={cycleObservation}
            onAddLog={handleAddCycleLog}
            onDeleteLog={handleDeleteCycleLog}
            onUpdateWearable={handleUpdateWearable}
            onToggleWearablePermission={handleToggleWearablePermission}
            onDiscussPatternWithSia={handleDiscussPatternWithSia}
          />
        )}

        {activeTab === 'reports' && (
          <ReportExplainerView
            reports={persisted.reports}
            onSaveReportAnalysis={handleSaveReportAnalysis}
            onAddVisitPrepQuestion={(question, sourceLabel) =>
              handleAddVisitPrepItem(question, 'question', sourceLabel)
            }
          />
        )}

        {activeTab === 'privacy' && (
          <MemoryPrivacyView
            settings={persisted.settings}
            savedMemories={persisted.savedMemories}
            onUpdateSettings={handleUpdateSettings}
            onAddMemory={handleAddMemory}
            onUpdateMemory={handleUpdateMemory}
            onDeleteMemory={handleDeleteMemory}
            onWipeAllMemories={handleWipeAllMemories}
            onExportAllData={handleExportAllData}
          />
        )}
      </main>
    </div>
  );
}
