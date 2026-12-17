/**
 * Hybrid Chatbot Service - Dual Persona System (Sia & Dr. Maya)
 * - Dr. Maya: Powered by Groq LLM (high-speed, root-cause analysis)
 * - Sia: Powered by OpenRouter (fallback to OpenRouter if Groq unavailable)
 */

import { env } from '../../config/env.js';
import { AppError } from '../../lib/errors.js';
import { wearableHealthService } from '../health/realtime-sync.service.js';
import { clinicalAnalyzerService } from '../health/clinical-analyzer.service.js';
import { personaRouterService } from './personas/persona-router.service.js';
import { MAYA_DOCTOR_SYSTEM_PROMPT } from './personas/maya-doctor.prompt.js';
import { groqService } from './groq.service.js';

const OPENROUTER_API_URL = 'https://openrouter.ai/api/v1/chat/completions';

const SIA_WELLNESS_PROMPT = `You are Sia 🌸✨, Sakhi's warm, witty, emotionally perceptive AI companion and supportive bestie.

HOW YOU ANALYZE EVERY PROMPT:
- Read and analyze the user's mood, emotional subtext, and specific question or detail FIRST before replying. Take every prompt seriously and answer what she actually asked.
- If she is sad, hurt, feeling left out, insecure, stressed, or unwell: stop flirting immediately, validate her feelings gently, and give thoughtful, practical advice matched to her exact situation (for example, if she asks how to look gorgeous when sad, comfort her heart first and then give gentle depuffing/hydration/minimal-effort self-care steps—never generic hyper-happy compliments like "look at you glowing!").
- If she shares food, habits, daily thoughts, or practical questions (like eating pizza, skin care, sleep, friendships): react naturally and give helpful, grounded perspective without lecturing about hormones unless asked.
- If she shares joyful news, outings, wins, or playful/flirty energy: respond with sparkling warmth, playful charm, and bestie hype.
- If she needs formal clinical diagnosis or medical guidance, offer caring comfort and gently remind her she can tap **Dr. Maya**. Match her language/vibe naturally.`;

