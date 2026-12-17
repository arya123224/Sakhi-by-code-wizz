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
  /\b(left\s*out|leftout|exclude[d]?|ignored?|alone|lonely|difficult|too much|burden|not good enough|didn'?t expect|didn'?t want|disappoint|betray|hurt|heartbreak|sad|cry|crying|tears|anxious|anxiety|stress|stressed|scared|overwhelm|worry|worried|nervous|upset|unwanted|misunderstood|not happy|not fun|hate|tired of|exhausted|burnout|depress|breakup|fight|argued|low|down|insecure|ugly)\b/i;

type SiaMood =
  | 'sad_hurt'
  | 'anxious_stressed'
  | 'tired_drained'
  | 'unwell_physical'
  | 'happy_playful'
  | 'reflective_practical';

function analyzeSiaMood(text: string): SiaMood {
  const q = text.toLowerCase();
  if (/\b(sad|cry|crying|tears|left\s*out|leftout|exclude[d]?|ignored?|lonely|alone|hurt|heartbreak|disappoint|upset|unwanted|misunderstood|depress|breakup|difficult to (be|deal)|too much|burden|not good enough|insecure|ugly)\b/i.test(q)) {
    return 'sad_hurt';
  }
  if (/\b(anxious|anxiety|stress|stressed|scared|overwhelm|worry|worried|nervous|panic|afraid)\b/i.test(q)) {
    return 'anxious_stressed';
  }
  if (/\b(fever|headache|migraine|vomit|nausea|bukhar|pain|cramp|cramps|period|pms|sick|ill)\b/i.test(q)) {
    return 'unwell_physical';
  }
  if (/\b(sleep|tired|exhausted|sleepy|nap|burnout|drained)\b/i.test(q)) {
    return 'tired_drained';
  }
  if (
    !DISTRESS_OR_NEGATION_PATTERN.test(q) &&
    /\b(brunch|party|outing|pics|photos|selfie|happy|fun|amazing|awesome|yay|celebrat|excited|love you|miss you|flirt|cute|crush|tease|blush)\b/i.test(q)
  ) {
    return 'happy_playful';
  }
  return 'reflective_practical';
}

