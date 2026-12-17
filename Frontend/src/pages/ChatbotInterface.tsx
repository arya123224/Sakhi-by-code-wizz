import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Moon, Plus, SlidersHorizontal, Sun } from 'lucide-react';
import { BackendConfigModal } from '../components/chat/BackendConfigModal';
import { ChatComposer } from '../components/chat/ChatComposer';
import { FairyCompanion } from '../components/chat/FairyCompanion';
import { MessageItem } from '../components/chat/MessageItem';
import { StarrySkyCanvas, type LiveFairyMotion } from '../components/chat/StarrySkyCanvas';
import type {
  AppearanceConfig,
  BackendConfig,
  ChatMessage,
  ChatPersona,
  FairyAnchorTarget,
  FairyMood,
  PersonaModePreference,
  RectBox,
  SkyTheme,
} from '../types/chat';
import { formatTimeLabel, sendChatRequestWithMeta } from '../utils/chatAdapter';
import { getActiveSession } from '../utils/authLogic';
import { computeFairyAnchor, getFairyPixelSize } from '../utils/fairyFlight';
import { resolveInitialTheme, THEME_STORAGE_KEY } from '../utils/theme';

const STARTER_PROMPTS = [
  'Tell me about women\'s health and wellness',
  'How can you help me track my cycle?',
  'I need support with emotional wellbeing',
];

const DEFAULT_BACKEND_CONFIG: BackendConfig = {
  mode: 'custom',
  endpointUrl: import.meta.env.VITE_API_URL
    ? `${import.meta.env.VITE_API_URL.replace(/\/$/, '')}/chatbot/chat`
    : '/api/chatbot/chat',
  authToken: '',
  requestMessageField: 'message',
  responseReplyPath: 'reply',
};

const DEFAULT_APPEARANCE: AppearanceConfig = {
  fairyScale: 'minimal',
  stardust: 'balanced',
  showClouds: true,
};

function toRectBox(el: HTMLElement | null): RectBox | null {
  if (!el) return null;
  const r = el.getBoundingClientRect();
  if (r.width === 0 && r.height === 0) return null;
  return {
    left: r.left,
    top: r.top,
    right: r.right,
    bottom: r.bottom,
    width: r.width,
    height: r.height,
  };
}

const SAKHI_SIA_CHAT_KEY = 'sakhi_sia_chat_history';

