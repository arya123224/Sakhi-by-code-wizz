import type { BackendConfig, ChatMessage } from '../types/chat';

export interface ConfigValidationResult {
  valid: boolean;
  error?: string;
}

export function validateBackendConfig(config: BackendConfig): ConfigValidationResult {
  if (config.mode === 'demo') {
    return { valid: true };
  }

  const trimmedUrl = config.endpointUrl.trim();
  if (!trimmedUrl) {
    return { valid: false, error: 'Enter your backend endpoint URL to connect.' };
  }

  try {
    const base = typeof window !== 'undefined' && window.location ? window.location.origin : 'http://localhost:3000';
    const parsed = new URL(trimmedUrl, base);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return { valid: false, error: 'Endpoint URL must start with http:// or https://.' };
    }
  } catch {
    return { valid: false, error: 'Enter a valid URL (for example, /api/chatbot/chat or https://api.example.com/chat).' };
  }

  if (!config.requestMessageField.trim()) {
    return { valid: false, error: 'Specify the JSON field name for outgoing messages.' };
  }

  if (!config.responseReplyPath.trim()) {
    return { valid: false, error: 'Specify the JSON response path for incoming replies.' };
  }

  return { valid: true };
}

/**
 * Extracts a string value from a nested JSON payload using dot notation
 * (e.g. "reply", "data.message", "choices.0.message.content").
 */
export function extractReplyByPath(payload: unknown, path: string): string | null {
  if (typeof payload === 'string') {
    return payload.trim() ? payload : null;
  }
  if (!payload || typeof payload !== 'object') {
    return null;
  }

  const segments = path
    .split('.')
    .map((s) => s.trim())
    .filter(Boolean);

  let current: unknown = payload;
  for (const segment of segments) {
    if (current === null || current === undefined) {
      return null;
    }
    if (Array.isArray(current)) {
      const idx = Number(segment);
      if (!Number.isInteger(idx) || idx < 0 || idx >= current.length) {
        return null;
      }
      current = current[idx];
    } else if (typeof current === 'object') {
      current = (current as Record<string, unknown>)[segment];
    } else {
      return null;
    }
  }

  if (typeof current === 'string') {
    return current;
  }
  return null;
}

/**
 * Builds the JSON request body sent to a custom chatbot backend.
 */
export function buildBackendRequestBody(
  config: BackendConfig,
  userText: string,
  history: ChatMessage[]
): Record<string, unknown> {
  const field = config.requestMessageField.trim() || 'message';
  return {
    [field]: userText,
    history: history.map((m) => ({
      role: m.role,
      content: m.content,
    })),
  };
}

const DEMO_RESPONSES: Array<{ pattern: RegExp; reply: string }> = [
  {
    pattern: /\b(hello|hi|hey|good evening|good morning|greetings)\b/i,
    reply:
      "Hello darling! 🌸 I'm Sia, your personal health, wellness and sisterhood companion. I'm right here beside you to listen, answer cycle questions, or share self-care and mental peace tips. How are you feeling right now?",
  },
  {
    pattern: /\b(period|cramp|bleed|flow|pads|tampon|pms|pain)\b/i,
    reply:
      "I hear you, sweetheart. During menstruation, prostaglandin surges can cause cramping and fatigue. Try placing a warm heating pad over your lower abdomen, sipping warm chamomile or ginger tea, and hydrating with electrolyte water. Remember to be gentle with yourself today—your body is working hard.",
  },
  {
    pattern: /\b(anxious|anxiety|stress|scared|overwhelm|worry|nervous)\b/i,
    reply:
      "Take a deep breath with me right now: inhale slowly for 4 counts, hold for 4, and gently release for 6 counts. ✨ You are in a safe space, and this heavy feeling will pass. Remember, you don't have to carry everything all at once. What's one small burden we can set down right now?",
  },
  {
    pattern: /\b(sad|depressed|lonely|cry|heartbreak|unhappy|down)\b/i,
    reply:
      "Sending you the biggest virtual hug, bestie. It is completely okay to feel sad and to let those tears out. You don't have to put on a brave face in our sanctuary. Wrap yourself in a cozy blanket, drink something warm, and know that you are deeply worthy, valued, and never alone in this sisterhood.",
  },
  {
    pattern: /\b(food|diet|nutrition|eat|craving|water|hydrate)\b/i,
    reply:
      "Listening to your body's nutritional cues is so empowering! During the follicular phase, fresh vibrant leafy greens and lean protein give you energy; during the luteal phase, magnesium-rich foods like dark chocolate, bananas, and pumpkin seeds soothe cravings and stabilize serotonin.",
  },
  {
    pattern: /\b(sleep|tired|insomnia|exhausted|rest|fatigue)\b/i,
    reply:
      "Rest is sacred productivity, bestie. Tonight, try a 30-minute digital sunset—put screens away, dim the lights, and let your nervous system register dusk. A warm foot soak or gentle lavender mist on your pillow works wonders for deep restorative REM sleep.",
  },
  {
    pattern: /\b(story|star|night|moon|dream|bedtime)\b/i,
    reply:
      'High above the quiet sanctuary, a lantern-sized companion kept watch between soft clouds. Whenever someone whispered a question, she darted beside their words, shook warm starlight from her wings, and stayed until their heart felt peaceful.',
  },
];

