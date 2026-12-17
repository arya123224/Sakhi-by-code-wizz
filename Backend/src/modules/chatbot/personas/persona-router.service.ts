/**
 * Conversation-Aware Persona Router Service
 * Dynamically routes and switches between Sia (warm companion & everyday wellness)
 * and Dr. Maya (clinical doctor & symptom triage) based on conversation context.
 */

export interface PersonaSelectionResult {
  persona: 'sia' | 'maya';
  reason: string;
  switched: boolean;
}

const CLINICAL_PATTERN =
  /\b(fever|pyrexia|temp(erature)?|chills|headache|migraine|pain|cramp(s)?|ache|sore|nausea|vomit|puk(e|ing)|stomach|abdomen|belly|diarrhea|loose motion|acidity|gastric|cough|cold|throat|flu|congestion|dizzy|dizziness|vertigo|faint|weakness|fatigue|chest pain|breath|shortness of breath|bleed(ing)?|heavy flow|spotting|clot|missed period|late period|pcos|pcod|endometrio|uti|infection|rash|itching|pill|medicine|tablet|dosage|paracetamol|ibuprofen|diagnos|symptom(s)?|doctor|hospital|emergency|bpm|spo2|oxygen|blood pressure|hypertension|anemia|thyroid|insomnia|panic attack|bukhar|dard|chakkar|tabiyat|dawai|ghabrahat)\b/i;

const CASUAL_OR_SIA_PATTERN =
  /^(hi+|hii+|hey+|hello|helo|good morning|good evening|good afternoon|good night|thanks|thank you|thx|ok|okay|cool|nice|bye|gn|gm)\b|\b(story|joke|motivate|motivation|affirmation|hype me|chat with me|just talk|talk as sia|be sia|switch to sia|daily routine|planner|self care|self-care|feeling better|all good)\b/i;

const EXPLICIT_MAYA_PATTERN =
  /\b(dr\.?\s*maya|doctor maya|talk to (a )?doctor|medical advice|switch to maya|ask maya)\b/i;

export const personaRouterService = {
  selectPersona(
    personaPref: string | undefined,
    message: string,
    hasVitals: boolean,
    history: Array<{ role?: string; content?: string; text?: string }> = [],
    previousPersona?: string,
    vitalsRiskLevel: string = 'normal'
  ): PersonaSelectionResult {
    const prev = previousPersona === 'maya' || previousPersona === 'sia' ? previousPersona : undefined;
    const trimmed = (message || '').trim();

    if (personaPref === 'maya') {
      return { persona: 'maya', reason: 'Explicit Dr. Maya preference', switched: Boolean(prev && prev !== 'maya') };
    }
    if (personaPref === 'sia') {
      return { persona: 'sia', reason: 'Explicit Sia preference', switched: Boolean(prev && prev !== 'sia') };
    }

    if (EXPLICIT_MAYA_PATTERN.test(trimmed)) {
      return { persona: 'maya', reason: 'User asked for Dr. Maya', switched: Boolean(prev && prev !== 'maya') };
    }

    // Critical or elevated wristband alert escalates to Dr. Maya
    if (hasVitals && (vitalsRiskLevel === 'critical' || vitalsRiskLevel === 'elevated')) {
      return { persona: 'maya', reason: `Abnormal wristband vitals (${vitalsRiskLevel})`, switched: Boolean(prev && prev !== 'maya') };
    }

    // Strong clinical/medical cue switches to Dr. Maya
    if (CLINICAL_PATTERN.test(trimmed)) {
      return { persona: 'maya', reason: 'Clinical/symptom context detected', switched: Boolean(prev && prev !== 'maya') };
    }

    // Clear casual/gratitude/Sia-request switches back to Sia
    if (CASUAL_OR_SIA_PATTERN.test(trimmed)) {
      return { persona: 'sia', reason: 'Casual or companion shift detected', switched: prev === 'maya' };
    }

    // Short follow-up answers during an ongoing Dr. Maya clinical thread stay with Dr. Maya
    const recentUserTurns = history
      .filter((h) => h?.role === 'user')
      .slice(-2)
      .map((h) => h.content || h.text || '')
      .join(' ');

    if (prev === 'maya' && trimmed.split(/\s+/).length <= 12 && CLINICAL_PATTERN.test(recentUserTurns)) {
      return { persona: 'maya', reason: 'Continuing clinical triage follow-up', switched: false };
    }

    // Default to Sia (with everyday wellness awareness)
    return { persona: 'sia', reason: 'Companion & everyday wellness conversation', switched: prev === 'maya' };
  },
};
