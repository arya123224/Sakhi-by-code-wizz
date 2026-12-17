import type { BackendConfig, ChatMessage, ChatPersona, PersonaModePreference } from '../types/chat';
import { formatWristbandContextForMaya, loadWristbandHistory } from './wristbandAdapter';

export interface ConfigValidationResult {
  valid: boolean;
  error?: string;
}

export interface PersonaDecision {
  persona: ChatPersona;
  switched: boolean;
  reason: string;
}

export interface ChatResponseWithMeta {
  reply: string;
  persona: ChatPersona;
  switched: boolean;
  reason: string;
}

const CLINICAL_KEYWORDS =
  /\b(fever|pyrexia|temp(erature)?|chills|headache|migraine|pain|cramp(s)?|ache|sore|nausea|vomit|puk(e|ing)|stomach|abdomen|belly|diarrhea|loose motion|acidity|gastric|cough|cold|throat|flu|congestion|dizzy|dizziness|vertigo|faint|weakness|fatigue|chest pain|breath|shortness of breath|bleed(ing)?|heavy flow|spotting|clot|missed period|late period|pcos|pcod|endometrio|uti|infection|rash|itching|pill|medicine|tablet|dosage|paracetamol|ibuprofen|diagnos|symptom(s)?|doctor|hospital|emergency|bpm|spo2|oxygen|blood pressure|hypertension|anemia|thyroid|insomnia|panic attack|bukhar|dard|chakkar|tabiyat|dawai|ghabrahat)\b/i;

const CASUAL_OR_SIA_PATTERN =
  /^(hi+|hii+|hey+|hello|helo|good morning|good evening|good afternoon|good night|thanks|thank you|thx|ok|okay|cool|nice|bye|gn|gm)\b|\b(story|joke|motivate|motivation|affirmation|hype me|chat with me|just talk|talk as sia|be sia|switch to sia|daily routine|planner|self care|self-care|feeling better|all good)\b/i;

const EXPLICIT_MAYA_PATTERN =
  /\b(dr\.?\s*maya|doctor maya|talk to (a )?doctor|medical advice|switch to maya|ask maya)\b/i;

export function detectConversationPersona(
  userText: string,
  history: ChatMessage[] = [],
  previousPersona?: ChatPersona,
  preference: PersonaModePreference = 'auto',
  bandRiskLevel: 'normal' | 'elevated' | 'critical' = 'normal'
): PersonaDecision {
  if (preference === 'maya') {
    return {
      persona: 'maya',
      switched: Boolean(previousPersona && previousPersona !== 'maya'),
      reason: 'Pinned to Dr. Maya clinical mode',
    };
  }
  if (preference === 'sia') {
    return {
      persona: 'sia',
      switched: Boolean(previousPersona && previousPersona !== 'sia'),
      reason: 'Pinned to Sia companion mode',
    };
  }

  const trimmed = (userText || '').trim();

  if (EXPLICIT_MAYA_PATTERN.test(trimmed)) {
    return {
      persona: 'maya',
      switched: previousPersona !== 'maya',
      reason: 'User asked for Dr. Maya',
    };
  }

  if (bandRiskLevel === 'critical' || bandRiskLevel === 'elevated') {
    return {
      persona: 'maya',
      switched: previousPersona !== 'maya',
      reason: `Elevated wristband telemetry (${bandRiskLevel})`,
    };
  }

  if (CLINICAL_KEYWORDS.test(trimmed)) {
    return {
      persona: 'maya',
      switched: previousPersona !== 'maya',
      reason: 'Health symptoms or clinical topic detected',
    };
  }

  if (CASUAL_OR_SIA_PATTERN.test(trimmed)) {
    return {
      persona: 'sia',
      switched: previousPersona === 'maya',
      reason: 'Casual / companion conversation detected',
    };
  }

  const recentUserTurns = history
    .filter((m) => m.role === 'user')
    .slice(-2)
    .map((m) => m.content)
    .join(' ');

  if (previousPersona === 'maya' && trimmed.split(/\s+/).length <= 12 && CLINICAL_KEYWORDS.test(recentUserTurns)) {
    return {
      persona: 'maya',
      switched: false,
      reason: 'Continuing clinical follow-up',
    };
  }

  return {
    persona: 'sia',
    switched: previousPersona === 'maya',
    reason: 'Companion & everyday wellness mode',
  };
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
  history: ChatMessage[],
  extras?: {
    personaPref?: PersonaModePreference;
    previousPersona?: ChatPersona;
    userId?: string;
  }
): Record<string, unknown> {
  const field = config.requestMessageField.trim() || 'message';
  return {
    [field]: userText,
    history: history.map((m) => ({
      role: m.role,
      content: m.content,
    })),
    ...(extras?.personaPref && extras.personaPref !== 'auto' ? { personaPref: extras.personaPref } : {}),
    ...(extras?.previousPersona ? { previousPersona: extras.previousPersona } : {}),
    ...(extras?.userId ? { userId: extras.userId } : {}),
  };
}