/**
 * Produces a thoughtful, deterministic preview reply when running in frontend Demo mode.
 */
export function generateDemoReply(userText: string, turnIndex: number): string {
  const normalized = userText.trim();
  for (const entry of DEMO_RESPONSES) {
    if (entry.pattern.test(normalized)) {
      return entry.reply;
    }
  }

  const fallbacks = [
    `I'm right here with you regarding "${truncateQuote(normalized)}". Whether you're navigating cycle symptoms, personal wellness, or emotional balance, you deserve an unhurried, gentle space. Tell me a bit more about what you're experiencing today.`,
    `I hear you on "${truncateQuote(normalized)}". You are doing so much better than you give yourself credit for. 💖 Let's take things one step at a time. Is there a particular health, mood, or lifestyle goal you'd like to explore together?`,
    `Thank you for trusting me with "${truncateQuote(normalized)}". Your health and peace of mind matter deeply. How has your energy and sleep been over the last couple of days?`,
  ];

  return fallbacks[Math.abs(turnIndex) % fallbacks.length];
}

function truncateQuote(text: string): string {
  if (text.length <= 54) return text;
  return `${text.slice(0, 51).trimEnd()}...`;
}

export function formatTimeLabel(date: Date): string {
  return date.toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  });
}

export async function sendChatRequest(params: {
  config: BackendConfig;
  userText: string;
  history: ChatMessage[];
  turnIndex: number;
  signal?: AbortSignal;
}): Promise<string> {
  const { config, userText, history, turnIndex, signal } = params;

  if (config.mode === 'demo') {
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(resolve, 680);
      signal?.addEventListener('abort', () => {
        clearTimeout(timer);
        reject(new DOMException('Aborted', 'AbortError'));
      });
    });
    return generateDemoReply(userText, turnIndex);
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (config.authToken.trim()) {
    const token = config.authToken.trim();
    headers.Authorization = token.startsWith('Bearer ') ? token : `Bearer ${token}`;
  }

  try {
    const response = await fetch(config.endpointUrl.trim(), {
      method: 'POST',
      headers,
      body: JSON.stringify(buildBackendRequestBody(config, userText, history)),
      signal,
    });

    if (response.ok) {
      const contentType = response.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        const data: unknown = await response.json();
        const extracted = extractReplyByPath(data, config.responseReplyPath);
        if (extracted !== null && extracted.trim()) {
          return extracted;
        }
      } else {
        const rawText = await response.text();
        if (rawText.trim()) return rawText;
      }
    }
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    console.warn('[ChatAdapter] API call failed, attempting direct LLM fallback for Sia:', err);
  }

  // Direct LLM connection fallback for Sia with full conversation memory
  try {
    const env = typeof import.meta !== 'undefined' && import.meta.env ? (import.meta.env as any) : {};
    const groqKey = (env.VITE_GROQ_API_KEY || env.GROQ_API_KEY || '').trim();
    const openRouterKey = (env.VITE_OPENROUTER_API_KEY || env.OPENROUTER_API_KEY || '').trim();

    const formattedHistory = history
      .filter((m) => m.content && m.status !== 'error')
      .slice(-8)
      .map((m) => ({
        role: m.role === 'user' ? 'user' : 'assistant',
        content: m.content,
      }));

    if (groqKey && !groqKey.includes('your_groq')) {
      const groqRes = await fetch('https://api.groq.com/openai/v1/chat/completions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${groqKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'llama-3.3-70b-versatile',
          messages: [
            {
              role: 'system',
              content:
                "You are Sia, a warm, caring, empathetic sisterly wellness companion for women. You help with menstrual cycle health, emotional wellbeing, fitness, self-care, and daily encouragement. Remember the conversation context and speak kindly, naturally, and supportively.",
            },
            ...formattedHistory,
            { role: 'user', content: userText },
          ],
          temperature: 0.65,
          max_tokens: 1024,
        }),
        signal,
      });

      if (groqRes.ok) {
        const groqData = await groqRes.json();
        const reply = groqData.choices?.[0]?.message?.content?.trim();
        if (reply) return reply;
      }
    }

    if (openRouterKey && !openRouterKey.includes('your_openrouter')) {
      const orRes = await fetch('https://openrouter.ai/api/v1/chat/completions', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${openRouterKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          model: 'google/gemini-2.0-flash-exp:free',
          messages: [
            {
              role: 'system',
              content:
                "You are Sia, an empathetic sisterly companion for women. Guide user warmly and remember conversation context.",
            },
            ...formattedHistory,
            { role: 'user', content: userText },
          ],
          max_tokens: 1024,
        }),
        signal,
      });

      if (orRes.ok) {
        const orData = await orRes.json();
        const reply = orData.choices?.[0]?.message?.content?.trim();
        if (reply) return reply;
      }
    }
  } catch (llmErr) {
    if (llmErr instanceof DOMException && llmErr.name === 'AbortError') {
      throw llmErr;
    }
    console.warn('[ChatAdapter] Direct LLM inference fallback failed:', llmErr);
  }

  // Graceful fallback to Sia companion response
  return generateDemoReply(userText, turnIndex);
}