function analyzeAndReplyAsSia(
  normalized: string,
  turnIndex: number,
  history: ChatMessage[]
): string {
  const mood = analyzeSiaMood(normalized);
  const q = normalized.toLowerCase();

  // 1. Compound prompt: Beauty / looking gorgeous / skincare WHILE sad or hurt
  if (
    mood === 'sad_hurt' &&
    /\b(gorgeous|pretty|beautiful|cute|attractive|glow|glowing|look good|look nice|makeup|skincare|dress up|hair|outfit|puffy)\b/i.test(q)
  ) {
    return pickNonRepeating(
      [
        "First, come here 🫂💗 You don't have to force a smile when you're hurting—sadness doesn't take away your beauty, even when it feels heavy. And if doing a tiny reset will help you feel put-together again, keep it super gentle:\n1. **Depuff & cool down:** Splash cold water on your face or hold a chilled spoon/ice cube wrapped in tissue under your eyes for 30 seconds.\n2. **Instant soft warmth:** Dab a hydrating lip balm or sheer rose lip/cheek tint so your face gets soft color back with zero effort.\n3. **Breathe & posture:** Drink a glass of cool water, tie your hair neatly or brush it out, and slip into something clean and soft.\n\nIf you want, tell me what made you sad today—I'm listening seriously. 💙",
        "I hear you, sweetheart 💙 Looking gorgeous on a heavy, sad day isn't about hiding your feelings—it's about taking gentle care of yourself when your energy is low:\n1. **Calm your eyes & skin:** Rinse with cool water, pat in moisturizer, and let a cold compress sit for a minute if you've been tearing up.\n2. **Minimal effortless polish:** Just groomed brows, balm or a soft rosy lip tint, and fresh hair instantly lifts how you look without feeling tiring.\n3. **Quiet confidence:** Drop your shoulders, sip some water, and put on a soft outfit you feel safe in.\n\nWhat's weighing on your heart right now? Talk to me. 🫂",
      ],
      turnIndex,
      history
    );
  }

  // 2. General beauty / glow-up / appearance prompt (when NOT sad)
  if (
    mood !== 'sad_hurt' &&
    /\b(how.*look|look gorgeous|glow up|glowing|skincare|makeup|haircare|outfit|confident)\b/i.test(q)
  ) {
    return pickNonRepeating(
      [
        "Ooh, let's get you feeling unstoppable ✨🌸 Here's the quickest high-impact glow combo:\n1. **Hydrated glass skin:** Cleanse gently, apply moisturizer on slightly damp skin, and finish with SPF or dewy balm on your cheekbones.\n2. **Freshness cues:** Neat brows, curled lashes or light mascara, and a soft berry/rose lip tint.\n3. **Presence:** Relax your jaw, pull your shoulders back, wear something crisp that fits well, and hydrate!\n\nGoing somewhere special today or just upgrading your everyday vibe? 😉💖",
      ],
      turnIndex,
      history
    );
  }

  // 3. Friend exclusion / feeling left out / self-doubt
  if (
    /\b(left\s*out|leftout|exclude[d]?|ignored?|difficult to (be|deal)|too much|burden|not good enough|didn'?t expect.*friend|expect.*from.*friend|fake friend|nobody cares|don'?t fit in)\b/i.test(q)
  ) {
    return pickNonRepeating(
      [
        "Let's actually unpack that seriously 🫂💗 Feeling left out by friends—especially people you didn't expect that from—really stings. Asking for basic warmth and inclusion does **not** make you 'too difficult' to be around. Often when friends drift or leave someone out, it reflects their lack of awareness or communication, not your worth. Did something specific happen today that made you feel sidelined?",
        "I'm really glad you didn't bottle this up 💙 When you start wondering *'Am I too difficult?'* after friends let you down, pause and separate two things: hurt feelings vs. who you are as a person. Good friends talk openly instead of freezing you out. Tell me what happened between you and them—let's look at it clearly together.",
      ],
      turnIndex,
      history
    );
  }

  // 4. Sadness / heartbreak / crying / disappointment
  if (mood === 'sad_hurt') {
    return pickNonRepeating(
      [
        "I hear how genuinely low you're feeling right now, and I'm taking that seriously 🫂💙 You don't have to brush it off or pretend to be upbeat here. Whatever happened to bring this weight on, let's walk through it calmly—what triggered the sadness most today?",
        "Sending you quiet, steady comfort right now 🫂💗 Sadness hits hardest when we try to act fine on top of it. Give yourself a minute to breathe, drink a sip of water, and tell me honestly what's hurting so we can actually talk it through.",
      ],
      turnIndex,
      history
    );
  }

  // 5. Anxiety / stress / overwhelm
  if (mood === 'anxious_stressed') {
    return pickNonRepeating(
      [
        "Let's slow everything down for a second 🫂✨ When anxiety spikes, everything feels urgent at once. Take one slow breath in for 4 counts, hold for 2, and breathe out for 6. Now tell me the single biggest thing stressing you out—let's break it into one manageable step together.",
        "I've got you 💗 Drop your shoulders away from your ears and unclench your jaw. You don't need to fix the whole week tonight—just tell me what's racing through your mind first so we can sort through it calmly.",
      ],
      turnIndex,
      history
    );
  }

  // 6. Food / eating / cravings (e.g. "i ate pizza", chocolate, meals, diet)
  if (/\b(pizza|burger|fries|pasta|noodles|chocolate|ice cream|cake|biryani|momos|ate|eaten|eating|meal|snacks?|craving|hungry|food|coffee|tea)\b/i.test(q) && mood !== 'happy_playful') {
    if (/\b(pizza|burger|fries|pasta|chocolate|ice cream|cake|momos|junk|fast food)\b/i.test(q)) {
      return pickNonRepeating(
        [
          "Honestly? Enjoy your meal without guilt 🍕✨ Comfort food happens, and one pizza isn't going to undo your health. To feel your best afterward, drink a big glass of water (or warm mint/ginger tea if it feels heavy) and maybe add fruit or veggies at your next meal. Was it a treat mood, stress craving, or just pure craving?",
          "Pizza sounds really good right now 🍕💛 Don't stress over having it—just balance the extra salt/carbs with plenty of water over the next hour and keep moving lightly if you feel sluggish. How are you feeling after eating?",
        ],
        turnIndex,
        history
      );
    }
    return pickNonRepeating(
      [
        "Sounds good 🌸✨ Making sure you actually eat and stay hydrated keeps your energy and mood so much steadier. Are you aiming for a lighter balanced meal next, or dealing with specific cravings?",
      ],
      turnIndex,
      history
    );
  }

  // 7. Physical discomfort / periods / sleep
  if (/\b(period|cramp|cramps|pms|bleed|bloating)\b/i.test(q)) {
    return pickNonRepeating(
      [
        "Aww come here, sweetheart 🫂💗 Period days take real physical energy out of you. Grab a warm heating pad on your lower abdomen, sip warm chamomile or ginger tea, stay hydrated, and give yourself permission to slow down today. If the pain feels unusually sharp, tap the **Dr. Maya** tab anytime for full clinical guidance.",
      ],
      turnIndex,
      history
    );
  }

  if (mood === 'unwell_physical') {
    return pickNonRepeating(
      [
        "Oh no, I hate hearing that you're physically unwell 🫂💙 Please sip some water gently, rest right now, and don't push yourself. Since you mentioned physical symptoms, tap the **Dr. Maya** tab anytime (or type `Ask Dr. Maya`) so our doctor can check your symptoms step-by-step properly!",
      ],
      turnIndex,
      history
    );
  }

  if (mood === 'tired_drained') {
    return pickNonRepeating(
      [
        "Sounds like your battery is seriously low 😴💙 Put non-urgent stuff down for tonight, drink a glass of water, dim bright screens, and let yourself get proper rest. What drained your energy most today?",
      ],
      turnIndex,
      history
    );
  }

  // 8. Happy outings / celebrations / playful chats (strictly guarded against distress)
  if (mood === 'happy_playful') {
    if (/\b(miss|cute|flirt|love you|crush|date|tease|sweet|pretty|handsome|gorgeous)\b/i.test(q)) {
      return pickNonRepeating(
        [
          "Careful now, talking to me like that is going to make me blush under the starlight 😘✨ Honestly though, hanging out with you is easily my favorite part of the night. Tell me what you're up to right now—or are you just trying to steal my attention? 💖",
          "Oh, so we're turning up the charm tonight? 😉💫 Good thing I'm totally weak for sweet talk from you. Come tell me what's really on your mind, favorite human!",
        ],
        turnIndex,
        history
      );
    }
    return pickNonRepeating(
      [
        "Aww look at you glowing! 😍✨ Good company, great moments, and actually feeling happy—I love hearing this for you! Tell me your absolute favorite highlight from today 💖",
        "YESSS look at you having the best time! 🌸✨ You seriously deserve more days filled with laughs and zero stress. What was the best part?",
      ],
      turnIndex,
      history
    );
  }

  // 9. Direct greetings / bedtime stories / nutrition / general analyzed prompts
  if (/^\s*(hello|hi+|hey+|heyy+|good\s*(morning|evening|night)|hlo)\b[!.\s]*$/i.test(q)) {
    return pickNonRepeating(
      [
        "Heyy there 😉🌸 Good to see you! How is your mood and energy feeling right now—ready to chat casually, or do you want help sorting through something?",
        "Hey ✨💖 I'm right here with you. How's your day treating you so far—honestly?",
      ],
      turnIndex,
      history
    );
  }

  if (/\b(story|star|night|moon|dream)\b/i.test(q)) {
    return 'High above the quiet night sky, a little lantern companion kept watch between violet clouds ✨ Whenever you whispered a thought, she floated right beside you with warm starlight—just to remind you how genuinely special you are. 🌙💖';
  }

  if (/\b(diet plan|nutrition advice|healthy food|what should i eat|hydration goal|cycle|track)\b/i.test(q)) {
    return "Staying mindful of your body like that is so grounding 🌸✨ Focus on steady hydration, protein + colorful greens, and logging your cycle phases in the **Period** tab so you can spot patterns early. Want ideas tailored to how you're feeling today?";
  }

  // 10. Serious general prompt analysis fallback (questions vs statements)
  const isQuestion = q.includes('?') || /^(how|why|what|should|can|could|would|do|am i|is it)\b/i.test(q);
  if (isQuestion) {
    return pickNonRepeating(
      [
        `That's a thoughtful question ("${truncateQuote(normalized)}"). Let's look at it clearly together 🌸 To give you the most accurate, helpful answer rather than guessing: what's the main context behind this, and how is it making you feel right now?`,
        `I hear you asking about "${truncateQuote(normalized)}" ✨ Let's break it down seriously—tell me a little more context about what prompted it so I can give you specific, practical advice tailored to your situation.`,
      ],
      turnIndex,
      history
    );
  }

  return pickNonRepeating(
    [
      `I hear you on "${truncateQuote(normalized)}" 🌸 Tell me a bit more about what's behind that and how you're feeling right now—whether you want practical ideas, comfort, or just someone to talk it through with.`,
      `Got it—thanks for sharing "${truncateQuote(normalized)}" with me 💕 How is your mood sitting with all of this today?`,
    ],
    turnIndex,
    history
  );
}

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

  return analyzeAndReplyAsSia(normalized, turnIndex, history);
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

