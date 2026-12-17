/**
 * Persona Router Service
 * Strictly keeps Sia and Dr. Maya distinct:
 * - Sia: Chat with Sia endpoint/UI (warm, caring, playful companion)
 * - Dr. Maya: Clinical Wellness Doctor endpoint/UI (pure doctor & medical advisor)
 */

export interface PersonaSelectionResult {
  persona: 'sia' | 'maya';
  reason: string;
  switched: boolean;
}

const EXPLICIT_MAYA_PATTERN =
  /\b(dr\.?\s*maya|doctor maya|switch to maya|ask maya)\b/i;

const EXPLICIT_SIA_PATTERN =
  /\b(talk to sia|switch to sia|be sia)\b/i;

export const personaRouterService = {
  selectPersona(
    personaPref: string | undefined,
    message: string,
    _hasVitals: boolean,
    _history: Array<{ role?: string; content?: string; text?: string }> = [],
    previousPersona?: string,
    _vitalsRiskLevel: string = 'normal'
  ): PersonaSelectionResult {
    const prev = previousPersona === 'maya' || previousPersona === 'sia' ? previousPersona : undefined;
    const trimmed = (message || '').trim();

    if (personaPref === 'maya') {
      return { persona: 'maya', reason: 'Dr. Maya clinical doctor mode', switched: Boolean(prev && prev !== 'maya') };
    }
    if (personaPref === 'sia') {
      return { persona: 'sia', reason: 'Sia companion mode', switched: Boolean(prev && prev !== 'sia') };
    }

    if (EXPLICIT_SIA_PATTERN.test(trimmed)) {
      return { persona: 'sia', reason: 'User requested Sia', switched: Boolean(prev && prev !== 'sia') };
    }

    if (EXPLICIT_MAYA_PATTERN.test(trimmed)) {
      return { persona: 'maya', reason: 'User requested Dr. Maya', switched: Boolean(prev && prev !== 'maya') };
    }

    // Default to Sia unless Dr. Maya is explicitly chosen
    return { persona: 'sia', reason: 'Sia companion default', switched: prev === 'maya' };
  },
};
