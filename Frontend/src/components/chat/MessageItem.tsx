import { useState } from 'react';
import { Check, Copy, RotateCcw } from 'lucide-react';
import type { ChatMessage } from '../../types/chat';

interface MessageItemProps {
  message: ChatMessage;
  isFairyTarget: boolean;
  registerBubbleRef: (id: string, node: HTMLDivElement | null) => void;
  onFocusMessage: (message: ChatMessage) => void;
  onRetry?: (message: ChatMessage) => void;
}

export function MessageItem({
  message,
  isFairyTarget,
  registerBubbleRef,
  onFocusMessage,
  onRetry,
}: MessageItemProps) {
  const [copied, setCopied] = useState(false);
  const isUser = message.role === 'user';
  const isError = message.status === 'error';
  const isStreaming = message.status === 'streaming';

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(message.content);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Clipboard may be unavailable in restricted contexts
    }
  };

  return (
    <article
      data-testid={`message-${message.role}`}
      data-message-id={message.id}
      className={`group flex w-full flex-col ${isUser ? 'items-end' : 'items-start'}`}
    >
      <div
        ref={(node) => registerBubbleRef(message.id, node)}
        onClick={() => onFocusMessage(message)}
        className={`relative max-w-[78%] sm:max-w-[74%] rounded-2xl px-4 py-3.5 text-[15px] leading-[1.62] tracking-[0.01em] transition-colors duration-200 ${
          isUser
            ? isFairyTarget
              ? 'bg-[#FFF5F8]/86 text-[#2A1F2D] border border-[#C97B2E]/42 shadow-[0_8px_28px_-14px_rgba(201,123,46,0.34)] dark:bg-[#1D223A]/88 dark:text-[#F7F8FC] dark:border-[#F7D96B]/32 dark:shadow-[0_0_28px_-12px_rgba(247,217,107,0.34)]'
              : 'bg-[#FFF6F8]/78 text-[#2A1F2D] border border-[#2A1F2D]/[0.09] hover:border-[#2A1F2D]/[0.16] dark:bg-[#191D33]/80 dark:text-[#EEF0F7] dark:border-white/[0.08] dark:hover:border-white/[0.14]'
            : isError
              ? 'bg-[#FFF1F3]/90 text-[#9F1239] border border-[#E11D48]/30 dark:bg-[#2A1520]/82 dark:text-[#FECDD3] dark:border-[#F43F5E]/35'
              : isFairyTarget
                ? 'bg-white/84 text-[#271D2B] border border-[#C97B2E]/38 shadow-[0_10px_30px_-14px_rgba(201,123,46,0.28)] dark:bg-[#131729]/82 dark:text-[#F5F6FB] dark:border-[#F7D96B]/28 dark:shadow-[0_0_32px_-12px_rgba(247,217,107,0.28)]'
                : 'bg-white/76 text-[#2C2130] border border-[#2A1F2D]/[0.08] hover:border-[#2A1F2D]/[0.14] dark:bg-[#111424]/74 dark:text-[#E6E8F2] dark:border-white/[0.07] dark:hover:border-white/[0.13]'
        } backdrop-blur-md`}
      >
        <div className="whitespace-pre-wrap break-words">
          {message.content || (isStreaming ? (
            <span className="inline-flex items-center gap-1.5 text-[#9B5E22] dark:text-[#D8C98F] typing-shimmer">
              Thinking beside your note…
            </span>
          ) : null)}
          {isStreaming && message.content ? (
            <span
              aria-hidden="true"
              className="ml-1 inline-block h-3.5 w-[2px] align-middle bg-[#C47A2A] dark:bg-[#F7D96B]/85 typing-shimmer"
            />
          ) : null}
        </div>
      </div>

      {/* Quiet unboxed metadata row — zero pills */}
      <div
        className={`mt-1.5 flex items-center gap-2.5 px-1 text-[12px] text-[#5F4E63] dark:text-[#989FBC] ${
          isUser ? 'justify-end' : 'justify-start'
        }`}
      >
        <span>
          {isUser
            ? 'You'
            : message.persona === 'maya'
              ? '🩺 Dr. Maya'
              : '🌸 Sia'}
        </span>
        <span aria-hidden="true">·</span>
        <time className="font-mono text-[11px] tabular-nums text-[#66546B] dark:text-[#949BB8]">
          {message.timestamp}
        </time>

        {!isUser && message.content && !isStreaming ? (
          <>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={handleCopy}
              aria-label={`Copy reply from ${message.timestamp}`}
              className="inline-flex items-center gap-1 text-[#5F4E63] dark:text-[#8E95B2] transition-colors hover:text-[#A9601A] dark:hover:text-[#F7D96B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C97B2E]/60 dark:focus-visible:ring-[#F7D96B]/60 rounded px-1 py-0.5 whitespace-nowrap shrink-0"
            >
              {copied ? (
                <>
                  <Check className="h-3 w-3 text-[#A9601A] dark:text-[#F7D96B]" />
                  <span className="text-[#A9601A] dark:text-[#F7D96B]">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3 w-3" />
                  <span>Copy</span>
                </>
              )}
            </button>
          </>
        ) : null}

        {isError && onRetry ? (
          <>
            <span aria-hidden="true">·</span>
            <button
              type="button"
              onClick={() => onRetry(message)}
              aria-label="Retry failed reply"
              className="inline-flex items-center gap-1 text-[#BE123C] dark:text-[#FDA4AF] transition-colors hover:text-[#881337] dark:hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C97B2E]/60 dark:focus-visible:ring-[#F7D96B]/60 rounded px-1 py-0.5 whitespace-nowrap shrink-0"
            >
              <RotateCcw className="h-3 w-3" />
              <span>Retry</span>
            </button>
          </>
        ) : null}

        {!isFairyTarget ? (
          <button
            type="button"
            onClick={() => onFocusMessage(message)}
            aria-label={`Hover fairy beside ${isUser ? 'your' : 'Luma'} message from ${message.timestamp}`}
            className="opacity-0 transition-opacity duration-150 group-hover:opacity-100 focus-visible:opacity-100 text-[#66546B] dark:text-[#9CA3C4] hover:text-[#A9601A] dark:hover:text-[#F7D96B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C97B2E]/60 dark:focus-visible:ring-[#F7D96B]/60 rounded px-1 py-0.5 whitespace-nowrap shrink-0"
          >
            Focus
          </button>
        ) : null}
      </div>
    </article>
  );
}