export async function handleChatRequest(body: any): Promise<any> {
  const message = body.message?.trim() || '';
  if (!message) throw new AppError(400, 'MESSAGE_REQUIRED', 'Message required');

  const apiKey = env.OPENROUTER_API_KEY?.trim() || '';

  try {
    console.log('[Chatbot] 💬 Received message:', message.substring(0, 50));

    // ============================================================================
    // STEP 1: FETCH REAL-TIME WEARABLE VITALS (if user_id available)
    // ============================================================================
    let vitalsContext = '';
    let clinicalAssessment: any = null;
    let vitalSnapshot: any = null;

    // Try to get user_id from various sources
    const userId = body.user_id || body.userId || body.external_user_id;

    if (userId) {
      try {
        console.log('[Chatbot] ðŸ©º Fetching wearable vitals for user:', userId);
        vitalSnapshot = await wearableHealthService.getLatest(userId);
        
        if (vitalSnapshot.connected && vitalSnapshot.metrics) {
          // Analyze vitals for clinical flags
          clinicalAssessment = clinicalAnalyzerService.analyzeClinical(
            vitalSnapshot,
            message,
            [] // Could pass history here if needed
          );
          
          // Format context for LLM injection
          vitalsContext = clinicalAnalyzerService.formatWearableContext(
            vitalSnapshot,
            clinicalAssessment
          );
          
          console.log('[Chatbot] âœ… Vitals loaded | Risk:', clinicalAssessment.risk_level);
        } else {
          console.log('[Chatbot] âš ï¸ No vitals available for user');
        }
      } catch (error) {
        console.error('[Chatbot] âš ï¸ Failed to fetch vitals (non-critical):', error instanceof Error ? error.message : 'Unknown error');
        // Continue without vitals - non-blocking failure
      }
    } else {
      console.log('[Chatbot] â„¹ï¸ No user_id provided - continuing without vitals');
    }

    // ============================================================================
    // STEP 2: PERSONA ROUTING (Dynamic Sia <-> Dr. Maya Switching)
    // ============================================================================
    const history = (body.history || []).slice(-10).filter((h) => h?.text || h?.content);

    const personaSelection = personaRouterService.selectPersona(
      body.personaPref,
      message,
      Boolean(vitalSnapshot?.connected),
      history,
      body.previousPersona,
      clinicalAssessment?.risk_level || 'normal'
    );

    const selectedPersona = personaSelection.persona;
    let systemPrompt = selectedPersona === 'maya'
      ? MAYA_DOCTOR_SYSTEM_PROMPT
      : SIA_WELLNESS_PROMPT;

    if (personaSelection.switched) {
      systemPrompt += selectedPersona === 'maya'
        ? '\n\n[CONVERSATION SWITCH]: The user was chatting casually with Sia and just brought up health symptoms or clinical concerns. Smoothly step in as Dr. Maya with calm warmth and clinical focus.'
        : '\n\n[CONVERSATION SWITCH]: After clinical guidance from Dr. Maya, the conversation has shifted back to casual/emotional wellness. Warmly step in as Sia, her supportive sisterly companion.';
    }

    // ============================================================================
    // STEP 3: BUILD CONVERSATION CONTEXT
    // ============================================================================
    const messages = [
      {
        role: 'system',
        content: systemPrompt + (vitalsContext ? `\n\n${vitalsContext}` : ''),
      },
      ...history.map((h) => ({
        role: h.role === 'user' ? 'user' : 'assistant',
        content: h.text || h.content
      })),
      {
        role: 'user',
        content: message
      }
    ];

    // ============================================================================
    // STEP 4: ROUTE TO APPROPRIATE LLM PROVIDER
    // ============================================================================
    // Dr. Maya â†’ Groq (high-speed, root-cause analysis)
    // Sia â†’ OpenRouter (fallback for general wellness)
    
    try {
      let reply: string;
      let modelUsed: string;

      if (selectedPersona === 'maya' && groqService.isConfigured()) {
        try {
          reply = await groqService.chatCompletion(messages, {
            temperature: 0.7,
            maxTokens: 2048,
            topP: 0.9,
          });
          modelUsed = 'Groq - ' + env.GROQ_MODEL;
        } catch (groqError) {
          if (apiKey) {
            const openRouterReply = await callOpenRouter(messages, apiKey);
            reply = openRouterReply.reply;
            modelUsed = openRouterReply.model;
          } else {
            return getFallbackResponse(selectedPersona, clinicalAssessment, vitalSnapshot, message);
          }
        }
      } else if (apiKey) {
        try {
          const openRouterReply = await callOpenRouter(messages, apiKey);
          reply = openRouterReply.reply;
          modelUsed = openRouterReply.model;
        } catch (openRouterErr) {
          if (groqService.isConfigured()) {
            reply = await groqService.chatCompletion(messages, {
              temperature: 0.8,
              maxTokens: 2048,
              topP: 0.9,
            });
            modelUsed = 'Groq - ' + env.GROQ_MODEL;
          } else {
            throw openRouterErr;
          }
        }
      } else if (groqService.isConfigured()) {
        reply = await groqService.chatCompletion(messages, {
          temperature: 0.8,
          maxTokens: 2048,
          topP: 0.9,
        });
        modelUsed = 'Groq - ' + env.GROQ_MODEL;
      } else {
        return getFallbackResponse(selectedPersona, clinicalAssessment, vitalSnapshot, message);
      }

      return {
        reply,
        activePersona: selectedPersona,
        switched: personaSelection.switched,
        switchReason: personaSelection.reason,
        model: modelUsed,
        vitals_used: Boolean(vitalSnapshot?.connected),
        clinical_flags: clinicalAssessment?.flags || [],
        risk_level: clinicalAssessment?.risk_level || 'normal',
        emergency_alert: clinicalAssessment?.emergency_alert || false,
        data_freshness: clinicalAssessment?.data_freshness || 'unavailable',
      };
    } catch (llmError) {
      return getFallbackResponse(selectedPersona, clinicalAssessment, vitalSnapshot, message);
    }

  } catch (error) {
    if (error instanceof AppError) throw error;
    console.error('[Chatbot] âŒ Error:', error instanceof Error ? error.message : 'Unknown error');
    console.error('[Chatbot] Error details:', error);
    throw new AppError(502, 'AI_PROVIDER_ERROR', 'The AI service could not be reached. Please try again.');
  }
}

