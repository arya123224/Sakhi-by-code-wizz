/**
 * Groq LLM Service
 * OpenAI-compatible API client for Groq's high-speed inference
 */

import { env } from '../../config/env.js';
import { AppError } from '../../lib/errors.js';

const GROQ_API_URL = 'https://api.groq.com/openai/v1/chat/completions';

export interface GroqMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface GroqChatRequest {
  model: string;
  messages: GroqMessage[];
  temperature?: number;
  max_tokens?: number;
  top_p?: number;
  stream?: boolean;
}

export interface GroqChatResponse {
  id: string;
  object: string;
  created: number;
  model: string;
  choices: Array<{
    index: number;
    message: {
      role: string;
      content: string;
    };
    finish_reason: string;
  }>;
  usage: {
    prompt_tokens: number;
    completion_tokens: number;
    total_tokens: number;
  };
}

export class GroqService {
  private apiKey: string;
  private primaryModel: string;
  private fallbackModel: string;

  constructor() {
    this.apiKey = env.GROQ_API_KEY || '';
    this.primaryModel = env.GROQ_MODEL || 'llama-3.3-70b-versatile';
    this.fallbackModel = 'llama-3.1-8b-instant'; // Fast fallback for real-time responses
  }

  /**
   * Check if Groq API is configured
   */
  isConfigured(): boolean {
    return Boolean(this.apiKey && this.apiKey.trim().length > 0 && !this.apiKey.includes('your_groq_api_key'));
  }

  /**
   * Call Groq Chat Completions API with automatic fallback
   */
  async chatCompletion(
    messages: GroqMessage[],
    options: {
      temperature?: number;
      maxTokens?: number;
      topP?: number;
    } = {}
  ): Promise<string> {
    if (!this.isConfigured()) {
      throw new AppError(503, 'GROQ_NOT_CONFIGURED', 'Groq API key not configured. Please set GROQ_API_KEY in .env file.');
    }

    const requestBody: GroqChatRequest = {
      model: this.primaryModel,
      messages,
      temperature: options.temperature ?? 0.4, // Balanced clinical precision + empathy
      max_tokens: options.maxTokens ?? 2048,
      top_p: options.topP ?? 0.9,
      stream: false,
    };

    console.log('[Groq] 🚀 Calling Groq API with model:', this.primaryModel);

    // Try primary model
    try {
      const response = await this.makeRequest(requestBody);
      return response;
    } catch (error) {
      // If primary model fails, try fallback
      if (this.primaryModel !== this.fallbackModel) {
        console.warn('[Groq] ⚠️ Primary model failed, trying fallback:', this.fallbackModel);
        requestBody.model = this.fallbackModel;
        
        try {
          const response = await this.makeRequest(requestBody);
          return response;
        } catch (fallbackError) {
          console.error('[Groq] ❌ Both primary and fallback models failed');
          throw fallbackError;
        }
      } else {
        throw error;
      }
    }
  }

  /**
   * Make HTTP request to Groq API
   */
  private async makeRequest(requestBody: GroqChatRequest): Promise<string> {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 30000); // 30s timeout

    try {
      const response = await fetch(GROQ_API_URL, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${this.apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(requestBody),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        console.error('[Groq] ❌ API error:', errorData);
        
        // Handle specific error cases
        if (response.status === 429) {
          throw new AppError(429, 'GROQ_RATE_LIMIT', 'Groq API rate limit exceeded. Please try again shortly.');
        } else if (response.status === 401) {
          throw new AppError(401, 'GROQ_AUTH_FAILED', 'Invalid Groq API key. Please check your GROQ_API_KEY in .env file.');
        } else if (response.status === 400) {
          const errorMsg = errorData.error?.message || 'Invalid request';
          throw new AppError(400, 'GROQ_BAD_REQUEST', `Groq API error: ${errorMsg}`);
        } else {
          throw new AppError(502, 'GROQ_API_ERROR', `Groq API returned status ${response.status}`);
        }
      }

      const data: GroqChatResponse = await response.json();
      
      const reply = data.choices?.[0]?.message?.content?.trim();
      
      if (!reply) {
        throw new AppError(502, 'GROQ_EMPTY_RESPONSE', 'Groq API returned empty response');
      }

      console.log('[Groq] ✅ Success! Tokens:', data.usage.total_tokens, '| Reply length:', reply.length);
      
      return reply;

    } catch (error) {
      clearTimeout(timeoutId);
      
      if (error instanceof AppError) {
        throw error;
      }
      
      if (error instanceof Error && error.name === 'AbortError') {
        throw new AppError(504, 'GROQ_TIMEOUT', 'Groq API request timeout after 30 seconds');
      }
      
      throw new AppError(502, 'GROQ_REQUEST_FAILED', `Groq API request failed: ${error instanceof Error ? error.message : 'Unknown error'}`);
    }
  }
}

export const groqService = new GroqService();
