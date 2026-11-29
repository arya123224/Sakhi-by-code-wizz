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

const SIA_WELLNESS_PROMPT = 'You are Sia, a caring and knowledgeable AI health companion for women. Provide supportive, accurate, and empathetic responses about health, wellness, and wellbeing topics. Keep responses concise, warm, and actionable.';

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
    // STEP 2: PERSONA ROUTING (Sia vs Maya)
    // ============================================================================
    const personaSelection = personaRouterService.selectPersona(
      body.personaPref,
      message,
      Boolean(vitalSnapshot?.connected)
    );

    const selectedPersona = personaSelection.persona;
    const systemPrompt = selectedPersona === 'maya' 
      ? MAYA_DOCTOR_SYSTEM_PROMPT 
      : SIA_WELLNESS_PROMPT;

    console.log('[Chatbot] ðŸŽ­ Persona:', selectedPersona, '|', personaSelection.reason);

    // ============================================================================
    // STEP 3: BUILD CONVERSATION CONTEXT
    // ============================================================================
    const history = (body.history || []).slice(-10).filter((h: any) => h?.text || h?.content);
    
    const messages = [
      {
        role: 'system',
        content: systemPrompt + (vitalsContext ? `\n\n${vitalsContext}` : ''),
      },
      ...history.map((h: any) => ({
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
        const openRouterReply = await callOpenRouter(messages, apiKey);
        reply = openRouterReply.reply;
        modelUsed = openRouterReply.model;
      } else {
        return getFallbackResponse(selectedPersona, clinicalAssessment, vitalSnapshot, message);
      }

      return {
        reply,
        activePersona: selectedPersona,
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
    if (/\b(anxi|panic|stress|overwhelm|scared|nervous|racing heart)\b/i.test(query)) {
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
      fallbackReply = `Hello, I'm Dr. Maya, your clinical AI wellness companion. I'm here to support your mental, hormonal, and physical wellbeing with evidence-based guidance and deep empathy.

I've noted: "${userMessage}".

To help me give you the most accurate and thoughtful support, could you tell me a little more about how long you've been experiencing this, and any related physical or emotional symptoms you're noticing?`;
    }
  } else {
    if (/\b(period|cramp|bleed|flow|pms|pain)\b/i.test(query)) {
      fallbackReply = `I hear you, sweetheart! 🌸 During your period, your body is doing intense inner renewal. Cozy up with a warm heating pad, sip warm chamomile or ginger tea, and let yourself rest guilt-free. You are a warrior, but today you deserve gentle care!`;
    } else if (/\b(anxious|stress|overwhelm|scared|nervous)\b/i.test(query)) {
      fallbackReply = `Take a slow, deep breath with me right now. Inhale starlight... and exhale the weight of the day. ✨ You are safe in our sanctuary. You don't have to have everything figured out this minute. What's one little thing that would make you smile right now?`;
    } else if (/\b(sad|lonely|heartbreak|cry)\b/i.test(query)) {
      fallbackReply = `Sending you the biggest virtual hug, bestie. 💖 It's so okay to cry and let it all out. You are worthy, loved, and never alone in this sisterhood. Put on your comfiest clothes and take all the time you need.`;
    } else {
      fallbackReply = `Hi bestie! 🌸 I'm Sia, your personal health and sisterhood companion. I'm here to listen, hype you up, and help you navigate cycle health, self-care, and daily joy. What's on your mind today?`;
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