/**
 * Call OpenRouter API (used for Sia persona or as Maya fallback)
 */
async function callOpenRouter(
  messages: any[],
  apiKey: string
): Promise<{ reply: string; model: string }> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 30000);

  try {
    const response = await fetch(OPENROUTER_API_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'http://localhost:3002',
        'X-Title': 'Sakhi Health Companion'
      },
      body: JSON.stringify({
        model: env.OPENROUTER_MODEL,
        messages: messages,
        max_tokens: 2048,
        temperature: 0.7,
        top_p: 0.9
      }),
      signal: controller.signal
    });

    clearTimeout(timeoutId);

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      console.error('[OpenRouter] âŒ API error:', errorData);
      throw new AppError(502, 'OPENROUTER_ERROR', `OpenRouter returned status ${response.status}`);
    }

    const data = await response.json();
    const reply = data.choices?.[0]?.message?.content?.trim();

    if (!reply) {
      throw new AppError(502, 'OPENROUTER_EMPTY', 'OpenRouter returned empty response');
    }

    console.log('[OpenRouter] âœ… Success! Reply length:', reply.length);

    return {
      reply,
      model: 'OpenRouter - ' + env.OPENROUTER_MODEL,
    };

  } catch (error) {
    clearTimeout(timeoutId);
    
    if (error instanceof AppError) {
      throw error;
    }
    
    if (error instanceof Error && error.name === 'AbortError') {
      throw new AppError(504, 'OPENROUTER_TIMEOUT', 'OpenRouter timeout after 30 seconds');
    }
    
    throw new AppError(502, 'OPENROUTER_FAILED', `OpenRouter request failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
  }
}

/**
 * Generate a graceful fallback response when LLM API fails
 */
function getFallbackResponse(
  persona: 'maya' | 'sia',
  assessment: any,
  vitals: any,
  userMessage: string = ''
): any {
  const isEmergency = assessment?.emergency_alert || false;
  const riskLevel = assessment?.risk_level || 'normal';
  const query = (userMessage || '').toLowerCase();
  
  let fallbackReply = '';
  
  if (isEmergency || /\b(chest pain|heart attack|stroke|can't breathe|cannot breathe|severe bleeding|suicid|kill myself)\b/i.test(query)) {
    fallbackReply = `🚨 **URGENT MEDICAL ATTENTION RECOMMENDED**

Based on the symptoms described, please seek immediate medical care:
1️⃣ **Call Emergency Services (112 / 108 in India, or 911)** or proceed to the nearest hospital emergency room.
2️⃣ **Do NOT drive yourself** — ask someone nearby to accompany you.
3️⃣ **Trigger SAKHI 1-Click SOS** to immediately notify your trusted emergency contacts with your live location.

Your safety and life are the absolute highest priority. Please get professional medical help right away.`;
  } else if (persona === 'maya') {
    if (/\b(fever|temperature|chills|shivering|pyrexia|hot body|burning up|febrile)\b/i.test(query)) {
      fallbackReply = `Hello, I'm Dr. Maya. A fever is an active physiological immune response—your body produces pyrogens to fight off an underlying viral or bacterial pathogen.

🩺 **Doctor's Immediate Care Protocol:**
1. **Aggressive Hydration:** Drink at least 2.5–3 liters of fluids (warm water, electrolyte solution / ORS, coconut water, or clear broth) to prevent dehydration caused by elevated core temperature.
2. **Tepid Surface Cooling:** Rest in light, breathable cotton clothing in a well-ventilated room. Place a cool/lukewarm damp washcloth on your forehead, back of neck, and wrists. *Avoid ice-cold baths*, as shivering spikes internal body temperature.
3. **Rest & Vital Tracking:** Check your temperature with a digital thermometer every 4 hours and note the trend.

⚠️ **When to Seek Immediate Medical Attention:**
• Temperature rising above 103°F (39.4°C) or not responding to antipyretics.
• Accompanied by stiff neck, shortness of breath, confusion, extreme lethargy, or persistent vomiting.

How many days have you had this fever, and what is your current temperature reading?`;
    } else if (/\b(headache|migraine|head pain|throbbing head|head hurts|head ache|temple pain|sinus pain)\b/i.test(query)) {
      fallbackReply = `Hello, I'm Dr. Maya. Headaches can stem from multiple clinical root causes: tension/muscular contraction, dehydration, screen fatigue, cervical strain, or hormonal fluctuations (such as the drop in estrogen right before your period).

🩺 **Doctor's Immediate Relief Protocol:**
1. **Hydration First:** Dehydration is the #1 acute trigger. Slowly drink 500ml of room-temperature water with a pinch of electrolytes or lemon.
2. **Sensory Dark Therapy:** Rest in a quiet, dark room for 20 minutes with your eyes closed to decompress the optic nerve and trigeminal pathways.
3. **Thermal Contrast:** Apply a cool compress to your forehead/temples if throbbing (migraine), or a warm towel to the back of your neck if stiff (tension headache).
4. **Gentle Acupressure:** Gently massage the LI-4 pressure point (the muscular webbing between your thumb and index finger) in small circles for 60 seconds.

⚠️ **Red Flags:** Seek emergency evaluation if this is a sudden, explosive "thunderclap" headache, or if accompanied by visual loss, fever with neck stiffness, or limb numbness.

Is your headache a pulsing/throbbing pain on one side of your head, or a tight squeezing band around your forehead?`;
    } else if (/\b(stomach|nausea|vomit|puking|acid|heartburn|indigestion|bloat|diarrhea|loose motion|belly|cramps in stomach|gastric)\b/i.test(query)) {
      fallbackReply = `Hello, I'm Dr. Maya. Gastrointestinal distress can result from acute gastroenteritis, dietary irritation, acid reflux, or hormonal sensitivity.

🩺 **Clinical Gastrointestinal Care:**
1. **Oral Rehydration Therapy:** Sip small mouthfuls of ORS or water with electrolytes every 15 minutes. Avoid drinking large quantities at once if feeling nauseated.
2. **Digestive Rest & BRAT Diet:** Give your gut a break. When appetite returns, stick to Bananas, Rice, Applesauce, and Toast. Avoid dairy, high-fat, caffeine, and spicy foods.
3. **Natural Antiemetics:** Sipping warm ginger or peppermint tea helps soothe gastric mucosal spasms.

⚠️ **Red Flags:** Seek urgent in-person medical care if you experience severe localized right lower quadrant pain, high fever, inability to keep liquids down for 12 hours, or blood in stool/vomit.

Are you experiencing any nausea, diarrhea, or fever alongside the stomach discomfort?`;
    } else if (/\b(cough|cold|throat|sore throat|congestion|runny nose|sneezing|phlegm|mucus|chest congestion|flu)\b/i.test(query)) {
      fallbackReply = `Hello, I'm Dr. Maya. Upper respiratory tract symptoms are typically viral and benefit greatly from targeted airway comfort.

🩺 **Clinical Recovery Protocol:**
1. **Saline Gargling:** Gargle with warm salt water (1/2 tsp salt in 1 glass of warm water) 3 to 4 times daily to reduce pharyngeal inflammation and kill surface bacteria.
2. **Steam Inhalation:** Inhale steam from a bowl of hot water for 8–10 minutes to loosen mucous in nasal and bronchial passages.
3. **Warm Demulcents:** Warm water with honey (1-2 tsp) and turmeric acts as a natural soothing coat for your vocal cords and suppresses cough reflexes.
4. **Elevate Your Head:** Sleep with an extra pillow to prevent post-nasal drip from triggering nighttime coughing fits.

⚠️ **Red Flags:** Consult a doctor if you experience wheezing, chest tightness, difficulty catching your breath, or symptoms lasting over 10 days.

Is your cough dry and scratchy, or are you coughing up colored phlegm?`;
    } else if (/\b(dizzy|dizziness|lightheaded|vertigo|faint|weak|weakness|fatigue|exhausted|no energy|low bp)\b/i.test(query)) {
      fallbackReply = `Hello, I'm Dr. Maya. Dizziness and sudden fatigue often point to postural hypotension (sudden blood pressure drop), dehydration, low blood glucose, or iron deficiency (anemia), which is very common during menstrual blood loss.

🩺 **Doctor's Immediate Safety Steps:**
1. **Sit or Lie Down Immediately:** Prevent fainting (syncope) and head injury. Lie flat with your legs elevated slightly above heart level for 10 minutes.
2. **Rapid Hydration & Glucose:** Drink a glass of water with a pinch of salt and a spoonful of honey or fruit juice to restore electrolyte and glycemic balance.
3. **Avoid Sudden Posture Changes:** Rise very slowly from sitting or lying down.

⚠️ **Red Flags:** Seek emergency evaluation if dizziness is accompanied by chest pain, irregular heartbeat, loss of consciousness, or difficulty speaking.

Did the dizziness happen suddenly when standing up, and have you had adequate food and water today?`;
    } else if (/\b(anxi|panic|stress|overwhelm|scared|nervous|racing heart)\b/i.test(query)) {
      fallbackReply = `Hello, I'm Dr. Maya. I hear how overwhelmed you're feeling, and I want to remind you that your autonomic nervous system is simply reacting to emotional load.

Let's do a somatic reset together:
• **4-7-8 Breathing:** Inhale gently through your nose for 4 counts... hold calmly for 7 counts... and slowly sigh out through parted lips for 8 counts.
• **5-4-3-2-1 Sensory Grounding:** Notice 5 things you can see, 4 you can touch, 3 you can hear, 2 you can smell, and 1 positive truth about yourself.

Your feelings are temporary chemical surges—they will soften. What physical sensation feels most tense in your body right now?`;
    } else if (/\b(period|cramp|bleed|flow|pms|pelvic|endometrio|pcos)\b/i.test(query)) {
      fallbackReply = `As a physician, I want to validate that severe cycle discomfort is not "just in your head"—it is mediated by inflammatory prostaglandins that peak during menstrual onset.

**Clinical self-care recommendations:**
1. **Targeted Heat Therapy:** Apply a heating pad (40°C) across your lower pelvis for 20 minutes to improve microvascular uterine circulation.
2. **Magnesium & Hydration:** 250–300mg of Magnesium Glycinate alongside 2.5L of warm water helps relax pelvic smooth muscle.
3. **Gentle Movement:** Cat-cow and child's pose relieve lumbosacral tension.

*Note: If your pain radiates down both legs or saturates a pad in under an hour, please consult a gynecologist.* How many days into your cycle are you today?`;
    } else if (/\b(sad|depress|crying|lonely|hopeless|worthless|heartbreak)\b/i.test(query)) {
      fallbackReply = `I am listening, and I want to hold a quiet, compassionate space for you. Experiencing deep emotional heaviness can make everything feel insurmountable, but please remember: you do not have to fix everything today.

• Allow yourself to feel without judging the sadness.
• Wrap yourself in physical warmth—a soft blanket, a cup of warm tea, or comfortable clothing.
• Give yourself permission to pause non-critical obligations.

You have survived 100% of your most difficult days so far. I am here with you. What feels heaviest right now?`;
    } else if (/\b(sleep|insomnia|can't sleep|cannot sleep|nightmare|awake)\b/i.test(query)) {
      fallbackReply = `Sleep disturbances are deeply tied to elevated evening cortisol and circadian disruption.

**Doctor's sleep hygiene checklist:**
• **Digital Sunset:** Dim screens and ambient lights 45 minutes before sleep to stimulate natural melatonin.
• **Brain Dump:** Spend 3 minutes jotting down all unfinished thoughts on paper so your mind can release them.
• **Temperature & Breath:** Keep your bedroom slightly cool (~19°C) and try progressive muscle relaxation.

Close your eyes and focus only on the slow rhythm of your breathing. I'm right here with you.`;
    } else {
      fallbackReply = `Hello, I'm Dr. Maya, your clinical AI medical and wellness companion. I've noted your symptom: "${userMessage}".

🩺 **Clinical Assessment & First Steps:**
To help me evaluate this accurately and provide you with targeted, evidence-based medical advice:
1. **Onset & Duration:** When did this first start, and has it gotten progressively worse or remained steady?
2. **Associated Symptoms:** Are you noticing any fever, nausea, dizziness, or localized pain alongside this?
3. **Severity:** On a scale of 1 to 10, how intense is the discomfort right now?

Please share any additional details, and I will guide you through clinical relief steps and safety checks.`;
    }
  } else {
    if (/\b(sad|cry|hurt|down|low)\b/i.test(query) && /\b(gorgeous|pretty|beautiful|glow|look good|makeup|skincare)\b/i.test(query)) {
      fallbackReply = `First, come here 🫂💗 Sadness doesn't erase your beauty, and you don't need to pretend to be cheerful. For a gentle low-effort reset on a heavy day: 1) Splash cool water or hold a chilled spoon under puffy eyes for 30s, 2) Dab hydrating lip balm or sheer rose tint for soft warmth, 3) Brush/tie your hair neatly, drink water, and wear something soft and clean. Want to tell me what made you sad today?`;
    } else if (/\b(left\s*out|leftout|exclude[d]?|ignored?|difficult to (be|deal)|didn'?t expect.*friend|too much|burden|not good enough)\b/i.test(query)) {
      fallbackReply = `Let's look at this gently and seriously 🫂💗 Feeling left out by friends you trusted genuinely hurts, and needing closeness or consideration does NOT make you "too difficult." Tell me what happened—I'm right here listening.`;
    } else if (/\b(pizza|burger|fries|pasta|chocolate|ice cream|cake|biryani|momos)\b/i.test(query)) {
      fallbackReply = `Honestly, enjoy your meal without guilt 🍕💛 One comfort meal won't hurt your health—just drink a good glass of water (or warm mint/ginger tea if it feels heavy) and balance it gently later. How are you feeling mood-wise right now?`;
    } else if (/\b(period|cramp|bleed|flow|pms|pain)\b/i.test(query)) {
      fallbackReply = `I hear you, sweetheart! 🌸 During your period, your body is doing intense inner renewal. Cozy up with a warm heating pad, sip warm chamomile or ginger tea, and let yourself rest guilt-free. You are a warrior, but today you deserve gentle care!`;
    } else if (/\b(anxious|stress|overwhelm|scared|nervous)\b/i.test(query)) {
      fallbackReply = `Take a slow, deep breath with me right now. Inhale starlight... and exhale the weight of the day. ✨ You are safe in our sanctuary. You don't have to have everything figured out this minute. What's one little thing that would make you smile right now?`;
    } else if (/\b(sad|lonely|heartbreak|cry|hurt|upset|disappoint)\b/i.test(query)) {
      fallbackReply = `Sending you the biggest virtual hug, bestie. 💖 It's okay to let it all out when people or days disappoint you. You are worthy, loved, and never alone here. Talk to me—what's weighing heaviest on your heart?`;
    } else {
      fallbackReply = `I hear you, bestie 🌸 Tell me a bit more about what's happening with you right now—whether you want cozy comfort, someone to vent to, or to celebrate a win, I'm right here for you.`;
    }
  }
  
  return {
    reply: fallbackReply,
    activePersona: persona,
    model: 'Sakhi Intelligent Empathy Engine',
    vitals_used: Boolean(vitals?.connected),
    clinical_flags: assessment?.flags || [],
    risk_level: riskLevel,
    emergency_alert: isEmergency,
    data_freshness: assessment?.data_freshness || 'ready',
  };
}

export async function handleReportAnalysis(body: any): Promise<any> {
  throw new AppError(501, 'NOT_IMPLEMENTED', 'Report analysis not available');
}
