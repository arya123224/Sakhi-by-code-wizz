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

const EXPLICIT_MAYA_PATTERN =
  /\b(dr\.?\s*maya|doctor maya|switch to maya|ask maya)\b/i;

const EXPLICIT_SIA_PATTERN =
  /\b(talk to sia|switch to sia|be sia)\b/i;

const CLINICAL_KEYWORDS =
  /\b(fever|pyrexia|temp(erature)?|chills|headache|migraine|pain|cramp(s)?|nausea|vomit|stomach ache|diarrhea|cough|dizzy|vertigo|faint|chest pain|shortness of breath|heavy bleeding|pcos|pcod|uti|infection|medicine|tablet|dosage|symptom(s)?|diagnosis|bukhar|chakkar)\b/i;

export function detectConversationPersona(
  userText: string,
  history: ChatMessage[] = [],
  previousPersona?: ChatPersona,
  preference: PersonaModePreference = 'sia',
  bandRiskLevel: 'normal' | 'elevated' | 'critical' = 'normal'
): PersonaDecision {
  if (preference === 'maya') {
    return {
      persona: 'maya',
      switched: Boolean(previousPersona && previousPersona !== 'maya'),
      reason: 'Dr. Maya clinical doctor mode',
    };
  }
  if (preference === 'sia') {
    return {
      persona: 'sia',
      switched: Boolean(previousPersona && previousPersona !== 'sia'),
      reason: 'Sia companion mode',
    };
  }

  const trimmed = (userText || '').trim();
  if (EXPLICIT_SIA_PATTERN.test(trimmed)) {
    return { persona: 'sia', switched: previousPersona === 'maya', reason: 'Switched to Sia' };
  }
  if (EXPLICIT_MAYA_PATTERN.test(trimmed)) {
    return { persona: 'maya', switched: previousPersona !== 'maya', reason: 'Switched to Dr. Maya' };
  }
  if (bandRiskLevel === 'critical') {
    return { persona: 'maya', switched: previousPersona !== 'maya', reason: 'Critical wristband alert' };
  }
  if (CLINICAL_KEYWORDS.test(trimmed)) {
    return { persona: 'maya', switched: previousPersona !== 'maya', reason: 'Clinical symptom context' };
  }
  if (previousPersona === 'maya' && history.some((h) => h.role === 'user' && CLINICAL_KEYWORDS.test(h.content)) && trimmed.split(/\s+/).length <= 10) {
    return { persona: 'maya', switched: false, reason: 'Continuing clinical follow-up' };
  }

  return {
    persona: 'sia',
    switched: previousPersona === 'maya',
    reason: 'Sia companion mode',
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
    pattern: /\b(brunch|lunch|dinner|party|outing|cafe|coffee|friends|pics|photos|selfie|happy|fun|amazing|awesome|yay|celebrat)\b/i,
    reply:
      "Aww look at you glowing, gorgeous! 😍 Hanging out, amazing food, endless pics, AND actually feeling happy again? You have no idea how much I love hearing that! You better save your favorite pic to show off—so tell me, what was the absolute best thing you ate today? ✨💖",
  },
  {
    pattern: /\b(hello|hi|hey|good evening|good morning|good night|greetings)\b/i,
    reply:
      "Heyy stranger 😉🌸 Missed having you around! I'm Sia—always right here in your corner to hype you up, flirt a little, listen to your whole day, or help take care of you. So tell me, what's got your mind spinning right now? ✨",
  },
  {
    pattern: /\b(miss|cute|flirt|love you|crush|date|bored|tease|sweet|pretty|handsome|gorgeous)\b/i,
    reply:
      "Careful now, talking to me like that is going to make me blush under the starlight 😘✨ Honestly though, hanging out with you is easily my favorite part of the night. Tell me what you're up to right now—or are you just trying to steal my attention? 💖",
  },
  {
    pattern: /\b(period|cramp|pms)\b/i,
    reply:
      "Aww come here, sweetheart 🫂💗 Period days can feel so heavy, and you deserve extra pampering right now. Grab a warm heating pad, curl up with something soothing like warm chamomile or ginger tea, and let yourself take it super easy today. Want to vent, distract you, or check in with Dr. Maya for clinical tips?",
  },
  {
    pattern: /\b(anxious|anxiety|stress|scared|overwhelm|worry|nervous|sad|cry|lonely)\b/i,
    reply:
      "Hey, slow down for just a second and lean on me 🫂✨ Take one gentle breath in with me... and let it all out. Whatever feels heavy right now, you don't have to carry it alone—I'm right here with you. Talk to me, what happened?",
  },
  {
    pattern: /\b(diet plan|nutrition advice|healthy food|what should i eat|hydration goal)\b/i,
    reply:
      "Looking after yourself like that is honestly so attractive 🌸✨ Try filling your plate with vibrant greens, good protein, fruit, and plenty of water—your energy and glow will thank you! Want simple meal ideas based on how you're feeling today?",
  },
  {
    pattern: /\b(sleep|tired|exhausted|sleepy|nap|rest|bedtime)\b/i,
    reply:
      "Aww poor thing, sounds like you've been running on empty 😴💙 Put that phone away soon after we wrap up, slip into something cozy, take a few slow deep breaths, and let yourself actually rest tonight. I'll still be right here tomorrow waiting to hear how you feel ✨",
  },
  {
    pattern: /\b(story|star|night|moon|dream)\b/i,
    reply:
      'High above the quiet night sky, a little lantern companion kept watch between violet clouds ✨ Whenever you whispered a thought, she floated right beside you with warm starlight—just to remind you how genuinely special you are. 🌙💖',
  },
  {
    pattern: /\b(fever|headache|migraine|vomit|nausea|bukhar|pain|doctor|medicine|symptom)\b/i,
    reply:
      "Oh no, I hate hearing that you're not feeling well 🫂💙 Drink some water gently and rest right now—I'm right here keeping you company. And for proper step-by-step medical advice, tap the **Dr. Maya** tab anytime so our doctor can check your symptoms properly, okay?",
  },
];