const SIA_DEMO_RESPONSES: Array<{ pattern: RegExp; reply: string }> = [
  {
    pattern: /\b(hello|hi|hey|good evening|good morning|greetings)\b/i,
    reply:
      "Hello darling! 🌸 I'm Sia, your personal health, wellness and sisterhood companion. I'm right here beside you to chat, support your daily cycle wellness, or step into Dr. Maya clinical care whenever you mention symptoms. How are you feeling right now?",
  },
  {
    pattern: /\b(period|cramp|bleed|flow|pads|tampon|pms|pain)\b/i,
    reply:
      "I hear you, sweetheart. During menstruation, prostaglandin surges can cause cramping and fatigue. Try placing a warm heating pad over your lower abdomen, sipping warm chamomile or ginger tea, and hydrating with electrolyte water. Remember to be gentle with yourself today—your body is working hard.",
  },
  {
    pattern: /\b(anxious|anxiety|stress|scared|overwhelm|worry|nervous)\b/i,
    reply:
      'Take one slow, steady breath with me right now: inhale gently for 4 counts... hold for 4... and exhale slowly for 6. ✨ You do not have to carry everything all at once. What is sitting heaviest on your heart right now?',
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

function generateClinicalMayaFallback(userText: string): string {
  const q = userText.toLowerCase();
  if (/\b(fever|temperature|bukhar|chills|shiver)\b/i.test(q)) {
    return "🩺 Stepping in with clinical care (Dr. Maya): Fever is an active immune response. Prioritize hydration (water, ORS, or coconut water), rest in light breathable clothes with a tepid cool cloth on your forehead, and monitor your temperature every 4 hours.\n\n⚠️ Seek urgent care if temperature exceeds 103°F (39.4°C) or comes with shortness of breath or severe neck stiffness. How high is your temperature right now?";
  }
  if (/\b(headache|migraine|head pain|sar dard)\b/i.test(q)) {
    return "🩺 Switching into Dr. Maya clinical care: Headaches often stem from dehydration, neck tension, eye strain, or pre-menstrual hormone drops. Drink 500ml of water with electrolytes, rest in a dim quiet room for 20 minutes, and place a cool compress on your temples.\n\nIs the pain throbbing on one side or pressing like a tight band?";
  }
  if (/\b(stomach|nausea|vomit|acidity|gastric|belly|pet dard|diarrhea)\b/i.test(q)) {
    return "🩺 Clinical guidance (Dr. Maya): For stomach distress, take tiny sips of ORS or warm ginger tea every 15 minutes and stick to light foods like banana, plain rice, or toast once nausea settles.\n\n⚠️ Seek medical care right away if there is sharp lower-right abdominal pain, high fever, or persistent vomiting. Are you also experiencing nausea or fever?";
  }
  if (/\b(cramp|period|pms|bleed|spotting|pcos|pcod)\b/i.test(q)) {
    return "🩺 Clinical care (Dr. Maya): Menstrual cramps are triggered by uterine prostaglandins. Apply a warm heating pad (40°C) on your lower abdomen for 20 minutes, drink warm water, and try gentle child's pose stretches.\n\n⚠️ Please see a gynecologist if bleeding soaks a pad hourly or pain radiates down both legs. What cycle day are you on?";
  }
  if (/\b(cough|cold|throat|flu|congestion)\b/i.test(q)) {
    return "🩺 Clinical care (Dr. Maya): Warm saline gargles 3x/day, 10 minutes of steam inhalation, and warm water with honey can calm airway irritation quickly. Let me know if your cough is dry or producing phlegm, or if you have trouble breathing.";
  }
  if (/\b(dizzy|vertigo|faint|chakkar|weakness|low bp)\b/i.test(q)) {
    return "🩺 Clinical safety check (Dr. Maya): Please sit or lie down right away with your legs slightly raised, and sip electrolyte water or fruit juice slowly. Did this start suddenly when standing up, and have you eaten today?";
  }
  return `🩺 Stepping in as Dr. Maya for your health concern ("${truncateQuote(userText)}"). To give you the right guidance: when did this start, how intense is it (1–10), and are there any other symptoms like fever or dizziness?`;
}

/**
 * Produces a thoughtful, deterministic preview reply when running in frontend Demo mode.
 */
export function generateDemoReply(userText: string, turnIndex: number, persona: ChatPersona = 'sia'): string {
  const normalized = userText.trim();
  if (persona === 'maya') {
    return generateClinicalMayaFallback(normalized);
  }

  for (const entry of SIA_DEMO_RESPONSES) {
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

function buildDynamicSystemPrompt(persona: ChatPersona, switched: boolean, bandContext: string): string {
  const switchNote = switched
    ? persona === 'maya'
      ? '\n\n[CONVERSATION PERSONA SWITCH]: The user just shifted into physical symptoms, clinical care, or vitals. Smoothly transition from Sia into Dr. Maya clinical doctor mode—warm, calm, practical, and medically accurate.'
      : '\n\n[CONVERSATION PERSONA SWITCH]: The user shifted back to friendly, casual, or emotional wellness conversation. Warmly transition back into Sia—supportive, sisterly, uplifting, and relatable.'
    : '';

  if (persona === 'maya') {
    return (
      "You are Dr. Maya 🩺, a warm, attentive, medically trained female wellness doctor inside Sakhi's chat. Give focused, practical clinical triage, ask 1-2 clarifying questions, share safe home protocols and clear red flags, and naturally integrate any wristband vitals if provided. Be conversational and empathetic—not robotic." +
      (bandContext ? `\n\n${bandContext}` : '') +
      switchNote
    );
  }

  return (
    "You are Sia 🌸, Sakhi's warm, caring, witty sisterly AI companion AND everyday women's wellness friend. Support casual conversation, emotional check-ins, period comfort tips, hydration, sleep hygiene, and encouragement naturally. You also understand everyday health habits—and if medical symptoms arise, Dr. Maya steps in seamlessly." +
    (bandContext ? `\n\n[User's Wristband Activity/Vitals Context]: ${bandContext}` : '') +
    switchNote
  );
}

export async function sendChatRequestWithMeta(params: {
  config: BackendConfig;
  userText: string;
  history: ChatMessage[];
  turnIndex: number;
  previousPersona?: ChatPersona;
  personaPreference?: PersonaModePreference;
  userId?: string;
  signal?: AbortSignal;
}): Promise<ChatResponseWithMeta> {
  const {
    config,
    userText,
    history,
    turnIndex,
    previousPersona,
    personaPreference = 'auto',
    userId,
    signal,
  } = params;

  const latestBand = loadWristbandHistory()[0];
  const bandRisk = latestBand?.riskLevel || 'normal';
  const decision = detectConversationPersona(userText, history, previousPersona, personaPreference, bandRisk);

  if (config.mode === 'demo') {
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(resolve, 680);
      signal?.addEventListener('abort', () => {
        clearTimeout(timer);
        reject(new DOMException('Aborted', 'AbortError'));
      });
    });
    return {
      reply: generateDemoReply(userText, turnIndex, decision.persona),
      ...decision,
    };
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
      body: JSON.stringify(
        buildBackendRequestBody(config, userText, history, {
          personaPref: personaPreference,
          previousPersona,
          userId,
        })
      ),
      signal,
    });

    if (response.ok) {
      const contentType = response.headers.get('content-type') || '';
      if (contentType.includes('application/json')) {
        const data: any = await response.json();
        const extracted = extractReplyByPath(data, config.responseReplyPath);
        if (extracted !== null && extracted.trim()) {
          const backendPersona: ChatPersona =
            data?.activePersona === 'maya' || data?.activePersona === 'sia' ? data.activePersona : decision.persona;
          return {
            reply: extracted,
            persona: backendPersona,
            switched: typeof data?.switched === 'boolean' ? data.switched : Boolean(previousPersona && previousPersona !== backendPersona),
            reason: data?.switchReason || decision.reason,
          };
        }
      } else {
        const rawText = await response.text();
        if (rawText.trim()) {
          return { reply: rawText, ...decision };
        }
      }
    }
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    console.warn('[ChatAdapter] API call failed, attempting direct LLM with dynamic persona:', err);
  }

  // Direct LLM connection fallback with full conversation memory & dynamic Sia <-> Maya switching
  try {
    const env = typeof import.meta !== 'undefined' && import.meta.env ? (import.meta.env as any) : {};
    const groqKey = (env.VITE_GROQ_API_KEY || env.GROQ_API_KEY || '').trim();
    const openRouterKey = (env.VITE_OPENROUTER_API_KEY || env.OPENROUTER_API_KEY || '').trim();
    const bandContext = formatWristbandContextForMaya();
    const systemPrompt = buildDynamicSystemPrompt(decision.persona, decision.switched, bandContext);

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
            { role: 'system', content: systemPrompt },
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
        if (reply) return { reply, ...decision };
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
            { role: 'system', content: systemPrompt },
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
        if (reply) return { reply, ...decision };
      }
    }
  } catch (llmErr) {
    if (llmErr instanceof DOMException && llmErr.name === 'AbortError') {
      throw llmErr;
    }
    console.warn('[ChatAdapter] Direct LLM inference fallback failed:', llmErr);
  }

  return {
    reply: generateDemoReply(userText, turnIndex, decision.persona),
    ...decision,
  };
}

export async function sendChatRequest(params: {
  config: BackendConfig;
  userText: string;
  history: ChatMessage[];
  turnIndex: number;
  signal?: AbortSignal;
}): Promise<string> {
  const result = await sendChatRequestWithMeta(params);
  return result.reply;
}
