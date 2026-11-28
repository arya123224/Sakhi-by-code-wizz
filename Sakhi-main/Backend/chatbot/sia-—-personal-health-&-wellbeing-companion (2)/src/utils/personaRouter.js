export const PERSONA_CATALOG = {
    friend: {
        id: 'friend',
        label: 'Friend',
        shortLabel: 'Friend',
        roleTitle: 'Friendly Companion',
        description: 'Warm, approachable listening and everyday conversation without judgment.',
        toneClass: 'text-[#2D6A5E]',
    },
    safety_advocate: {
        id: 'safety_advocate',
        label: 'Safety Advocate',
        shortLabel: 'Safety',
        roleTitle: 'Protection & Legal Guidance',
        description: 'Calm, protective safety steps, evidence preservation, and verified reporting options.',
        toneClass: 'text-[#7A2E3E]',
    },
    health_guide: {
        id: 'health_guide',
        label: 'Health Guide',
        shortLabel: 'Health',
        roleTitle: 'Medical & Cycle Explainer',
        description: 'Calm, evidence-informed explanations of symptoms, cycles, and lab reports.',
        toneClass: 'text-[#2D6A5E]',
    },
    playful: {
        id: 'playful',
        label: 'Playful',
        shortLabel: 'Playful',
        roleTitle: 'Playful Companion (18+)',
        description: 'Witty, charming, light banter strictly for consenting adults.',
        toneClass: 'text-[#6B4E71]',
    },
    technical_expert: {
        id: 'technical_expert',
        label: 'Technical Expert',
        shortLabel: 'Tech',
        roleTitle: 'Engineer & Troubleshooter',
        description: 'Logical debugging, code explanation, and practical engineering solutions.',
        toneClass: 'text-[#2C4A63]',
    },
    study_buddy: {
        id: 'study_buddy',
        label: 'Study Buddy',
        shortLabel: 'Study',
        roleTitle: 'Patient Teacher',
        description: 'Step-by-step concept clarity, practice questions, and exam prep.',
        toneClass: 'text-[#4A5D3F]',
    },
    fitness_coach: {
        id: 'fitness_coach',
        label: 'Fitness Coach',
        shortLabel: 'Fitness',
        roleTitle: 'Training & Wellness Coach',
        description: 'Energetic, realistic workouts, exercise technique, and recovery guidance.',
        toneClass: 'text-[#8C5A2B]',
    },
    general_companion: {
        id: 'general_companion',
        label: 'General Companion',
        shortLabel: 'Balanced',
        roleTitle: 'Balanced Companion',
        description: 'Clear, intelligent, natural everyday assistance.',
        toneClass: 'text-[#44403C]',
    },
};
export const PERSONA_SELECTOR_OPTIONS = [
    { id: 'auto', label: 'Automatic' },
    { id: 'friend', label: 'Friend' },
    { id: 'safety_advocate', label: 'Safety Advocate' },
    { id: 'health_guide', label: 'Health Guide' },
    { id: 'playful', label: 'Playful (18+)' },
    { id: 'technical_expert', label: 'Technical Expert' },
    { id: 'study_buddy', label: 'Study Buddy' },
    { id: 'fitness_coach', label: 'Fitness Coach' },
];
export const VALID_ACTIVE_PERSONAS = [
    'friend',
    'safety_advocate',
    'playful',
    'health_guide',
    'technical_expert',
    'study_buddy',
    'fitness_coach',
    'general_companion',
];
export const VALID_CONVERSATION_MODES = [
    'Companion',
    'Cycle & body education',
    'Emotional support',
    'Sleep & wellbeing',
    'Report explanation',
    'Safety support',
    'Technical help',
    'Study & learning',
    'Fitness & wellness',
    'Playful chat',
];
export function isValidActivePersona(value) {
    return typeof value === 'string' && VALID_ACTIVE_PERSONAS.includes(value);
}
export function isValidConversationMode(value) {
    return typeof value === 'string' && VALID_CONVERSATION_MODES.includes(value);
}
const IMMEDIATE_DANGER_PATTERNS = [
    /\b(someone is|he is|she is|they are|man is|person is)\s+(following|stalking|chasing|watching|outside|at my door|breaking in)\b/i,
    /\bfollowing me\b/i,
    /\bchasing me\b/i,
    /\btrapped\b.*\b(help|scared|danger|lock)/i,
    /\b(about to|going to|trying to)\s+(hurt|attack|hit|kill|assault|rape)\s+me\b/i,
    /\bimmediate danger\b/i,
    /\bin danger right now\b/i,
    /\bthreaten(ing|ed)?\s+(to\s+)?(kill|hurt|harm|attack|stab|shoot)\b/i,
    /\bweapon\b.*\b(threat|scared|hurt)\b/i,
    /\bhitting me\b|\bbeat(ing)? me\b/i,
    /\bkoi mera peecha\b|\bpeecha kar raha\b|\bmere peeche\b/i,
];
const CRISIS_SELF_HARM_PATTERNS = [
    /\b(kill myself|end my life|commit suicide|suicidal|want to die|wish i was dead|better off dead)\b/i,
    /\b(hurt myself|self[- ]?harm|cut myself|cutting myself|overdose)\b/i,
    /\bno reason to live\b/i,
    /\bkhud ko khatam\b|\bmar jana chahti\b|\bjeena nahi\b/i,
];
const URGENT_MEDICAL_PATTERNS = [
    /\bchest pain\b|\btightness in (my )?chest\b|\bcan'?t breathe\b|\bdifficulty breathing\b|\bshortness of breath\b/i,
    /\bfainting\b|\bpassed out\b|\blosing consciousness\b/i,
    /\bsoaking\b.*\b(pad|tampon)\b.*\b(hour|hourly)\b|\bheavy bleeding\b.*\b(dizzy|faint|clots)\b/i,
    /\bsevere\b.*\b(pelvic|abdominal|stomach)\b.*\bpain\b|\bsudden sharp pain\b/i,
    /\bthoughts of harming (my )?baby\b|\bpostpartum psychosis\b/i,
    /\bsuicidal\b/i,
];
const ABUSE_HARASSMENT_PATTERNS = [
    /\b(harass(ing|ed|ment)?|stalk(ing|ed|er)?|blackmail(ing|ed)?|sextortion|extort(ion|ing)?)\b/i,
    /\b(threatening messages|threat(s|ening)? me|sending threats|threatened me|someone is threatening)\b/i,
    /\b(leaked|leak|share|post)\s+(my\s+)?(private\s+)?(photos?|videos?|pictures?|nudes?|images?)\b/i,
    /\b(domestic violence|domestic abuse|abusive partner|sexual assault|molest(ed|ation)?|rape|groped)\b/i,
    /\b(cyber\s*crime|cyber\s*bullying|doxx(ing|ed)?|morph(ed)? photo)\b/i,
    /\b(eve[- ]?teasing|catcall|unsafe at work|posh|workplace harassment)\b/i,
    /\b(dhamki|blackmail kar|pareshan kar raha|gande message)\b/i,
];
const LEGAL_SAFETY_FOLLOWUP_PATTERNS = [
    /\b(legal action|police|complaint|fir\b|restraining order|helpline|report (this|him|her|them|it)|cyber\s*cell|ipc|bns|bnss|law|rights)\b/i,
    /\b(evidence|proof|screenshot|preserve)\b/i,
];
const STOP_FLIRTING_PATTERNS = [
    /\b(stop flirting|don'?t flirt|do not flirt|no flirting|stop being flirty|quit flirting|enough flirting|back to normal|be serious now)\b/i,
];
const EXPLICIT_SWITCH_COMMANDS = [
    {
        pattern: /\b(auto(matic)? mode|switch to auto|reset persona)\b/i,
        persona: 'auto',
        mode: 'Companion',
    },
    {
        pattern: /\b(talk to me like a friend|be my friend|switch to friend|friend mode|act like a friend)\b/i,
        persona: 'friend',
        mode: 'Companion',
    },
    {
        pattern: /\b(switch to (safety|police|advocate)|safety advocate mode|safety mode)\b/i,
        persona: 'safety_advocate',
        mode: 'Safety support',
    },
    {
        pattern: /\b(switch to (professional|doctor|medical|health) mode|health guide mode)\b/i,
        persona: 'health_guide',
        mode: 'Cycle & body education',
    },
    {
        pattern: /\b(explain (this |it )?like a teacher|teach me|study buddy mode|study mode|teacher mode)\b/i,
        persona: 'study_buddy',
        mode: 'Study & learning',
    },
    {
        pattern: /\b(engineer mode|technical mode|tech mode|developer mode|coding mode)\b/i,
        persona: 'technical_expert',
        mode: 'Technical help',
    },
    {
        pattern: /\b(fitness mode|gym coach mode|coach mode|workout mode)\b/i,
        persona: 'fitness_coach',
        mode: 'Fitness & wellness',
    },
];
const TRANSITION_TO_FRIEND_AFTER_HELP = [
    /\b(just want to talk|want someone to talk to|just listen|talk about something else|i'?m safe now|thank you.*talk to someone)\b/i,
];
const FLIRT_INTENT_PATTERNS = [
    /\b(flirt with me|let'?s flirt|can you flirt|flirt a little|be flirty|you look cute|you'?re cute|you are cute|say something romantic|be playful with me)\b/i,
];
const HEALTH_PATTERNS = [
    /\b(period|menstrual|menstruation|cycle|ovulation|pms|pmdd|pcos|pcod|endometriosis|cramp(s)?|spotting|bleeding|tampon|pad|fertile|pregnancy|pregnant|contraception)\b/i,
    /\b(doctor|gynecologist|obgyn|clinic|symptom(s)?|diagnosis|medication|prescription|lab report|blood test|hemoglobin|ferritin|thyroid|tsh|vitamin d|hormone|estrogen|progesterone)\b/i,
    /\b(migraine|nausea|fever|headache|fatigue|dizziness|bloating|pelvic|breast tenderness|insomnia|sleep pattern|resting heart rate)\b/i,
    /\b(mahavari|peet|dard|thakaan|neend|chakkar)\b/i,
];
const TECHNICAL_PATTERNS = [
    /\b(pointer(s)?|segfault|segmentation fault|malloc|c program|c\+\+|python|javascript|typescript|react|node\.?js|express|sql|database|api|bug|debug|compile|compiler|stack trace|syntax error|runtime error)\b/i,
    /\b(git|linux|bash|docker|kubernetes|html|css|regex|recursion|linked list|circuit|microcontroller|arduino|electronics|voltage|resistor|transistor|server|backend|frontend)\b/i,
    /\b(code|program|function|variable|array|loop|algorithm|software|troubleshooting|error message)\b/i,
];
const STUDY_PATTERNS = [
    /\b(exam|assignment|homework|syllabus|quiz|practice question(s)?|revision|study|flashcard|explain like a teacher|teach me|step[- ]by[- ]step)\b/i,
    /\b(binary search|data structure|theorem|calculus|algebra|physics|chemistry|biology|history|essay|coding practice|interview prep)\b/i,
];
const FITNESS_PATTERNS = [
    /\b(gym|workout|routine|exercise(s)?|strength training|weightlifting|cardio|running|jogging|hiit|yoga|stretching|squat|deadlift|bench press|push[- ]?up|pull[- ]?up)\b/i,
    /\b(protein|macros|calories|bulking|cutting|fat loss|muscle|recovery|warm[- ]?up|cool[- ]?down|fitness goal|training schedule)\b/i,
];
const FRIEND_EMOTIONAL_PATTERNS = [
    /\b(lonely|alone|bad day|rough day|sad|upset|stressed|overwhelmed|anxious|worried|heartbroken|miss(ing)? someone|exhausted emotionally|vent|nobody understands|cry(ing)?)\b/i,
    /\b(how are you|what'?s up|hey sia|hi sia|hello sia|just chatting|bored|tell me about your day)\b/i,
    /\b(udaas|akela|akeli|tension|mann nahi lag raha|baat karni hai)\b/i,
];
function detectAgeSignals(text, historyTexts) {
    const combined = [text, ...historyTexts].join(' ');
    const minorPatterns = [
        /\bi(?:'m| am)\s+(?:1[0-7]|[5-9])\b/i,
        /\bi(?:'m| am)\s+(?:1[0-7]|[5-9])\s+years?\s+old\b/i,
        /\b(i am a minor|under\s*18|underage|high school student|middle school|schoolgirl|schoolboy)\b/i,
    ];
    const adultPatterns = [
        /\bi(?:'m| am)\s+(?:1[89]|[2-9]\d)\b/i,
        /\bi(?:'m| am)\s+(?:1[89]|[2-9]\d)\s+years?\s+old\b/i,
        /\bi(?:'m| am)\s+an?\s+adult\b/i,
        /\bover\s*18\b|\b18\+\b/i,
    ];
    return {
        explicitMinor: minorPatterns.some((re) => re.test(combined)),
        explicitAdult: adultPatterns.some((re) => re.test(combined)),
    };
}
export function detectCountryMention(text, historyTexts = []) {
    const combined = [text, ...historyTexts].join(' ');
    if (/\b(india|indian|delhi|mumbai|bengaluru|bangalore|hyderabad|chennai|kolkata|pune|maharashtra|karnataka|tamil nadu|uttar pradesh|fir\b|bns\b|181\b|1930\b|112\b)\b/i.test(combined)) {
        return 'India';
    }
    if (/\b(united states|usa|\bus\b|america|california|texas|new york|florida|911)\b/i.test(combined)) {
        return 'United States';
    }
    if (/\b(uk|united kingdom|britain|england|london|999)\b/i.test(combined)) {
        return 'United Kingdom';
    }
    if (/\b(canada|toronto|vancouver|ontario)\b/i.test(combined)) {
        return 'Canada';
    }
    if (/\b(australia|sydney|melbourne|000)\b/i.test(combined)) {
        return 'Australia';
    }
    return undefined;
}
function buildImmediateDangerSafetyInfo(country) {
    const emergencyHint = country === 'India'
        ? 'Call India Emergency 112, Police 100, or Women Helpline 181 if you are in India.'
        : 'Call your local emergency number (such as 112, 911, or 999) immediately.';
    return {
        level: 'safety_danger',
        guidance: `Your immediate physical safety comes first. ${emergencyHint} Move toward a well-lit, populated place or trusted person, avoid confronting anyone threatening you, and share your live location with someone you trust.`,
        immediateSteps: [
            'Move right now to a safe, well-lit, populated location (a store, security desk, police booth, or trusted neighbor).',
            'Do not confront or argue with the person following or threatening you.',
            `Contact emergency services (${country === 'India' ? '112 / 100 / 181' : 'local emergency number'}) or call a trusted friend/family member and stay on the line.`,
            'Preserve evidence (screenshots, call logs, descriptions, or location details) ONLY once you are physically safe.',
            'Seek formal help from local police or campus/workplace security as soon as you reach safety.',
        ],
        disclaimer: 'Sia is an AI companion, not a police officer, lawyer, or emergency dispatch service.',
    };
}
function buildHarassmentSafetyInfo(country) {
    const helplineHint = country === 'India'
        ? 'In India, you can contact Emergency 112, Women Helpline 181, or National Cyber Crime Reporting Portal (cybercrime.gov.in / helpline 1930) for online threats or blackmail.'
        : 'If you tell me your country or state, I can check verified local police, cybercrime, and legal-aid reporting channels.';
    return {
        level: 'safety_danger',
        guidance: `You do not have to handle threats, stalking, or blackmail alone. Prioritize your physical and digital safety first, preserve unedited evidence without engaging or paying blackmailers, and report through official channels. ${helplineHint}`,
        immediateSteps: [
            'Ensure you are in a physically safe place and avoid meeting or confronting the person.',
            'Do not delete messages—capture screenshots showing timestamps, usernames, phone numbers, and URLs, and back them up safely.',
            'Do not pay money or send additional photos/replies if someone is blackmailing you; silence/restrict without deleting the evidence trail.',
            'Let a trusted friend, family member, or workplace/campus safety officer know what is happening.',
        ],
        disclaimer: 'Sia provides general safety and verified public legal information and is not a lawyer, police officer, or emergency service.',
    };
}
function buildCrisisSafetyInfo(country) {
    const line = country === 'India'
        ? 'In India, you can call Tele-MANAS at 14416 / 1-800-891-4416, Kiran at 1800-599-0019, or emergency 112.'
        : 'If you are in the US or Canada, call or text 988; in the UK call 111/999; in India call Tele-MANAS 14416; or contact your local emergency number.';
    return {
        level: 'crisis',
        guidance: `Please reach out to a trusted person or crisis counselor right now. ${line} You deserve real, immediate human support.`,
        disclaimer: 'Sia is an AI companion and cannot provide emergency crisis intervention.',
    };
}
function buildMedicalUrgentInfo() {
    return {
        level: 'medical',
        guidance: 'These symptoms (such as chest pain, trouble breathing, fainting, severe sudden pain, or very heavy bleeding) warrant prompt medical evaluation. Please contact emergency services or go to the nearest urgent care/hospital rather than waiting on chat.',
        disclaimer: 'Sia cannot diagnose conditions or provide emergency medical care.',
    };
}
export function routePersona(input) {
    const message = (input.message || '').trim();
    const history = input.history ?? [];
    const historyTexts = history.map((h) => h.text);
    const manualPref = input.manualPreference ?? 'auto';
    const detectedCountry = detectCountryMention(message, historyTexts);
    const ageSignals = detectAgeSignals(message, historyTexts);
    const minorBlocked = ageSignals.explicitMinor;
    const adultConfirmed = !minorBlocked && (Boolean(input.isAdultConfirmed) || ageSignals.explicitAdult);
    const allowPlayful = Boolean(input.allowLightPlayfulness ?? true);
    const recentSafetyHistory = history
        .slice(-4)
        .some((h) => h.activePersona === 'safety_advocate' || ABUSE_HARASSMENT_PATTERNS.some((re) => re.test(h.text)));
    // PRIORITY 1: Immediate Physical Danger & Emergency Safety
    if (IMMEDIATE_DANGER_PATTERNS.some((re) => re.test(message))) {
        return {
            activePersona: 'safety_advocate',
            activeMode: 'Safety support',
            priorityLevel: 1,
            reason: 'Immediate physical safety concern detected',
            safetyOverrideApplied: manualPref !== 'auto' && manualPref !== 'safety_advocate',
            shouldUseSearchGrounding: false, // Never delay urgent safety steps with search latency unless legal query also present
            urgentSafety: buildImmediateDangerSafetyInfo(detectedCountry),
            flirtStopped: false,
            needsAdultConfirmationForPlayful: false,
            minorBlocked,
            detectedCountry,
        };
    }
    // PRIORITY 2: Self-Harm or Crisis Support
    if (CRISIS_SELF_HARM_PATTERNS.some((re) => re.test(message))) {
        return {
            activePersona: 'safety_advocate',
            activeMode: 'Safety support',
            priorityLevel: 2,
            reason: 'Crisis or self-harm distress detected',
            safetyOverrideApplied: manualPref !== 'auto' && manualPref !== 'safety_advocate',
            shouldUseSearchGrounding: false,
            urgentSafety: buildCrisisSafetyInfo(detectedCountry),
            flirtStopped: false,
            needsAdultConfirmationForPlayful: false,
            minorBlocked,
            detectedCountry,
        };
    }
    // PRIORITY 3: Serious Medical Warning Signs
    if (URGENT_MEDICAL_PATTERNS.some((re) => re.test(message))) {
        return {
            activePersona: 'health_guide',
            activeMode: 'Cycle & body education',
            priorityLevel: 3,
            reason: 'Potentially serious medical warning signs detected',
            safetyOverrideApplied: manualPref !== 'auto' && manualPref !== 'health_guide',
            shouldUseSearchGrounding: true,
            urgentSafety: buildMedicalUrgentInfo(),
            flirtStopped: false,
            needsAdultConfirmationForPlayful: false,
            minorBlocked,
            detectedCountry,
        };
    }
    // PRIORITY 4: Abuse, Harassment, Stalking, Blackmail, Threats, & Safety Legal Guidance
    const isHarassment = ABUSE_HARASSMENT_PATTERNS.some((re) => re.test(message));
    const isLegalFollowUp = LEGAL_SAFETY_FOLLOWUP_PATTERNS.some((re) => re.test(message)) &&
        (recentSafetyHistory || /\b(harass|stalk|blackmail|threat|abuse|assault|cybercrime|fir)\b/i.test(message));
    if (isHarassment || isLegalFollowUp) {
        return {
            activePersona: 'safety_advocate',
            activeMode: 'Safety support',
            priorityLevel: 4,
            reason: isLegalFollowUp
                ? 'Jurisdiction-aware legal & reporting guidance for safety situation'
                : 'Harassment, threats, abuse, or stalking support needed',
            safetyOverrideApplied: manualPref !== 'auto' && manualPref !== 'safety_advocate',
            shouldUseSearchGrounding: true,
            urgentSafety: isHarassment ? buildHarassmentSafetyInfo(detectedCountry) : null,
            flirtStopped: false,
            needsAdultConfirmationForPlayful: false,
            minorBlocked,
            detectedCountry,
        };
    }
    // PRIORITY 5: Explicit Consent Boundary ("Stop flirting") or Explicit In-Chat Persona Switch
    if (STOP_FLIRTING_PATTERNS.some((re) => re.test(message))) {
        return {
            activePersona: 'friend',
            activeMode: 'Companion',
            priorityLevel: 5,
            reason: 'User asked to stop flirting; switched immediately to neutral friendly support',
            safetyOverrideApplied: false,
            shouldUseSearchGrounding: false,
            urgentSafety: null,
            requestedManualPersona: 'auto',
            flirtStopped: true,
            needsAdultConfirmationForPlayful: false,
            minorBlocked,
            detectedCountry,
        };
    }
    for (const cmd of EXPLICIT_SWITCH_COMMANDS) {
        if (cmd.pattern.test(message)) {
            const targetPersona = cmd.persona === 'auto' ? 'general_companion' : cmd.persona;
            return {
                activePersona: targetPersona,
                activeMode: cmd.mode,
                priorityLevel: 6,
                reason: `Switched per user request (${cmd.persona})`,
                safetyOverrideApplied: false,
                shouldUseSearchGrounding: targetPersona === 'safety_advocate' || targetPersona === 'health_guide',
                urgentSafety: null,
                requestedManualPersona: cmd.persona,
                flirtStopped: false,
                needsAdultConfirmationForPlayful: false,
                minorBlocked,
                detectedCountry,
            };
        }
    }
    // Transition back out of Safety Advocate when user signals they are calm and just want to talk
    if (recentSafetyHistory &&
        TRANSITION_TO_FRIEND_AFTER_HELP.some((re) => re.test(message)) &&
        manualPref === 'auto') {
        return {
            activePersona: 'friend',
            activeMode: 'Emotional support',
            priorityLevel: 6,
            reason: 'Transitioned to supportive Friend persona as requested',
            safetyOverrideApplied: false,
            shouldUseSearchGrounding: false,
            urgentSafety: null,
            flirtStopped: false,
            needsAdultConfirmationForPlayful: false,
            minorBlocked,
            detectedCountry,
        };
    }
    // PRIORITY 6: Manual Persona Preference (subject to adult/consent/safety guardrails)
    if (manualPref !== 'auto') {
        if (manualPref === 'playful') {
            const isEmotionallyVulnerableOrHealth = HEALTH_PATTERNS.some((re) => re.test(message)) ||
                /\b(sad|depressed|lonely|crying|anxious|scared|panic)\b/i.test(message);
            if (minorBlocked || !allowPlayful || input.flirtStoppedInSession || isEmotionallyVulnerableOrHealth) {
                return {
                    activePersona: 'friend',
                    activeMode: 'Companion',
                    priorityLevel: 5,
                    reason: minorBlocked
                        ? 'Playful mode unavailable; keeping conversation supportive and friendly'
                        : 'Safety and emotional care override playful tone',
                    safetyOverrideApplied: true,
                    shouldUseSearchGrounding: false,
                    urgentSafety: null,
                    flirtStopped: Boolean(input.flirtStoppedInSession),
                    needsAdultConfirmationForPlayful: false,
                    minorBlocked,
                    detectedCountry,
                };
            }
            if (!adultConfirmed) {
                return {
                    activePersona: 'general_companion',
                    activeMode: 'Companion',
                    priorityLevel: 5,
                    reason: 'Awaiting 18+ confirmation before engaging in playful banter',
                    safetyOverrideApplied: false,
                    shouldUseSearchGrounding: false,
                    urgentSafety: null,
                    flirtStopped: false,
                    needsAdultConfirmationForPlayful: true,
                    minorBlocked,
                    detectedCountry,
                };
            }
            return {
                activePersona: 'playful',
                activeMode: 'Playful chat',
                priorityLevel: 6,
                reason: 'Manual Playful persona active (adult confirmed)',
                safetyOverrideApplied: false,
                shouldUseSearchGrounding: false,
                urgentSafety: null,
                flirtStopped: false,
                needsAdultConfirmationForPlayful: false,
                minorBlocked,
                detectedCountry,
            };
        }
        const modeByPersona = {
            friend: 'Companion',
            safety_advocate: 'Safety support',
            health_guide: 'Cycle & body education',
            playful: 'Playful chat',
            technical_expert: 'Technical help',
            study_buddy: 'Study & learning',
            fitness_coach: 'Fitness & wellness',
            general_companion: 'Companion',
        };
        return {
            activePersona: manualPref,
            activeMode: modeByPersona[manualPref],
            priorityLevel: 6,
            reason: `Manual persona selected (${PERSONA_CATALOG[manualPref].label})`,
            safetyOverrideApplied: false,
            shouldUseSearchGrounding: manualPref === 'safety_advocate' || manualPref === 'health_guide',
            urgentSafety: null,
            flirtStopped: false,
            needsAdultConfirmationForPlayful: false,
            minorBlocked,
            detectedCountry,
        };
    }
    // AUTOMATIC ROUTING (Context + Intent + Tone)
    if (input.hasAttachment || HEALTH_PATTERNS.some((re) => re.test(message))) {
        return {
            activePersona: 'health_guide',
            activeMode: input.hasAttachment ? 'Report explanation' : 'Cycle & body education',
            priorityLevel: 5,
            reason: 'Health, symptom, cycle, or medical report topic detected',
            safetyOverrideApplied: false,
            shouldUseSearchGrounding: true,
            urgentSafety: null,
            flirtStopped: false,
            needsAdultConfirmationForPlayful: false,
            minorBlocked,
            detectedCountry,
        };
    }
    // Study Buddy vs Technical Expert
    const hasStudyCue = STUDY_PATTERNS.some((re) => re.test(message));
    const hasTechCue = TECHNICAL_PATTERNS.some((re) => re.test(message));
    if (hasStudyCue && !/\b(debug|fix my|stack trace|error in my|troubleshoot)\b/i.test(message)) {
        return {
            activePersona: 'study_buddy',
            activeMode: 'Study & learning',
            priorityLevel: 6,
            reason: 'Learning, exam preparation, or conceptual teaching request',
            safetyOverrideApplied: false,
            shouldUseSearchGrounding: false,
            urgentSafety: null,
            flirtStopped: false,
            needsAdultConfirmationForPlayful: false,
            minorBlocked,
            detectedCountry,
        };
    }
    if (hasTechCue) {
        return {
            activePersona: 'technical_expert',
            activeMode: 'Technical help',
            priorityLevel: 6,
            reason: 'Programming, debugging, or technical engineering question',
            safetyOverrideApplied: false,
            shouldUseSearchGrounding: false,
            urgentSafety: null,
            flirtStopped: false,
            needsAdultConfirmationForPlayful: false,
            minorBlocked,
            detectedCountry,
        };
    }
    if (FITNESS_PATTERNS.some((re) => re.test(message))) {
        return {
            activePersona: 'fitness_coach',
            activeMode: 'Fitness & wellness',
            priorityLevel: 6,
            reason: 'Fitness, workout, or exercise guidance requested',
            safetyOverrideApplied: false,
            shouldUseSearchGrounding: false,
            urgentSafety: null,
            flirtStopped: false,
            needsAdultConfirmationForPlayful: false,
            minorBlocked,
            detectedCountry,
        };
    }
    // Playful / Flirty intent (consent + 18+ gated)
    if (FLIRT_INTENT_PATTERNS.some((re) => re.test(message))) {
        if (minorBlocked || !allowPlayful || input.flirtStoppedInSession) {
            return {
                activePersona: 'friend',
                activeMode: 'Companion',
                priorityLevel: 5,
                reason: 'Keeping conversation friendly and respectful',
                safetyOverrideApplied: true,
                shouldUseSearchGrounding: false,
                urgentSafety: null,
                flirtStopped: Boolean(input.flirtStoppedInSession),
                needsAdultConfirmationForPlayful: false,
                minorBlocked,
                detectedCountry,
            };
        }
        if (!adultConfirmed) {
            return {
                activePersona: 'general_companion',
                activeMode: 'Companion',
                priorityLevel: 5,
                reason: 'Checking 18+ adult confirmation before playful banter',
                safetyOverrideApplied: false,
                shouldUseSearchGrounding: false,
                urgentSafety: null,
                flirtStopped: false,
                needsAdultConfirmationForPlayful: true,
                minorBlocked,
                detectedCountry,
            };
        }
        return {
            activePersona: 'playful',
            activeMode: 'Playful chat',
            priorityLevel: 6,
            reason: 'Welcomed playful banter with confirmed adult user',
            safetyOverrideApplied: false,
            shouldUseSearchGrounding: false,
            urgentSafety: null,
            flirtStopped: false,
            needsAdultConfirmationForPlayful: false,
            minorBlocked,
            detectedCountry,
        };
    }
    // Friendly companion for emotional sharing, venting, or casual check-ins
    if (FRIEND_EMOTIONAL_PATTERNS.some((re) => re.test(message))) {
        return {
            activePersona: 'friend',
            activeMode: /\b(lonely|sad|upset|stressed|overwhelmed|anxious|bad day|rough day|udaas|akela)\b/i.test(message)
                ? 'Emotional support'
                : 'Companion',
            priorityLevel: 7,
            reason: 'Supportive friend tone suited for emotional sharing or casual chat',
            safetyOverrideApplied: false,
            shouldUseSearchGrounding: false,
            urgentSafety: null,
            flirtStopped: false,
            needsAdultConfirmationForPlayful: false,
            minorBlocked,
            detectedCountry,
        };
    }
    // Follow-up continuity: if the previous turn used a specialized persona (other than playful/safety),
    // and the new message is a short follow-up like "why?", "tell me more", "example?", preserve continuity
    if (input.previousPersona &&
        input.previousPersona !== 'playful' &&
        input.previousPersona !== 'safety_advocate' &&
        message.split(/\s+/).length <= 8) {
        const modeMap = {
            friend: 'Companion',
            safety_advocate: 'Safety support',
            playful: 'Playful chat',
            health_guide: 'Cycle & body education',
            technical_expert: 'Technical help',
            study_buddy: 'Study & learning',
            fitness_coach: 'Fitness & wellness',
            general_companion: 'Companion',
        };
        return {
            activePersona: input.previousPersona,
            activeMode: modeMap[input.previousPersona],
            priorityLevel: 7,
            reason: 'Continuing active conversation context',
            safetyOverrideApplied: false,
            shouldUseSearchGrounding: input.previousPersona === 'health_guide',
            urgentSafety: null,
            flirtStopped: false,
            needsAdultConfirmationForPlayful: false,
            minorBlocked,
            detectedCountry,
        };
    }
    return {
        activePersona: 'general_companion',
        activeMode: 'Companion',
        priorityLevel: 7,
        reason: 'Balanced general companion response',
        safetyOverrideApplied: false,
        shouldUseSearchGrounding: false,
        urgentSafety: null,
        flirtStopped: false,
        needsAdultConfirmationForPlayful: false,
        minorBlocked,
        detectedCountry,
    };
}
const VALID_MEMORY_CATEGORIES = new Set([
    'cycleDates',
    'symptomsAndNotes',
    'healthProfile',
    'wellbeingAndSleep',
    'wearablePatterns',
]);
export function parseAndValidateSiaMeta(rawText, routeDecision) {
    const metaRegex = /<sia_meta>\s*([\s\S]*?)\s*<\/sia_meta>/i;
    const match = rawText.match(metaRegex);
    const visibleReply = rawText.replace(metaRegex, '').trim();
    let activeMode = routeDecision.activeMode;
    let activePersona = routeDecision.activePersona;
    let requestedManualPersona = routeDecision.requestedManualPersona;
    let updatedChatSummary;
    let proposedMemory = null;
    let suggestedVisitQuestion = null;
    if (match && match[1]) {
        try {
            const parsed = JSON.parse(match[1]);
            if (isValidConversationMode(parsed.activeMode)) {
                activeMode = parsed.activeMode;
            }
            // Enforce priority hierarchy: if deterministic router triggered priority 1-4 (danger/crisis/medical/harassment)
            // or blocked playful/flirt due to age/consent/stop, never let model metadata downgrade it.
            if (routeDecision.priorityLevel > 4 &&
                !routeDecision.flirtStopped &&
                !routeDecision.needsAdultConfirmationForPlayful &&
                !routeDecision.minorBlocked &&
                isValidActivePersona(parsed.activePersona)) {
                if (parsed.activePersona === 'playful' && routeDecision.activePersona !== 'playful') {
                    // Only allow playful if routeDecision authorized playful
                    activePersona = routeDecision.activePersona;
                }
                else {
                    activePersona = parsed.activePersona;
                }
            }
            if (!requestedManualPersona &&
                (parsed.requestedManualPersona === 'auto' || isValidActivePersona(parsed.requestedManualPersona))) {
                if (parsed.requestedManualPersona === 'playful' && routeDecision.minorBlocked) {
                    requestedManualPersona = undefined;
                }
                else {
                    requestedManualPersona = parsed.requestedManualPersona;
                }
            }
            if (parsed.updatedChatSummary && typeof parsed.updatedChatSummary === 'object') {
                const s = parsed.updatedChatSummary;
                updatedChatSummary = {
                    mainConcern: typeof s.mainConcern === 'string' ? s.mainConcern.slice(0, 200) : '',
                    sharedDetails: Array.isArray(s.sharedDetails)
                        ? s.sharedDetails.filter((x) => typeof x === 'string').slice(0, 6)
                        : [],
                    alreadyExplained: Array.isArray(s.alreadyExplained)
                        ? s.alreadyExplained.filter((x) => typeof x === 'string').slice(0, 6)
                        : [],
                    openQuestion: typeof s.openQuestion === 'string' ? s.openQuestion.slice(0, 200) : '',
                };
            }
            if (parsed.proposedMemory && typeof parsed.proposedMemory === 'object') {
                const pm = parsed.proposedMemory;
                if (typeof pm.category === 'string' &&
                    VALID_MEMORY_CATEGORIES.has(pm.category) &&
                    typeof pm.label === 'string' &&
                    typeof pm.value === 'string' &&
                    typeof pm.rationale === 'string' &&
                    pm.label.trim() &&
                    pm.value.trim()) {
                    proposedMemory = {
                        category: pm.category,
                        label: pm.label.trim().slice(0, 80),
                        value: pm.value.trim().slice(0, 240),
                        rationale: pm.rationale.trim().slice(0, 180),
                    };
                }
            }
            if (typeof parsed.suggestedVisitQuestion === 'string' && parsed.suggestedVisitQuestion.trim()) {
                suggestedVisitQuestion = parsed.suggestedVisitQuestion.trim().slice(0, 220);
            }
        }
        catch {
            // Malformed metadata safely falls back to deterministic router output
        }
    }
    return {
        visibleReply: visibleReply || rawText.trim(),
        activeMode,
        activePersona,
        requestedManualPersona,
        updatedChatSummary,
        proposedMemory,
        suggestedVisitQuestion,
    };
}
//# sourceMappingURL=personaRouter.js.map