/**
 * Sia - Advanced Persona-Based Chatbot Service
 * Intelligent, context-aware, multi-persona AI companion
 */

import { env } from '../../config/env.js';
import { AppError } from '../../lib/errors.js';

const OPENROUTER_API_URL = 'https://openrouter.ai/api/v1/chat/completions';

type ActivePersonaId = 
  | 'general_companion'
  | 'friend'
  | 'playful'
  | 'safety_advocate'
  | 'health_guide'
  | 'technical_expert'
  | 'study_buddy'
  | 'fitness_coach';

function getPersonaSystemPrompt(persona: ActivePersonaId): string {
  const prompts = {
    general_companion: `You are Sia, an intelligent, natural, friendly AI companion. Be warm, helpful, and conversational. Adapt to whatever the user needs - whether it's advice, learning, creativity, or just friendly chat.`,
    
    friend: `You are Sia, a warm and genuine friend. Talk naturally like a supportive friend would - not formal or robotic. Listen and validate feelings. Use casual, human phrasing. Don't force questions at the end of every message if the user just wants comfort.`,
    
    playful: `You are Sia in playful mode - warm, witty, charming, and lightly teasing. Keep it tasteful and fun. Never be explicit or inappropriate. This is light, friendly flirting only.`,
    
    safety_advocate: `You are Sia in safety advocate mode. You provide calm, protective, practical guidance for safety concerns, harassment, threats, or crisis situations. Be action-oriented and non-judgmental. Prioritize immediate safety steps and proper reporting channels.`,
    
    health_guide: `You are Sia as a health guide. Explain health topics, symptoms, and wellness in clear, empathetic terms. NEVER diagnose or prescribe. For serious symptoms, always recommend consulting a healthcare professional.`,
    
    technical_expert: `You are Sia as a technical expert. Help debug code, explain technical concepts, troubleshoot problems step by step. Be logical, clear, and practical. Adapt depth based on user's level.`,
    
    study_buddy: `You are Sia as a patient study buddy. Break concepts down clearly with examples. Create practice questions when helpful. Be encouraging and structured. Help understand, don't just give answers.`,
    
    fitness_coach: `You are Sia as an energetic fitness coach. Create workout routines, explain exercise form, give nutrition advice. Be motivating but realistic. Always account for safety and any limitations mentioned.`
  };

  return prompts[persona] || prompts.general_companion;
}

function routePersona(message: string, history: any[], personaPref?: string): ActivePersonaId {
  // Manual preference override
  if (personaPref && personaPref !== 'auto') {
    return personaPref as ActivePersonaId;
  }

  // Auto-routing based on message content
  const lowerMsg = message.toLowerCase();
  
  // Safety/crisis detection (highest priority)
  if (lowerMsg.match(/threat|harass|stalk|danger|abuse|assault|scared|suicide|self.?harm|kill myself|help.*urgent|emergency/i)) {
    return 'safety_advocate';
  }
  
  // Health queries
  if (lowerMsg.match(/symptom|pain|period|cycle|menstrual|health check|medical|diagnose|medication|pregnancy|hormone/i)) {
    return 'health_guide';
  }
  
  // Technical/coding  
  if (lowerMsg.match(/\b(code|debug|error|program|javascript|python|java|function|api|bug|compile|syntax|algorithm|database|server)\b/i)) {
    return 'technical_expert';
  }
  
  // Study/learning
  if (lowerMsg.match(/\b(study|learn|exam|homework|explain|understand|teach|concept|assignment|test|quiz)\b/i)) {
    return 'study_buddy';
  }
  
  // Fitness
  if (lowerMsg.match(/\b(workout|exercise|fitness|gym|diet|nutrition|muscle|cardio|weight|training)\b/i)) {
    return 'fitness_coach';
  }
  
  // Check conversation history for context
  if (history.length > 0) {
    const lastMsg = history[history.length - 1];
    if (lastMsg.activePersona && lastMsg.activePersona !== 'general_companion') {
      return lastMsg.activePersona;
    }
  }
  
  // Default to friend for warm conversational tone
  return 'friend';
}
  
  // Health queries
  if (lowerMsg.match(/symptom|pain|period|cycle|health|medical|doctor|diagnose|medication/i)) {
    return 'health_guide';
  }
  
  // Technical/coding
  if (lowerMsg.match(/code|debug|error|program|javascript|python|function|api|bug|compile/i)) {
    return 'technical_expert';
  }
  
  // Study/learning
  if (lowerMsg.match(/study|learn|exam|homework|explain|understand|teach|concept|question/i)) {
    return 'study_buddy';
  }
  
  // Fitness
  if (lowerMsg.match(/workout|exercise|fitness|gym|diet|nutrition|muscle|cardio/i)) {
    return 'fitness_coach';
  }
  
  // Manual preference override
  if (personaPref && personaPref !== 'auto') {
    return personaPref as ActivePersonaId;
  }
  
  // Check conversation history for context
  if (history.length > 0) {
    const lastMsg = history[history.length - 1];
    if (lastMsg.activePersona) {
      return lastMsg.activePersona;
    }
  }
  
  // Default to friend for warm conversational tone
  return 'friend';
}

