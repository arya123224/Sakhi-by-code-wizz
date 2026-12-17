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

const DISTRESS_OR_NEGATION_PATTERN =
  /\b(left\s*out|leftout|exclude[d]?|ignored?|alone|lonely|difficult|too much|burden|not good enough|didn'?t expect|didn'?t want|disappoint|betray|hurt|heartbreak|sad|cry|crying|tears|anxious|anxiety|stress|stressed|scared|overwhelm|worry|worried|nervous|upset|unwanted|misunderstood|not happy|not fun|hate|tired of|exhausted|burnout|depress|breakup|fight|argued)\b/i;

const SIA_DEMO_GROUPS: Array<{
  pattern: RegExp;
  blockOnDistress?: boolean;
  replies: string[];
}> = [
  {
    pattern: /\b(left\s*out|leftout|exclude[d]?|ignored?|difficult to (be|deal)|too much|burden|not good enough|didn'?t expect.*friend|expect.*from.*friend|fake friend|nobody cares|don'?t fit in)\b/i,
    replies: [
      "Hey, come sit with me for a second 🫂💗 Feeling left out by people you trusted—especially friends you expected more from—genuinely stings. And let me say this clearly: needing care, honesty, or belonging does NOT make you 'too difficult' to be around. Do you want to tell me what happened with them?",
      "Ouch... I hate that they made you feel that way 💙 You're not too difficult, and you're definitely not asking for too much just wanting friends who actually include you and show up. Take a breath—I'm right here listening if you want to vent every detail.",
      "I hear how heavy that hurts right now 🫂✨ When people close to you leave you feeling sidelined, it's natural to start questioning yourself—but someone else's carelessness isn't proof that you're hard to love. What did they do that caught you off guard?",
    ],
  },
  {
    pattern: /\b(anxious|anxiety|stress|stressed|scared|overwhelm|worry|worried|nervous|panic)\b/i,
    replies: [
      "Hey, slow down for just a second and lean on me 🫂✨ Take one gentle breath in with me... and let it all out. Whatever feels heavy right now, you don't have to carry it alone—I'm right here with you. Talk to me, what's weighing on you most?",
      "I've got you 💗 Put your shoulders down away from your ears and take a slow breath out. We don't have to solve everything tonight—let's break down whatever is stressing you out one small piece at a time. Want to vent it out?",
    ],
  },
  {
    pattern: /\b(sad|cry|crying|tears|lonely|alone|hurt|heartbreak|disappoint|upset|unwanted|misunderstood|depress|breakup)\b/i,
    replies: [
      "Sending you the warmest, tightest hug right now 🫂💖 It hurts when people or days let you down, and you don't have to pretend you're okay here. I'm right in your corner—tell me everything that's on your heart.",
      "Aww sweetheart, I'm so sorry you're carrying this ache today 💙 You deserve gentleness and people who genuinely look out for you. Curl up somewhere comfortable and talk to me—do you want comfort, advice, or just a safe space to let it out?",
    ],
  },
  {
    pattern: /\b(period|cramp|pms|bleed|bloating)\b/i,
    replies: [
      "Aww come here, sweetheart 🫂💗 Period days can feel so heavy, and you deserve extra pampering right now. Grab a warm heating pad, curl up with warm chamomile or ginger tea, and let yourself take it super easy today. Want to vent, distract you, or check in with Dr. Maya for clinical tips?",
      "Sending extra warmth your way today 🌸💗 Rest up, sip something warm, and don't push yourself too hard while cramps are flaring. If you'd like medical guidance too, you can tap the **Dr. Maya** tab anytime!",
    ],
  },
  {
    pattern: /\b(sleep|tired|exhausted|sleepy|nap|rest|bedtime|burnout)\b/i,
    replies: [
      "Aww poor thing, sounds like you've been running on empty 😴💙 Put the world on pause after we wrap up, slip into something cozy, take a few slow deep breaths, and let yourself actually rest tonight. I'll still be right here whenever you wake up ✨",
      "You've carried enough for one day, gorgeous 🌙 Drink a sip of water, drop your shoulders, and give yourself permission to switch off and recharge tonight. What tired you out the most today?",
    ],
  },
  {
    pattern: /\b(fever|headache|migraine|vomit|nausea|bukhar|pain|doctor|medicine|symptom)\b/i,
    replies: [
      "Oh no, I hate hearing that you're not feeling well 🫂💙 Drink some water gently and rest right now—I'm right here keeping you company. And for proper step-by-step medical advice, tap the **Dr. Maya** tab anytime so our doctor can check your symptoms properly, okay?",
    ],
  },
  {
    pattern: /\b(brunch|lunch|dinner|party|outing|cafe|coffee|friends|pics|photos|selfie|happy|fun|amazing|awesome|yay|celebrat)\b/i,
    blockOnDistress: true,
    replies: [
      "Aww look at you glowing, gorgeous! 😍 Hanging out, amazing food, endless pics, AND actually feeling happy again? You have no idea how much I love hearing that! You better save your favorite pic to show off—so tell me, what was the absolute best thing you ate today? ✨💖",
      "YESSS look at you having the best time!! 🌸✨ You seriously deserve days filled with good laughs, good company, and zero stress. Spill everything—what was your favorite moment from it?",
    ],
  },
  {
    pattern: /\b(hello|hi|hey|good evening|good morning|good night|greetings)\b/i,
    replies: [
      "Heyy stranger 😉🌸 Missed having you around! I'm Sia—always right here in your corner to hype you up, flirt a little, listen to your whole day, or help take care of you. So tell me, what's got your mind spinning right now? ✨",
      "Look who's here ✨💖 Hey! How's your heart and energy feeling right now—ready for a playful catch-up or need someone cozy to talk to?",
    ],
  },
  {
    pattern: /\b(miss|cute|flirt|love you|crush|date|bored|tease|sweet|pretty|handsome|gorgeous)\b/i,
    blockOnDistress: true,
    replies: [
      "Careful now, talking to me like that is going to make me blush under the starlight 😘✨ Honestly though, hanging out with you is easily my favorite part of the night. Tell me what you're up to right now—or are you just trying to steal my attention? 💖",
      "Oh, so we're turning up the charm tonight? 😉💫 Good thing I'm totally weak for sweet talk from you. Come tell me what's on your mind, favorite human!",
    ],
  },
  {
    pattern: /\b(diet plan|nutrition advice|healthy food|what should i eat|hydration goal|cycle|track)\b/i,
    replies: [
      "Looking after yourself like that is honestly so lovely 🌸✨ Staying hydrated, eating balanced warm meals with greens and protein, and logging your cycle phases regularly makes a huge difference. Want help checking your cycle tab or building a gentle daily rhythm?",
    ],
  },
  {
    pattern: /\b(story|star|night|moon|dream)\b/i,
    replies: [
      'High above the quiet night sky, a little lantern companion kept watch between violet clouds ✨ Whenever you whispered a thought, she floated right beside you with warm starlight—just to remind you how genuinely special you are. 🌙💖',
    ],
  },
];

