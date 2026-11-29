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

  const apiKey = env.OPENROUTER_API_KEY?.trim();
  if (!apiKey) {
    console.error('[Chatbot] OPENROUTER_API_KEY not configured');
    throw new AppError(503, 'AI_NOT_CONFIGURED', 'OpenRouter API key not configured');
  }

  try {
    console.log('[Chatbot] ðŸ”µ Received message:', message.substring(0, 50));

    // ============================================================================
    // STEP 1: FETCH REAL-TIME WEARABLE VITALS (if user_id available)
    // ============================================================================
    let vitalsContext = '';
    let clinicalAssessment = null;
    let vitalSnapshot = null;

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
        console.log('[Chatbot] ðŸš€ Routing to Groq for Dr. Maya...');
        
        try {
          reply = await groqService.chatCompletion(messages, {
            temperature: 0.7, // Natural, conversational responses with variation
            maxTokens: 2048,
            topP: 0.9,
          });
          
          modelUsed = 'Groq - ' + env.GROQ_MODEL;
          console.log('[Chatbot] âœ… Groq response received | Length:', reply.length);
          
        } catch (groqError) {
          console.error('[Chatbot] âš ï¸ Groq failed, falling back to OpenRouter:', groqError instanceof Error ? groqError.message : 'Unknown error');
          
          // Fallback to OpenRouter for Maya if Groq fails
          const openRouterReply = await callOpenRouter(messages, apiKey);
          reply = openRouterReply.reply;
          modelUsed = openRouterReply.model;
        }
        
      } else {
        // Sia persona or Groq not configured â†’ use OpenRouter
        console.log('[Chatbot] ðŸ”· Routing to OpenRouter for', selectedPersona, '...');
        
        const openRouterReply = await callOpenRouter(messages, apiKey);
        reply = openRouterReply.reply;
        modelUsed = openRouterReply.model;
      }

      // ============================================================================
      // STEP 5: RETURN RESPONSE WITH METADATA
      // ============================================================================
      return {
        reply,
        activePersona: selectedPersona,
        model: modelUsed,
        
        // Optional metadata (backward compatible - frontend can ignore)
        vitals_used: Boolean(vitalSnapshot?.connected),
        clinical_flags: clinicalAssessment?.flags || [],
        risk_level: clinicalAssessment?.risk_level || 'normal',
        emergency_alert: clinicalAssessment?.emergency_alert || false,
        data_freshness: clinicalAssessment?.data_freshness || 'unavailable',
      };
      
    } catch (llmError) {
      // Both Groq and OpenRouter failed â†’ return graceful fallback
      console.error('[Chatbot] âŒ All LLM providers failed:', llmError instanceof Error ? llmError.message : 'Unknown error');
      return getFallbackResponse(selectedPersona, clinicalAssessment, vitalSnapshot);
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
  vitals: any
): any {
  const isEmergency = assessment?.emergency_alert || false;
  const riskLevel = assessment?.risk_level || 'normal';
  
  let fallbackReply = '';
  
  if (isEmergency) {
    fallbackReply = `ðŸš¨ **MEDICAL EMERGENCY DETECTED**

Based on your symptoms, this may require immediate medical attention.

**Please take action NOW:**
1ï¸âƒ£ Call emergency services (911/112/108) or go to the nearest emergency room
2ï¸âƒ£ Do NOT drive yourself - get help from someone nearby
3ï¸âƒ£ Use the SAKHI SOS button to alert your emergency contacts

I apologize that I'm temporarily unable to provide detailed guidance due to a technical issue, but your safety is the priority. Please seek immediate medical care.`;
  } else if (persona === 'maya') {
    fallbackReply = `I apologize, but I'm experiencing a temporary technical issue connecting to my AI processing service. 

However, I can share what I observed from your wearable data:
${assessment?.vitals_summary || 'No vitals available at the moment'}

${assessment?.flags?.length > 0 ? '\n**Clinical observations:**\n' + assessment.flags.map((f: string) => `â€¢ ${f}`).join('\n') : ''}

**What you should do:**
â€¢ If this is a medical concern that needs immediate attention, please consult a healthcare provider
â€¢ For non-urgent matters, you can try asking me again in a moment
â€¢ You can also check your SAKHI Healthcare dashboard for your latest vitals

I'll be back online shortly to provide full assistance.`;
  } else {
    fallbackReply = `I apologize, but I'm experiencing a temporary technical issue right now. 

Your message has been received, but I'm unable to process it fully at the moment. Please try again in a few moments.

If this is an urgent health concern, please:
â€¢ Consult a healthcare provider immediately
â€¢ Use the SAKHI SOS feature if needed
â€¢ Check your vitals in the Healthcare dashboard

Thank you for your patience! ðŸ™`;
  }
  
  return {
    reply: fallbackReply,
    activePersona: persona,
    model: 'Fallback - LLM temporarily unavailable',
    vitals_used: Boolean(vitals?.connected),
    clinical_flags: assessment?.flags || [],
    risk_level: riskLevel,
    emergency_alert: isEmergency,
    data_freshness: assessment?.data_freshness || 'unavailable',
  };
}

export async function handleReportAnalysis(body: any): Promise<any> {
  throw new AppError(501, 'NOT_IMPLEMENTED', 'Report analysis not available');
}
