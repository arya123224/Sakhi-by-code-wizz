/**
 * Google Gemini Chatbot Service - Simple and Reliable
 * Using Google Gemini AI - Free tier, generous limits, no AWS complexity
 */

import { GoogleGenAI } from '@google/genai';
import { env } from '../../config/env.js';
import { AppError } from '../../lib/errors.js';

const MODEL_NAME = 'gemini-1.5-flash';

export async function handleChatRequest(body: any): Promise<any> {
  const message = body.message?.trim() || '';
  if (!message) throw new AppError(400, 'MESSAGE_REQUIRED', 'Message required');

  const apiKey = env.GEMINI_API_KEY?.trim();
  if (!apiKey) {
    console.error('[Chatbot] GEMINI_API_KEY not configured');
    throw new AppError(503, 'AI_NOT_CONFIGURED', 'Gemini API key not configured');
  }

  try {
    console.log('[Chatbot] ? Received message:', message.substring(0, 50));
    console.log('[Chatbot] ?? Using Google Gemini Flash');
    console.log('[Chatbot] ?? API key prefix:', apiKey.substring(0, 15) + '...');

    const ai = new GoogleGenAI({ apiKey });

    // Build conversation history
    const history = (body.history || []).slice(-10).filter((h: any) => h?.text || h?.content);
    
    const contents = history.map((h: any) => ({
      role: h.role === 'user' ? 'user' : 'model',
      parts: [{ text: h.text || h.content }]
    }));
    
    contents.push({ 
      role: 'user', 
      parts: [{ text: message }] 
    });

    const systemInstruction = 'You are Sia, a caring and knowledgeable AI health companion for women. Provide supportive, accurate, and empathetic responses about health, wellness, and wellbeing topics. Keep responses concise, warm, and actionable.';

    console.log('[Chatbot] ?? Calling Google Gemini API...');

    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents,
      config: { 
        systemInstruction,
        maxOutputTokens: 2048,
        temperature: 0.7,
        topP: 0.9
      }
    });

    const reply = response.text?.trim();

    if (!reply) {
      console.error('[Chatbot] ? Empty response from Gemini');
      throw new AppError(502, 'AI_EMPTY_RESPONSE', 'Sia could not produce a response. Please try again.');
    }

    console.log('[Chatbot] ? Success! Reply length:', reply.length);
    console.log('[Chatbot] ?? Reply preview:', reply.substring(0, 100) + '...');

    return {
      reply,
      activePersona: 'general_companion',
      model: 'Google Gemini Flash'
    };

  } catch (error) {
    if (error instanceof AppError) throw error;
    console.error('[Chatbot] ? Gemini error:', error instanceof Error ? error.message : 'Unknown error');
    console.error('[Chatbot] Error details:', error);
    throw new AppError(502, 'AI_PROVIDER_ERROR', 'Sia could not reach the AI service. Please try again.');
  }
}

export async function handleReportAnalysis(body: any): Promise<any> {
  throw new AppError(501, 'NOT_IMPLEMENTED', 'Report analysis not available');
}
