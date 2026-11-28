/**
 * Working Chatbot Service - Clean implementation
 */
import { GoogleGenAI } from '@google/genai';
import { env } from '../../config/env.js';
import { AppError } from '../../lib/errors.js';
const MODEL_NAME = env.GEMINI_MODEL || 'gemini-1.5-flash';
function getAiClient() {
    const apiKey = env.GEMINI_API_KEY?.trim();
    if (!apiKey)
        return null;
    return new GoogleGenAI({ apiKey });
}
export async function handleChatRequest(body) {
    const message = body.message?.trim() || '';
    if (!message)
        throw new AppError(400, 'MESSAGE_REQUIRED', 'Message required');
    const ai = getAiClient();
    if (!ai)
        throw new AppError(503, 'AI_NOT_CONFIGURED', 'API key not configured');
    const history = (body.history || []).slice(-10).filter((h) => h?.text);
    const contents = history.map((h) => ({
        role: h.role === 'user' ? 'user' : 'model',
        parts: [{ text: h.text }]
    }));
    contents.push({ role: 'user', parts: [{ text: message }] });
    const response = await ai.models.generateContent({
        model: MODEL_NAME,
        contents,
        config: { systemInstruction: 'You are Sia, a caring AI health companion for women.' }
    });
    return { reply: response.text || 'No response', activePersona: 'general_companion' };
}
export async function handleReportAnalysis(body) {
    throw new AppError(501, 'NOT_IMPLEMENTED', 'Not available');
}
//# sourceMappingURL=chatbot.service.js.map