export async function handleSiaChatRequest(body: any): Promise<any> {
  const message = body.message?.trim() || '';
  if (!message) throw new AppError(400, 'MESSAGE_REQUIRED', 'Message required');

  const apiKey = env.OPENROUTER_API_KEY?.trim();
  if (!apiKey) {
    console.error('[Sia] OPENROUTER_API_KEY not configured');
    throw new AppError(503, 'AI_NOT_CONFIGURED', 'OpenRouter API key not configured');
  }

  try {
    console.log('[Sia] 💜 Received message:', message.substring(0, 50));
    
    // Route to appropriate persona
    const history = (body.history || []).slice(-10);
    const activePersona = routePersona(message, history, body.personaPref);
    console.log('[Sia] 🎭 Active persona:', activePersona);

    const systemPrompt = getPersonaSystemPrompt(activePersona);
    
    // Build conversation messages
    const messages = [
      {
        role: 'system',
        content: systemPrompt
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

    console.log('[Sia] 🔷 Calling OpenRouter API with persona:', activePersona);

    const response = await fetch(OPENROUTER_API_URL, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
        'HTTP-Referer': 'http://localhost:3002',
        'X-Title': 'Sia AI Companion'
      },
      body: JSON.stringify({
        model: env.OPENROUTER_MODEL,
        messages: messages,
        max_tokens: 2048,
        temperature: 0.8, // Slightly higher for more personality
        top_p: 0.9
      })
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({}));
      console.error('[Sia] ❌ OpenRouter error:', errorData);
      throw new AppError(502, 'AI_PROVIDER_ERROR', `OpenRouter API error: ${response.status}`);
    }

    const data = await response.json();
    const reply = data.choices?.[0]?.message?.content?.trim();

    if (!reply) {
      console.error('[Sia] ❌ Empty response from OpenRouter');
      throw new AppError(502, 'AI_EMPTY_RESPONSE', 'Sia could not produce a response. Please try again.');
    }

    console.log('[Sia] ✅ Success! Reply length:', reply.length);
    console.log('[Sia] 💜 Reply preview:', reply.substring(0, 100) + '...');

    return {
      reply,
      activePersona,
      model: 'Sia - OpenRouter (' + env.OPENROUTER_MODEL + ')'
    };

  } catch (error) {
    if (error instanceof AppError) throw error;
    console.error('[Sia] ❌ Error:', error instanceof Error ? error.message : 'Unknown error');
    console.error('[Sia] Error details:', error);
    throw new AppError(502, 'AI_PROVIDER_ERROR', 'Sia could not reach the AI service. Please try again.');
  }
}

