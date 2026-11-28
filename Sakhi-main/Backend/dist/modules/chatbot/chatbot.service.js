/**
 * OpenRouter Chatbot Service - Using OpenRouter API
 * OpenRouter provides access to multiple AI models with a unified API
 */
import { env } from '../../config/env.js';
import { AppError } from '../../lib/errors.js';
const OPENROUTER_API_URL = 'https://openrouter.ai/api/v1/chat/completions';
export async function handleChatRequest(body) {
    const message = body.message?.trim() || '';
    if (!message)
        throw new AppError(400, 'MESSAGE_REQUIRED', 'Message required');
    const apiKey = env.OPENROUTER_API_KEY?.trim();
    if (!apiKey) {
        console.error('[Chatbot] OPENROUTER_API_KEY not configured');
        throw new AppError(503, 'AI_NOT_CONFIGURED', 'OpenRouter API key not configured');
    }
    try {
        console.log('[Chatbot] 🔵 Received message:', message.substring(0, 50));
        console.log('[Chatbot] 🔷 Using OpenRouter API');
        console.log('[Chatbot] 🔷 API key prefix:', apiKey.substring(0, 15) + '...');
        // Build conversation history
        const history = (body.history || []).slice(-10).filter((h) => h?.text || h?.content);
        const messages = [
            {
                role: 'system',
                content: 'You are Sia, a caring and knowledgeable AI health companion for women. Provide supportive, accurate, and empathetic responses about health, wellness, and wellbeing topics. Keep responses concise, warm, and actionable.'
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
        console.log('[Chatbot] 🔷 Calling OpenRouter API...');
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
            })
        });
        if (!response.ok) {
            const errorData = await response.json().catch(() => ({}));
            console.error('[Chatbot] ❌ OpenRouter error:', errorData);
            throw new AppError(502, 'AI_PROVIDER_ERROR', `OpenRouter API error: ${response.status}`);
        }
        const data = await response.json();
        const reply = data.choices?.[0]?.message?.content?.trim();
        if (!reply) {
            console.error('[Chatbot] ❌ Empty response from OpenRouter');
            throw new AppError(502, 'AI_EMPTY_RESPONSE', 'Sia could not produce a response. Please try again.');
        }
        console.log('[Chatbot] ✅ Success! Reply length:', reply.length);
        console.log('[Chatbot] 🔷 Reply preview:', reply.substring(0, 100) + '...');
        return {
            reply,
            activePersona: 'general_companion',
            model: 'OpenRouter - ' + env.OPENROUTER_MODEL
        };
    }
    catch (error) {
        if (error instanceof AppError)
            throw error;
        console.error('[Chatbot] ❌ OpenRouter error:', error instanceof Error ? error.message : 'Unknown error');
        console.error('[Chatbot] Error details:', error);
        throw new AppError(502, 'AI_PROVIDER_ERROR', 'Sia could not reach the AI service. Please try again.');
    }
}
export async function handleReportAnalysis(body) {
    throw new AppError(501, 'NOT_IMPLEMENTED', 'Report analysis not available');
}
//# sourceMappingURL=chatbot.service.js.map