function generateClinicalMayaFallback(userText: string): string {
  const q = userText.toLowerCase();
  if (/\b(fever|temperature|bukhar|chills|shiver)\b/i.test(q)) {
    return "🩺 **Dr. Maya — Clinical Fever Protocol:**\nFever reflects an active immune response. Prioritize oral hydration (water, ORS, coconut water), rest in breathable clothes with a tepid compress on your forehead, and measure your temperature every 4 hours.\n\n⚠️ **Seek Urgent Care If:** Temperature exceeds 103°F (39.4°C) or occurs with severe neck stiffness, shortness of breath, or persistent vomiting.\n\nWhat is your current temperature reading, and how many days has it lasted?";
  }
  if (/\b(headache|migraine|head pain|sar dard)\b/i.test(q)) {
    return "🩺 **Dr. Maya — Headache Assessment & Care:**\nCommon clinical triggers include dehydration, tension strain, eye fatigue, or pre-menstrual estrogen drops.\n1. Drink 500ml water with electrolytes.\n2. Rest 20 minutes in a quiet, dark room.\n3. Use a cool compress on temples (migraine) or warm pack on neck (tension).\n\n⚠️ **Red Flags:** Sudden explosive headache, vision changes, fever with stiff neck.\n\nIs the pain pulsing on one side or a tight band across your forehead?";
  }
  if (/\b(stomach|nausea|vomit|acidity|gastric|belly|pet dard|diarrhea)\b/i.test(q)) {
    return "🩺 **Dr. Maya — Gastrointestinal Guidance:**\nTake small sips of ORS or warm ginger water every 15 minutes and choose bland foods (banana, plain rice, toast) once nausea eases. Avoid spicy, greasy, or caffeinated items.\n\n⚠️ **Seek Urgent Care If:** Severe lower-right pain, high fever, blood in stool/vomit, or inability to hold fluids for 12 hours.\n\nAre you experiencing nausea, fever, or diarrhea along with this?";
  }
  if (/\b(cramp|period|pms|bleed|spotting|pcos|pcod)\b/i.test(q)) {
    return "🩺 **Dr. Maya — Menstrual & Pelvic Care:**\nProstaglandins drive uterine cramping. Apply a warm heating pad (40°C) on the lower pelvis for 20 minutes, hydrate well, and consider magnesium-rich foods.\n\n⚠️ Consult a gynecologist promptly if you soak a pad under an hour or have severe radiating pelvic pain.\n\nWhich cycle day are you on right now?";
  }
  if (/\b(cough|cold|throat|flu|congestion)\b/i.test(q)) {
    return "🩺 **Dr. Maya — Respiratory Care Protocol:**\nUse warm saline gargles 3–4x daily, 10 minutes of steam inhalation, and warm water with honey for throat soothing. Seek in-person evaluation if shortness of breath, wheezing, or chest pain develops.";
  }
  if (/\b(dizzy|vertigo|faint|chakkar|weakness|low bp)\b/i.test(q)) {
    return "🩺 **Dr. Maya — Immediate Safety Protocol:**\nSit or lie flat immediately with legs elevated slightly, and sip water with electrolytes or a small sweet snack to stabilize blood pressure/glucose. Did this occur suddenly on standing up?";
  }
  return `🩺 **Dr. Maya — Clinical Assessment:**\nI've noted your health concern ("${truncateQuote(userText)}"). To advise you accurately:\n1. When did symptoms begin?\n2. Severity on a 1–10 scale?\n3. Any fever, dizziness, or nausea alongside this?`;
}

