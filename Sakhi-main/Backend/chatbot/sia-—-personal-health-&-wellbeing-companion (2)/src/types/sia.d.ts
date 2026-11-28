export type WorkspaceTab = 'companion' | 'cycle' | 'reports' | 'privacy';
export type SessionContextMode = 'undecided' | 'saved' | 'fresh';
export type SessionPreference = 'ask' | 'always_continue' | 'always_fresh';
export type LanguagePreference = 'auto' | 'en' | 'hi' | 'hinglish';
export type StylePreference = 'balanced' | 'concise' | 'listening';
export type ActivePersonaId = 'friend' | 'safety_advocate' | 'playful' | 'health_guide' | 'technical_expert' | 'study_buddy' | 'fitness_coach' | 'general_companion';
export type PersonaPreference = 'auto' | ActivePersonaId;
export type MemoryCategory = 'cycleDates' | 'symptomsAndNotes' | 'healthProfile' | 'wellbeingAndSleep' | 'wearablePatterns';
export type ConversationMode = 'Companion' | 'Cycle & body education' | 'Emotional support' | 'Sleep & wellbeing' | 'Report explanation' | 'Safety support' | 'Technical help' | 'Study & learning' | 'Fitness & wellness' | 'Playful chat';
export interface UrgentSafetyInfo {
    level: 'crisis' | 'medical' | 'safety_danger';
    guidance: string;
    immediateSteps?: string[];
    disclaimer?: string;
}
export interface GroundingCitation {
    uri: string;
    title: string;
}
export interface ProposedMemorySave {
    category: MemoryCategory;
    label: string;
    value: string;
    rationale: string;
}
export interface ChatAttachment {
    name: string;
    mimeType: string;
    dataBase64?: string;
    textContent?: string;
}
export interface ChatMessage {
    id: string;
    role: 'user' | 'sia' | 'system_notice';
    text: string;
    timestamp: string;
    attachmentName?: string | null;
    mode?: ConversationMode;
    activePersona?: ActivePersonaId;
    personaSwitchNotice?: string | null;
    urgentSafety?: UrgentSafetyInfo | null;
    citations?: GroundingCitation[];
    proposedMemory?: ProposedMemorySave | null;
    memoryDecision?: 'accepted' | 'declined' | null;
    suggestedVisitQuestion?: string | null;
}
export interface CurrentChatSummary {
    mainConcern: string;
    sharedDetails: string[];
    alreadyExplained: string[];
    openQuestion: string;
}
export interface CycleLogEntry {
    id: string;
    date: string;
    flow: 'None' | 'Spotting' | 'Light' | 'Medium' | 'Heavy';
    symptoms: string[];
    sleepHours: number | null;
    mood: string;
    note: string;
}
export interface WearableRecord {
    date: string;
    sleepHours: number | null;
    restingHr: number | null;
    steps: number | null;
}
export interface WearableSummaryState {
    connected: boolean;
    sourceName: string;
    dateRange: string;
    approvedFields: {
        sleep: boolean;
        restingHr: boolean;
        steps: boolean;
    };
    records: WearableRecord[];
}
export interface CyclePatternObservation {
    currentCycleDay: number | null;
    lastPeriodStart: string | null;
    observedCycleRangeDays: {
        min: number;
        max: number;
    } | null;
    patternStatement: string | null;
}
export interface MedicalReportItem {
    testName: string;
    observedValue: string;
    unit: string;
    reportReferenceRange: string;
    flag: 'Normal' | 'High' | 'Low' | 'Flagged' | 'Unclear';
    plainExplanation: string;
}
export interface MedicalReportAnalysis {
    id: string;
    fileName: string;
    analyzedAt: string;
    overview: string;
    uncertainOrIllegibleFields: string[];
    items: MedicalReportItem[];
    contextCaveats: string[];
    clinicianQuestions: string[];
}
export interface VisitPrepItem {
    id: string;
    type: 'question' | 'symptom_note';
    text: string;
    createdAt: string;
    sourceLabel: string;
}
export interface SavedMemoryItem {
    id: string;
    category: MemoryCategory;
    label: string;
    value: string;
    savedAt: string;
    confirmedByUser: boolean;
}
export interface SiaSettings {
    sessionPreference: SessionPreference;
    languagePreference: LanguagePreference;
    stylePreference: StylePreference;
    personaPreference: PersonaPreference;
    isAdultConfirmed: boolean;
    allowLightPlayfulness: boolean;
    inAppPromptsEnabled: boolean;
    memoryPermissions: Record<MemoryCategory, boolean>;
    countryOrRegion?: string;
}
export interface PersonaRouteInput {
    message: string;
    history?: Array<{
        role: string;
        text: string;
        activePersona?: ActivePersonaId;
    }>;
    manualPreference?: PersonaPreference;
    isAdultConfirmed?: boolean;
    allowLightPlayfulness?: boolean;
    flirtStoppedInSession?: boolean;
    hasAttachment?: boolean;
    previousPersona?: ActivePersonaId | null;
}
export interface PersonaRouteDecision {
    activePersona: ActivePersonaId;
    activeMode: ConversationMode;
    priorityLevel: 1 | 2 | 3 | 4 | 5 | 6 | 7;
    reason: string;
    safetyOverrideApplied: boolean;
    shouldUseSearchGrounding: boolean;
    urgentSafety: UrgentSafetyInfo | null;
    requestedManualPersona?: PersonaPreference;
    flirtStopped: boolean;
    needsAdultConfirmationForPlayful: boolean;
    minorBlocked: boolean;
    detectedCountry?: string;
}
