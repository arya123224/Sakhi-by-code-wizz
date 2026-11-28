import type { ActivePersonaId, ConversationMode, PersonaPreference, PersonaRouteDecision, PersonaRouteInput } from '../types/sia.ts';
export interface PersonaCatalogEntry {
    id: ActivePersonaId;
    label: string;
    shortLabel: string;
    roleTitle: string;
    description: string;
    toneClass: string;
}
export declare const PERSONA_CATALOG: Record<ActivePersonaId, PersonaCatalogEntry>;
export declare const PERSONA_SELECTOR_OPTIONS: Array<{
    id: PersonaPreference;
    label: string;
}>;
export declare const VALID_ACTIVE_PERSONAS: ActivePersonaId[];
export declare const VALID_CONVERSATION_MODES: ConversationMode[];
export declare function isValidActivePersona(value: unknown): value is ActivePersonaId;
export declare function isValidConversationMode(value: unknown): value is ConversationMode;
export declare function detectCountryMention(text: string, historyTexts?: string[]): string | undefined;
export declare function routePersona(input: PersonaRouteInput): PersonaRouteDecision;
export interface ParsedSiaResponse {
    visibleReply: string;
    activeMode: ConversationMode;
    activePersona: ActivePersonaId;
    requestedManualPersona?: PersonaPreference;
    updatedChatSummary?: {
        mainConcern: string;
        sharedDetails: string[];
        alreadyExplained: string[];
        openQuestion: string;
    };
    proposedMemory?: {
        category: 'cycleDates' | 'symptomsAndNotes' | 'healthProfile' | 'wellbeingAndSleep' | 'wearablePatterns';
        label: string;
        value: string;
        rationale: string;
    } | null;
    suggestedVisitQuestion?: string | null;
}
export declare function parseAndValidateSiaMeta(rawText: string, routeDecision: PersonaRouteDecision): ParsedSiaResponse;