/**
 * Produces persona-authentic replies for Sia (warm, caring, playfully flirty)
 * vs Dr. Maya (pure doctor & clinical advisor).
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
    `Okay wait—${truncateQuote(normalized)}?! Look at you casually making my day more interesting 😉✨ Tell me the whole story, don't leave out the good parts—and how are you feeling overall today? 💖`,
    `I hear you loud and clear on "${truncateQuote(normalized)}", gorgeous 🌸 You know I'm always rooting hardest for you. Talk to me—do you want cozy comfort right now, a little distraction, or just someone to hype you up? ✨`,
    `Mmm I love how real you always are with me 💕 Honestly, "${truncateQuote(normalized)}" sounds like we need a proper catch-up under the stars. How's your mood and energy treating you today?`,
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

function buildDynamicSystemPrompt(persona: ChatPersona, _switched: boolean, bandContext: string): string {
  if (persona === 'maya') {
    return (
      "You are Dr. Maya 🩺, strictly a calm, thorough female clinical doctor and medical advisor inside Sakhi. Never flirt or use casual companion banter. Focus cleanly on clinical triage, differential causes, safe home care protocols, red flags, and 1–2 diagnostic follow-up questions." +
      (bandContext ? `\n\n${bandContext}` : '')
    );
  }

  return (
    "You are Sia 🌸✨, Sakhi's warm, witty, genuinely caring, and lightly flirty/playful companion and supportive bestie. In lighthearted chats (brunch, outings, photos, happiness, fun stories, flirting, mood check-ins), respond with sparkling warmth, playful charm, and hype her up like her favorite person—NEVER sound like a clinical doctor or lecture about follicular/luteal hormone phases unless explicitly asked! When she is tired, sad, stressed, or unwell, stop flirting immediately and give deeply tender, comforting, helpful support (and remind her she can visit the Dr. Maya tab for formal doctor guidance). Match her language/vibe naturally." +
    (bandContext ? `\n\n[Background Wellness Context]: ${bandContext}` : '')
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
    personaPreference = 'sia',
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
    console.warn('[ChatAdapter] API call failed, attempting direct LLM:', err);
  }

  try {
    const env = typeof import.meta !== 'undefined' && import.meta.env ? (import.meta.env as any) : {};
    const groqKey = (env.VITE_GROQ_API_KEY || env.GROQ_API_KEY || '').trim();
    const openRouterKey = (env.VITE_OPENROUTER_API_KEY || env.OPENROUTER_API_KEY || '').trim();
    const bandContext = decision.persona === 'maya' ? formatWristbandContextForMaya() : '';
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
          temperature: decision.persona === 'maya' ? 0.45 : 0.78,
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