export function ChatbotInterface() {
  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    try {
      const saved = window.localStorage.getItem(SAKHI_SIA_CHAT_KEY);
      if (saved) {
        const parsed = JSON.parse(saved);
        if (Array.isArray(parsed) && parsed.length > 0) {
          return parsed.map((m: ChatMessage) => ({
            ...m,
            status: m.status === 'streaming' ? 'complete' : m.status,
          }));
        }
      }
    } catch {
      // Storage access error
    }
    return [];
  });
  const [draft, setDraft] = useState('');
  const [composerFocused, setComposerFocused] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [fairyMood, setFairyMood] = useState<FairyMood>('idle');
  const [focusedMessageId, setFocusedMessageId] = useState<string | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [personaPreference, setPersonaPreference] = useState<PersonaModePreference>('auto');
  const [activePersona, setActivePersona] = useState<ChatPersona>(() => {
    const lastAssistant = [...messages].reverse().find((m) => m.role === 'assistant');
    return lastAssistant?.persona === 'maya' ? 'maya' : 'sia';
  });

  useEffect(() => {
    try {
      if (messages && messages.length > 0) {
        window.localStorage.setItem(SAKHI_SIA_CHAT_KEY, JSON.stringify(messages));
      }
    } catch {
      // Storage access error
    }
  }, [messages]);

  const [backendConfig, setBackendConfig] = useState<BackendConfig>(DEFAULT_BACKEND_CONFIG);
  const [appearance, setAppearance] = useState<AppearanceConfig>(DEFAULT_APPEARANCE);
  const [theme, setTheme] = useState<SkyTheme>(() => {
    try {
      return resolveInitialTheme(window.localStorage.getItem(THEME_STORAGE_KEY));
    } catch {
      return 'night';
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', theme === 'night');
    root.dataset.theme = theme;
    try {
      window.localStorage.setItem(THEME_STORAGE_KEY, theme);
    } catch {
      // Ignore storage access errors
    }
  }, [theme]);

  const [fairyTarget, setFairyTarget] = useState<FairyAnchorTarget>(() => ({
    x: typeof window !== 'undefined' ? window.innerWidth * 0.5 + 150 : 720,
    y: typeof window !== 'undefined' ? window.innerHeight * 0.34 : 300,
    facing: 'left',
  }));

  const fairyMotionRef = useRef<LiveFairyMotion>({
    x: fairyTarget.x,
    y: fairyTarget.y,
    vx: 0,
    vy: 0,
    mood: 'idle',
  });

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const welcomeHeadingRef = useRef<HTMLHeadingElement | null>(null);
  const composerRef = useRef<HTMLFormElement | null>(null);
  const bubbleRefs = useRef<Map<string, HTMLDivElement>>(new Map());
  const abortControllerRef = useRef<AbortController | null>(null);
  const streamTimerRef = useRef<number | null>(null);
  const turnCounterRef = useRef(0);

  const registerBubbleRef = useCallback((id: string, node: HTMLDivElement | null) => {
    if (node) {
      bubbleRefs.current.set(id, node);
    } else {
      bubbleRefs.current.delete(id);
    }
  }, []);

  const clearStreamingTimer = useCallback(() => {
    if (streamTimerRef.current !== null) {
      window.clearInterval(streamTimerRef.current);
      streamTimerRef.current = null;
    }
  }, []);

  const updateFairyAnchor = useCallback(() => {
    const viewport = { width: window.innerWidth, height: window.innerHeight };
    const fairySize = getFairyPixelSize(appearance.fairyScale);

    let anchorRole: 'user' | 'assistant' | 'composer' | 'welcome' = 'welcome';
    let rect: RectBox | null = null;

    if (fairyMood === 'listening') {
      anchorRole = 'composer';
      rect = toRectBox(composerRef.current);
    } else if (focusedMessageId) {
      const targetMsg = messages.find((m) => m.id === focusedMessageId);
      const bubbleEl = bubbleRefs.current.get(focusedMessageId) ?? null;
      if (targetMsg && bubbleEl) {
        anchorRole = targetMsg.role;
        rect = toRectBox(bubbleEl);
      } else if (messages.length === 0) {
        anchorRole = 'welcome';
        rect = toRectBox(welcomeHeadingRef.current);
      }
    } else if (messages.length === 0) {
      anchorRole = 'welcome';
      rect = toRectBox(welcomeHeadingRef.current);
    } else {
      const latest = messages[messages.length - 1];
      anchorRole = latest.role;
      rect = toRectBox(bubbleRefs.current.get(latest.id) ?? null);
    }

    const next = computeFairyAnchor({
      mood: fairyMood,
      anchorRole,
      rect,
      viewport,
      fairySize,
    });

    setFairyTarget((prev) => {
      if (
        Math.abs(prev.x - next.x) < 1 &&
        Math.abs(prev.y - next.y) < 1 &&
        prev.facing === next.facing
      ) {
        return prev;
      }
      return next;
    });
  }, [appearance.fairyScale, fairyMood, focusedMessageId, messages]);

  useEffect(() => {
    if (isGenerating) return;

    if (draft.trim().length > 0 || (composerFocused && messages.length === 0)) {
      setFairyMood('listening');
    } else if (messages.length > 0) {
      setFairyMood('perched');
    } else {
      setFairyMood('idle');
    }
  }, [draft, composerFocused, isGenerating, messages.length]);

  useLayoutEffect(() => {
    updateFairyAnchor();
    const raf = window.requestAnimationFrame(updateFairyAnchor);
    return () => window.cancelAnimationFrame(raf);
  }, [updateFairyAnchor]);

  useEffect(() => {
    const onResize = () => {
      const scroller = scrollContainerRef.current;
      if (scroller && messages.length > 0) {
        scroller.scrollTop = scroller.scrollHeight;
      }
      updateFairyAnchor();
    };
    window.addEventListener('resize', onResize);

    const scroller = scrollContainerRef.current;
    const onScroll = () => updateFairyAnchor();
    scroller?.addEventListener('scroll', onScroll, { passive: true });

    return () => {
      window.removeEventListener('resize', onResize);
      scroller?.removeEventListener('scroll', onScroll);
    };
  }, [messages.length, updateFairyAnchor]);

  useEffect(() => {
    const scroller = scrollContainerRef.current;
    if (!scroller || messages.length === 0) return;
    scroller.scrollTo({
      top: scroller.scrollHeight,
      behavior: 'smooth',
    });
    const timer = window.setTimeout(updateFairyAnchor, 220);
    return () => window.clearTimeout(timer);
  }, [messages.length, updateFairyAnchor]);

  useEffect(() => {
    return () => {
      abortControllerRef.current?.abort();
      clearStreamingTimer();
    };
  }, [clearStreamingTimer]);

  const stopGeneration = useCallback(() => {
    abortControllerRef.current?.abort();
    abortControllerRef.current = null;
    clearStreamingTimer();
    setIsGenerating(false);
    setMessages((prev) =>
      prev.map((m) =>
        m.status === 'streaming'
          ? {
              ...m,
              content: m.content || 'Reply stopped.',
              status: 'complete',
            }
          : m
      )
    );
    setFairyMood('perched');
  }, [clearStreamingTimer]);

  const runReplyFlow = useCallback(
    async (userText: string, historyForRequest: ChatMessage[], userMsgId: string) => {
      abortControllerRef.current?.abort();
      clearStreamingTimer();

      const controller = new AbortController();
      abortControllerRef.current = controller;

      setIsGenerating(true);
      setFocusedMessageId(userMsgId);
      setFairyMood('thinking');

      const assistantId = `assistant-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      const turnIndex = turnCounterRef.current;
      turnCounterRef.current += 1;

      try {
        const activeUser = getActiveSession();
        const chatResult = await sendChatRequestWithMeta({
          config: backendConfig,
          userText,
          history: historyForRequest,
          turnIndex,
          previousPersona: activePersona,
          personaPreference,
          userId: activeUser?.id || activeUser?.email,
          signal: controller.signal,
        });

        if (controller.signal.aborted) return;

        setActivePersona(chatResult.persona);

        const assistantMsg: ChatMessage = {
          id: assistantId,
          role: 'assistant',
          content: '',
          timestamp: formatTimeLabel(new Date()),
          status: 'streaming',
          persona: chatResult.persona,
        };

        setMessages((prev) => [...prev, assistantMsg]);
        setFocusedMessageId(assistantId);
        setFairyMood('replying');

        const tokens = chatResult.reply.split(/(\s+)/);
        let cursor = 0;

        streamTimerRef.current = window.setInterval(() => {
          cursor = Math.min(tokens.length, cursor + 3);
          const nextContent = tokens.slice(0, cursor).join('');
          const done = cursor >= tokens.length;

          setMessages((prev) =>
            prev.map((m) =>
              m.id === assistantId
                ? {
                    ...m,
                    content: nextContent,
                    status: done ? 'complete' : 'streaming',
                  }
                : m
            )
          );

          if (done) {
            clearStreamingTimer();
            setIsGenerating(false);
            setFairyMood('perched');
            window.requestAnimationFrame(updateFairyAnchor);
          }
        }, 32);
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') {
          return;
        }
        const reason =
          err instanceof Error ? err.message : 'Unable to reach the chatbot backend.';
        const errorMsg: ChatMessage = {
          id: assistantId,
          role: 'assistant',
          content: `Could not fetch a reply: ${reason}`,
          timestamp: formatTimeLabel(new Date()),
          status: 'error',
        };
        setMessages((prev) => [...prev, errorMsg]);
        setFocusedMessageId(assistantId);
        setIsGenerating(false);
        setFairyMood('perched');
      }
    },
    [activePersona, backendConfig, clearStreamingTimer, personaPreference, updateFairyAnchor]
  );

  const handleSend = useCallback(
    (overrideText?: string) => {
      const text = (overrideText ?? draft).trim();
      if (!text || isGenerating) return;

      const userMsg: ChatMessage = {
        id: `user-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        role: 'user',
        content: text,
        timestamp: formatTimeLabel(new Date()),
        status: 'complete',
      };

      const historySnapshot = [...messages];
      setMessages((prev) => [...prev, userMsg]);
      if (!overrideText) {
        setDraft('');
      }

      void runReplyFlow(text, historySnapshot, userMsg.id);
    },
    [draft, isGenerating, messages, runReplyFlow]
  );

  const handleRetry = useCallback(
    (failedMsg: ChatMessage) => {
      if (isGenerating) return;
      const idx = messages.findIndex((m) => m.id === failedMsg.id);
      if (idx <= 0) return;

      let precedingUser: ChatMessage | null = null;
      for (let i = idx - 1; i >= 0; i--) {
        if (messages[i].role === 'user') {
          precedingUser = messages[i];
          break;
        }
      }
      if (!precedingUser) return;

      const trimmedHistory = messages.slice(0, idx);
      setMessages(trimmedHistory);
      void runReplyFlow(precedingUser.content, trimmedHistory.slice(0, -1), precedingUser.id);
    },
    [isGenerating, messages, runReplyFlow]
  );

  const handleNewChat = useCallback(() => {
    abortControllerRef.current?.abort();
    clearStreamingTimer();
    setIsGenerating(false);
    setMessages([]);
    try {
      window.localStorage.removeItem(SAKHI_SIA_CHAT_KEY);
    } catch {
      // Storage access error
    }
    setDraft('');
    setFocusedMessageId(null);
    setFairyMood('idle');
    setActivePersona('sia');
  }, [clearStreamingTimer]);

  const handleFocusMessage = useCallback(
    (msg: ChatMessage) => {
      if (isGenerating) return;
      setFocusedMessageId(msg.id);
      setFairyMood('perched');
    },
    [isGenerating]
  );

  const activeMessageId =
    fairyMood === 'listening'
      ? null
      : focusedMessageId ?? (messages.length > 0 ? messages[messages.length - 1].id : null);

  return (
    <div
      data-sky-theme={theme}
      className="relative flex h-dvh w-full flex-col overflow-hidden bg-[#F8E1E8] text-[#2A1F2D] transition-colors duration-300 dark:bg-[#080912] dark:text-[#F3F4F8]"
    >
      <StarrySkyCanvas
        fairyMotionRef={fairyMotionRef}
        stardust={appearance.stardust}
        showClouds={appearance.showClouds}
        theme={theme}
      />

      <FairyCompanion
        target={fairyTarget}
        mood={fairyMood}
        scalePreset={appearance.fairyScale}
        theme={theme}
        fairyMotionRef={fairyMotionRef}
      />

      <header className="relative z-30 flex h-14 shrink-0 items-center justify-between gap-2 sm:gap-6 border-b border-[#2A1F2D]/[0.08] bg-[#FFF8FA]/68 px-3.5 sm:px-6 backdrop-blur-md transition-colors duration-300 dark:border-white/[0.06] dark:bg-[#080912]/55">
        <div className="flex items-center gap-2 shrink-0">
          <span className="font-display text-lg font-medium tracking-tight text-[#251A28] dark:text-[#FAFBFD] whitespace-nowrap">
            {activePersona === 'maya' ? 'Dr. Maya' : 'Sia'}
          </span>
          <button
            type="button"
            onClick={() =>
              setPersonaPreference((prev) =>
                prev === 'auto' ? 'maya' : prev === 'maya' ? 'sia' : 'auto'
              )
            }
            title="Click to cycle: Auto Switch (by conversation) / Dr. Maya / Sia"
            className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold border transition-colors cursor-pointer whitespace-nowrap ${
              activePersona === 'maya'
                ? 'bg-rose-50 text-rose-700 border-rose-200 dark:bg-rose-950/60 dark:text-rose-200 dark:border-rose-700/50'
                : 'bg-purple-50 text-purple-700 border-purple-200 dark:bg-indigo-950/60 dark:text-amber-200 dark:border-indigo-700/50'
            }`}
          >
            <span>{activePersona === 'maya' ? '🩺 Clinical' : '🌸 Companion'}</span>
            <span className="opacity-70">
              · {personaPreference === 'auto' ? 'Auto' : 'Pinned'}
            </span>
          </button>
        </div>

        <div
          role="group"
          aria-label="Sky mode"
          className="inline-flex items-center rounded-xl border border-[#2A1F2D]/[0.10] bg-white/70 p-0.5 backdrop-blur-md dark:border-white/[0.10] dark:bg-white/[0.05] shrink-0"
        >
          <button
            type="button"
            aria-pressed={theme === 'day'}
            onClick={() => setTheme('day')}
            className={`inline-flex h-8 items-center gap-1.5 rounded-[10px] px-2.5 sm:px-3 text-xs sm:text-[13px] font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C97B2E] dark:focus-visible:ring-[#F7D96B] whitespace-nowrap shrink-0 ${
              theme === 'day'
                ? 'bg-[#2E2033] text-[#FFF9F2] shadow-xs'
                : 'text-[#66546B] hover:text-[#251A28] dark:text-[#9CA3C4] dark:hover:text-[#FAFBFD]'
            }`}
          >
            <Sun className="h-3.5 w-3.5" />
            <span>Day</span>
          </button>
          <button
            type="button"
            aria-pressed={theme === 'night'}
            onClick={() => setTheme('night')}
            className={`inline-flex h-8 items-center gap-1.5 rounded-[10px] px-2.5 sm:px-3 text-xs sm:text-[13px] font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C97B2E] dark:focus-visible:ring-[#F7D96B] whitespace-nowrap shrink-0 ${
              theme === 'night'
                ? 'bg-[#1D223A] text-[#F7D96B] shadow-xs'
                : 'text-[#66546B] hover:text-[#251A28] dark:text-[#9CA3C4] dark:hover:text-[#FAFBFD]'
            }`}
          >
            <Moon className="h-3.5 w-3.5" />
            <span>Night</span>
          </button>
        </div>

        <div className="flex items-center gap-2 sm:gap-4 shrink-0">
          <button
            type="button"
            onClick={handleNewChat}
            disabled={messages.length === 0 && !draft}
            aria-label="New chat"
            className="inline-flex h-9 items-center gap-1.5 text-sm font-medium text-[#5A485E] transition-colors hover:text-[#251A28] disabled:cursor-not-allowed disabled:opacity-40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C97B2E] dark:text-[#A9B0CA] dark:hover:text-[#FAFBFD] dark:focus-visible:ring-[#F7D96B] rounded-lg px-2 whitespace-nowrap shrink-0"
          >
            <Plus className="h-4 w-4" />
            <span className="hidden sm:inline">New chat</span>
          </button>

          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-[#2A1F2D]/[0.12] bg-white/75 px-3 sm:px-3.5 text-xs sm:text-sm font-medium text-[#2A1F2D] transition-colors hover:border-[#C97B2E]/45 hover:bg-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C97B2E] dark:border-white/[0.11] dark:bg-white/[0.04] dark:text-[#EFF1F8] dark:hover:border-[#F7D96B]/40 dark:hover:bg-white/[0.08] dark:focus-visible:ring-[#F7D96B] whitespace-nowrap shrink-0"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-[#B96F24] dark:text-[#F7D96B]" />
            <span>{backendConfig.mode === 'custom' ? 'API Connected' : 'Connect API'}</span>
          </button>
        </div>
      </header>

      <main className="relative z-10 flex min-h-0 flex-1 flex-col">
        <div
          ref={scrollContainerRef}
          className="chat-scroll flex-1 overflow-y-auto px-4 sm:px-8"
        >
          {messages.length === 0 ? (
            <section className="mx-auto flex min-h-full max-w-2xl flex-col items-center justify-center py-12 text-center">
              <h1
                ref={welcomeHeadingRef}
                className="font-display text-3xl sm:text-4xl font-normal tracking-tight text-[#251A28] dark:text-[#FAFBFD] [text-wrap:balance]"
              >
                {theme === 'day'
                  ? 'Welcome to Sia, your wellness companion'
                  : 'Welcome beneath the stars, I\'m Sia'}
              </h1>
              <p className="mt-3 max-w-md text-[15px] leading-relaxed text-[#5E4C63] dark:text-[#979EBA]">
                Your personal health and wellbeing companion. I'm here to support you with cycle tracking,
                emotional wellness, and health guidance.
              </p>

              <div className="mt-8 grid w-full max-w-xl grid-cols-1 gap-2.5 sm:grid-cols-3">
                {STARTER_PROMPTS.map((prompt) => (
                  <button
                    key={prompt}
                    type="button"
                    onClick={() => handleSend(prompt)}
                    className="group rounded-xl border border-[#2A1F2D]/[0.09] bg-white/74 px-3.5 py-3 text-left text-[13px] leading-snug text-[#3A2B3F] backdrop-blur-md transition-all duration-150 hover:border-[#C97B2E]/40 hover:bg-white/92 hover:text-[#1F1523] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C97B2E] dark:border-white/[0.08] dark:bg-[#101325]/68 dark:text-[#D3D8EB] dark:hover:border-[#F7D96B]/35 dark:hover:bg-[#161A31]/82 dark:hover:text-white dark:focus-visible:ring-[#F7D96B]"
                  >
                    {prompt}
                  </button>
                ))}
              </div>
            </section>
          ) : (
            <div
              role="log"
              aria-live="polite"
              aria-label="Conversation messages"
              className="mx-auto flex w-full max-w-2xl flex-col gap-6 py-8 sm:px-10"
            >
              {messages.map((message) => (
                <MessageItem
                  key={message.id}
                  message={message}
                  isFairyTarget={activeMessageId === message.id}
                  registerBubbleRef={registerBubbleRef}
                  onFocusMessage={handleFocusMessage}
                  onRetry={handleRetry}
                />
              ))}
            </div>
          )}
        </div>

        <div className="relative z-20 shrink-0 px-4 pb-4 pt-2 sm:px-6 sm:pb-6">
          <ChatComposer
            value={draft}
            onChange={setDraft}
            onSubmit={() => handleSend()}
            onStop={stopGeneration}
            onFocusChange={setComposerFocused}
            isBusy={isGenerating}
            theme={theme}
            composerRef={composerRef}
          />
        </div>
      </main>

      <BackendConfigModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        backendConfig={backendConfig}
        appearance={appearance}
        onSaveBackend={setBackendConfig}
        onUpdateAppearance={setAppearance}
      />
    </div>
  );
}
