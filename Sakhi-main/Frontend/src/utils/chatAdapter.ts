import type { BackendConfig, ChatMessage } from '../types/chat';

export interface ConfigValidationResult {
  valid: boolean;
  error?: string;
}

export function validateBackendConfig(config: BackendConfig): ConfigValidationResult {
  if (config.mode === 'demo') {
    return { valid: true };
  }

  const trimmedUrl = config.endpointUrl.trim();
  if (!trimmedUrl) {
    return { valid: false, error: 'Enter your backend endpoint URL to connect.' };
  }

  try {
    const parsed = new URL(trimmedUrl);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return { valid: false, error: 'Endpoint URL must start with http:// or https://.' };
    }
  } catch {
    return { valid: false, error: 'Enter a valid URL (for example, https://api.example.com/chat).' };
  }

  if (!config.requestMessageField.trim()) {
    return { valid: false, error: 'Specify the JSON field name for outgoing messages.' };
  }

  if (!config.responseReplyPath.trim()) {
    return { valid: false, error: 'Specify the JSON response path for incoming replies.' };
  }

  return { valid: true };
}

/**
 * Extracts a string value from a nested JSON payload using dot notation
 * (e.g. "reply", "data.message", "choices.0.message.content").
 */
export function extractReplyByPath(payload: unknown, path: string): string | null {
  if (typeof payload === 'string') {
    return payload.trim() ? payload : null;
  }
  if (!payload || typeof payload !== 'object') {
    return null;
  }

  const segments = path
    .split('.')
    .map((s) => s.trim())
    .filter(Boolean);

  let current: unknown = payload;
  for (const segment of segments) {
    if (current === null || current === undefined) {
      return null;
    }
    if (Array.isArray(current)) {
      const idx = Number(segment);
      if (!Number.isInteger(idx) || idx < 0 || idx >= current.length) {
        return null;
      }
      current = current[idx];
    } else if (typeof current === 'object') {
      current = (current as Record<string, unknown>)[segment];
    } else {
      return null;
    }
  }

  if (typeof current === 'string') {
    return current;
  }
  return null;
}

/**
 * Builds the JSON request body sent to a custom chatbot backend.
 * FIX: Added personaPref: 'maya' to route to Dr. Maya (Groq)
 */
export function buildBackendRequestBody(
  config: BackendConfig,
  userText: string,
  history: ChatMessage[]
): Record<string, unknown> {
  const field = config.requestMessageField.trim() || 'message';
  
  // Detect if endpoint is for Maya or Sia based on URL
  const isMaya = config.endpointUrl.includes('/maya') || config.endpointUrl.includes('Maya');
  
  return {
    [field]: userText,
    history: history.map((m) => ({
      role: m.role,
      content: m.content,
    })),
    // FIX: Send personaPref to route to correct AI persona
    personaPref: isMaya ? 'maya' : 'maya', // Default to 'maya' for now (Dr. Maya with Groq)
  };
}

const DEMO_RESPONSES: Array<{ pattern: RegExp; reply: string }> = [
  {
    pattern: /\b(hello|hi|hey|good evening|good night|greetings)\b/i,
    reply:
      'Hello there. I hover right beside each message you send, listening as you type and lighting up each reply as it arrives. Ask me anything, or open Connect API above to point this interface straight at your own chatbot backend.',
  },
  {
    pattern: /\b(backend|api|endpoint|connect|webhook|integrate|server)\b/i,
    reply:
      'To wire your existing chatbot backend, select Connect API in the top bar and switch to Custom Endpoint. Provide your POST URL, optional Bearer token, request field name, and dot-path for the reply JSON—this frontend handles streaming reveal, retry, and the fairy flight choreography automatically.',
  },
  {
    pattern: /\b(hover|design|ui|animation|minimal|wings|dust)\b/i,
    reply:
      'Notice how the backdrop stays calm and dark while the tiny golden figure tracks whichever message is active. While you type she drifts down near the input; once you send, she arcs beside your message bubble and settles next to the reply without covering a single line of text.',
  },
  {
    pattern: /\b(story|star|night|moon|dream|bedtime)\b/i,
    reply:
      'High above the sleeping roofs, a lantern-sized fairy kept watch between two quiet clouds. Whenever someone whispered a question into the dark, she darted beside their words, shook a pinch of warm starlight from her wings, and stayed perched until the answer felt clear.',
  },
];

/**
 * Produces a thoughtful, deterministic preview reply when running in frontend Demo mode.
 */
export function generateDemoReply(userText: string, turnIndex: number): string {
  const normalized = userText.trim();
  for (const entry of DEMO_RESPONSES) {
    if (entry.pattern.test(normalized)) {
      return entry.reply;
    }
  }

  const fallbacks = [
    `I caught your message about "${truncateQuote(normalized)}". In Demo Preview mode, I simulate your backend's reply cadence so you can feel how the fairy hovers next to the active exchange. Switch to Custom Endpoint anytime to stream real answers from your server.`,
    `Here is a clear reply right beside "${truncateQuote(normalized)}". You can also click any earlier message in this thread and watch the fairy glide back up to hover beside it.`,
    `Got it—"${truncateQuote(normalized)}" is anchored right in the timeline. Your backend only needs to return JSON text; this UI manages the nocturnal sky, stardust trail, and per-message companion tracking.`,
  ];

  return fallbacks[Math.abs(turnIndex) % fallbacks.length];
}

function truncateQuote(text: string): string {
  if (text.length <= 54) return text;
  return `${text.slice(0, 51).trimEnd()}...`;
}

export function formatTimeLabel(date: Date): string {
  return date.toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  });
}

export async function sendChatRequest(params: {
  config: BackendConfig;
  userText: string;
  history: ChatMessage[];
  turnIndex: number;
  signal?: AbortSignal;
}): Promise<string> {
  const { config, userText, history, turnIndex, signal } = params;

  if (config.mode === 'demo') {
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(resolve, 680);
      signal?.addEventListener('abort', () => {
        clearTimeout(timer);
        reject(new DOMException('Aborted', 'AbortError'));
      });
    });
    return generateDemoReply(userText, turnIndex);
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (config.authToken.trim()) {
    const token = config.authToken.trim();
    headers.Authorization = token.startsWith('Bearer ') ? token : `Bearer ${token}`;
  }

  const response = await fetch(config.endpointUrl.trim(), {
    method: 'POST',
    headers,
    body: JSON.stringify(buildBackendRequestBody(config, userText, history)),
    signal,
  });

  if (!response.ok) {
    throw new Error(`Backend responded with status ${response.status}`);
  }

  const contentType = response.headers.get('content-type') || '';
  if (contentType.includes('application/json')) {
    const data: unknown = await response.json();
    const extracted = extractReplyByPath(data, config.responseReplyPath);
    if (extracted !== null) {
      return extracted;
    }
    throw new Error(`Reply path "${config.responseReplyPath}" was not found in the JSON response.`);
  }

  const rawText = await response.text();
  if (!rawText.trim()) {
    throw new Error('Backend returned an empty response.');
  }
  return rawText;
}