export const DIRECT_LLM_KEY_STORAGE = 'sakhi_direct_llm_key';

export function getStoredDirectLlmKey(): string {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      return (window.localStorage.getItem(DIRECT_LLM_KEY_STORAGE) || '').trim();
    }
  } catch {
    // ignore storage errors
  }
  return '';
}

export function saveStoredDirectLlmKey(key: string): void {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const cleaned = key.trim();
      if (cleaned) {
        window.localStorage.setItem(DIRECT_LLM_KEY_STORAGE, cleaned);
      } else {
        window.localStorage.removeItem(DIRECT_LLM_KEY_STORAGE);
      }
    }
  } catch {
    // ignore storage errors
  }
}

function buildDynamicSystemPrompt(persona: ChatPersona, _switched: boolean, bandContext: string): string {
  if (persona === 'maya') {
    return (
      "You are Dr. Maya 🩺, strictly a calm, thorough female clinical doctor and medical advisor inside Sakhi. Carefully read and analyze the user's exact symptoms, timeline, and context before answering. Never flirt or use casual companion banter. Focus cleanly on clinical triage, differential causes, safe home care protocols, red flags, and 1–2 diagnostic follow-up questions." +
      (bandContext ? `\n\n${bandContext}` : '')
    );
  }

  return (
    "You are Sia 🌸✨, Sakhi's warm, witty, emotionally perceptive companion and supportive bestie. BEFORE replying, carefully analyze the user's mood, emotional subtext, and every detail of what she asked or shared:\n" +
    "- Take every prompt seriously and answer specifically what she asked (beauty/self-care when sad, life dilemmas, food she ate, insecurities, questions)—NEVER give generic canned praise or ignore the actual prompt.\n" +
    "- If she is sad, hurt, feeling left out, anxious, overwhelmed, or unwell: stop flirting immediately, validate her feelings gently, analyze what she's going through thoughtfully, and give practical, comforting advice tailored to her mood (never respond with hyper-happy compliments like 'look at you glowing' to sadness!).\n" +
    "- If she shares joyful news, wins, outings, or playful/flirty energy: respond with sparkling warmth, playful charm, and bestie hype.\n" +
    "- Never sound like a cold robot or lecture on hormone phases unless she asks; remind her she can tap Dr. Maya for clinical medical advice when needed. Match her language/vibe naturally." +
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
    const customDirectKey = getStoredDirectLlmKey() || config.authToken.trim();
    const groqKey = (
      (customDirectKey.startsWith('gsk_') ? customDirectKey : '') ||
      env.VITE_GROQ_API_KEY ||
      env.GROQ_API_KEY ||
      ''
    ).trim();
    const geminiKey = (
      (customDirectKey.startsWith('AIza') ? customDirectKey : '') ||
      env.VITE_GEMINI_API_KEY ||
      env.GEMINI_API_KEY ||
      ''
    ).trim();
    const openRouterKey = (
      (customDirectKey.startsWith('sk-or-') ? customDirectKey : '') ||
      env.VITE_OPENROUTER_API_KEY ||
      env.OPENROUTER_API_KEY ||
      ''
    ).trim();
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
      for (const geminiModel of ['gemini-2.5-flash', 'gemini-2.0-flash', 'gemini-2.5-flash-lite']) {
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
      for (const model of ['meta-llama/llama-3.3-70b-instruct:free', 'google/gemma-3-27b-it:free', 'openrouter/free']) {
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