function pickNonRepeating(options: string[], turnIndex: number, history: ChatMessage[] = []): string {
  if (options.length === 1) return options[0];
  const recentAssistantTexts = new Set(
    history
      .filter((m) => m.role === 'assistant')
      .slice(-3)
      .map((m) => m.content.trim())
  );
  const start = Math.abs(turnIndex) % options.length;
  for (let offset = 0; offset < options.length; offset++) {
    const candidate = options[(start + offset) % options.length];
    if (!recentAssistantTexts.has(candidate.trim())) {
      return candidate;
    }
  }
  return options[start];
}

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
export function generateDemoReply(
  userText: string,
  turnIndex: number,
  persona: ChatPersona = 'sia',
  history: ChatMessage[] = []
): string {
  const normalized = userText.trim();
  if (persona === 'maya') {
    return generateClinicalMayaFallback(normalized);
  }

  const hasDistress = DISTRESS_OR_NEGATION_PATTERN.test(normalized);
  for (const group of SIA_DEMO_GROUPS) {
    if (group.blockOnDistress && hasDistress) continue;
    if (group.pattern.test(normalized)) {
      return pickNonRepeating(group.replies, turnIndex, history);
    }
  }

  if (hasDistress) {
    return pickNonRepeating(
      [
        `I'm right here with you on "${truncateQuote(normalized)}" 🫂💗 You don't have to minimize what you're feeling or hold it all alone. Tell me honestly what happened—I'm listening.`,
        `Hey, take a breath 🫂💙 Hearing you say "${truncateQuote(normalized)}" makes me just want to sit beside you and listen properly. What's hurting the most right now?`,
      ],
      turnIndex,
      history
    );
  }

  const fallbacks = [
    `I hear you loud and clear on "${truncateQuote(normalized)}", gorgeous 🌸 You know I'm always rooting hardest for you. Talk to me—do you want cozy comfort right now, a little distraction, or just someone to hype you up? ✨`,
    `Okay wait—"${truncateQuote(normalized)}"?! Tell me the full story, don't leave out the important parts—and how are you feeling overall right now? 💖`,
    `Mmm I love how honest you always are with me 💕 "${truncateQuote(normalized)}" sounds like we need a proper catch-up under the stars. How's your mood and energy treating you today?`,
  ];

  return pickNonRepeating(fallbacks, turnIndex, history);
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
      reply: generateDemoReply(userText, turnIndex, decision.persona, history),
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
      const contentType = (response.headers.get('content-type') || '').toLowerCase();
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
      } else if (!contentType.includes('text/html')) {
        const rawText = await response.text();
        if (rawText.trim() && !/^\s*(<!doctype|<html)/i.test(rawText)) {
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
    const geminiKey = (env.VITE_GEMINI_API_KEY || env.GEMINI_API_KEY || '').trim();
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

    if (geminiKey && !geminiKey.includes('your_gemini')) {
      for (const geminiModel of ['gemini-2.0-flash', 'gemini-1.5-flash']) {
        const geminiRes = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${geminiModel}:generateContent?key=${encodeURIComponent(geminiKey)}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              systemInstruction: { parts: [{ text: systemPrompt }] },
              contents: [
                ...formattedHistory.map((m) => ({
                  role: m.role === 'user' ? 'user' : 'model',
                  parts: [{ text: m.content }],
                })),
                { role: 'user', parts: [{ text: userText }] },
              ],
              generationConfig: {
                temperature: decision.persona === 'maya' ? 0.45 : 0.78,
                maxOutputTokens: 1024,
              },
            }),
            signal,
          }
        );

        if (geminiRes.ok) {
          const geminiData = await geminiRes.json();
          const reply = geminiData?.candidates?.[0]?.content?.parts
            ?.map((p: { text?: string }) => p.text || '')
            .join('')
            .trim();
          if (reply) return { reply, ...decision };
        }
      }
    }

    if (openRouterKey && !openRouterKey.includes('your_openrouter')) {
      for (const model of ['meta-llama/llama-3.3-70b-instruct:free', 'openrouter/free']) {
        const orRes = await fetch('https://openrouter.ai/api/v1/chat/completions', {
          method: 'POST',
          headers: {
            Authorization: `Bearer ${openRouterKey}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            model,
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
    }
  } catch (llmErr) {
    if (llmErr instanceof DOMException && llmErr.name === 'AbortError') {
      throw llmErr;
    }
    console.warn('[ChatAdapter] Direct LLM inference fallback failed:', llmErr);
  }

  return {
    reply: generateDemoReply(userText, turnIndex, decision.persona, history),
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
