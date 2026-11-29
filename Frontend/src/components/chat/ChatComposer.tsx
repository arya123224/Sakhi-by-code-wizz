import { useEffect, useRef } from 'react';
import type { FormEvent, KeyboardEvent, RefObject } from 'react';
import { ArrowUp, Square } from 'lucide-react';
import type { SkyTheme } from '../../types/chat';

interface ChatComposerProps {
  value: string;
  onChange: (next: string) => void;
  onSubmit: () => void;
  onStop?: () => void;
  onFocusChange: (focused: boolean) => void;
  isBusy: boolean;
  theme: SkyTheme;
  composerRef: RefObject<HTMLFormElement | null>;
}

export function ChatComposer({
  value,
  onChange,
  onSubmit,
  onStop,
  onFocusChange,
  isBusy,
  theme,
  composerRef,
}: ChatComposerProps) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = '0px';
    const nextHeight = Math.min(el.scrollHeight, 152);
    el.style.height = `${Math.max(44, nextHeight)}px`;
  }, [value]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!value.trim() || isBusy) return;
    onSubmit();
  };

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (value.trim() && !isBusy) {
        onSubmit();
      }
    }
  };

  const canSend = value.trim().length > 0 && !isBusy;

  return (
    <form
      ref={composerRef}
      onSubmit={handleSubmit}
      className="relative mx-auto w-full max-w-2xl"
    >
      <label htmlFor="chat-message-input" className="sr-only">
        Write a message
      </label>

      <div className="flex items-end gap-2 rounded-2xl border border-[#2A1F2D]/[0.11] bg-white/82 px-4 py-2.5 shadow-[0_12px_36px_-18px_rgba(74,46,66,0.22)] backdrop-blur-xl transition-colors duration-200 focus-within:border-[#C97B2E]/55 dark:border-white/[0.11] dark:bg-[#101323]/84 dark:shadow-[0_12px_40px_-18px_rgba(0,0,0,0.85)] dark:focus-within:border-[#F7D96B]/45">
        <textarea
          ref={textareaRef}
          id="chat-message-input"
          rows={1}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          onFocus={() => onFocusChange(true)}
          onBlur={() => onFocusChange(false)}
          placeholder={
            theme === 'day'
              ? 'Write a message into the pink evening sky...'
              : 'Write a message into the night sky...'
          }
          className="min-h-[44px] max-h-[152px] flex-1 resize-none bg-transparent py-2.5 text-[15px] leading-[1.45] text-[#2A1F2D] placeholder:text-[#75627A] focus:outline-none dark:text-[#F5F6FB] dark:placeholder:text-[#7E85A3]"
        />

        {isBusy && onStop ? (
          <button
            type="button"
            onClick={onStop}
            aria-label="Stop generating reply"
            className="mb-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-[#2A1F2D]/15 bg-[#2A1F2D]/10 text-[#2A1F2D] transition-colors duration-150 hover:bg-[#2A1F2D]/18 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C97B2E] dark:border-white/15 dark:bg-white/10 dark:text-[#F5F6FB] dark:hover:bg-white/18 dark:focus-visible:ring-[#F7D96B]"
          >
            <Square className="h-3.5 w-3.5 fill-current" />
          </button>
        ) : (
          <button
            type="submit"
            disabled={!canSend}
            aria-label="Send message"
            className={`mb-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C97B2E] dark:focus-visible:ring-[#F7D96B] ${
              canSend
                ? 'bg-[#2E2033] text-[#FFF9F2] hover:bg-[#412E47] active:scale-95 dark:bg-[#F5D66B] dark:text-[#111320] dark:hover:bg-[#FBE28A]'
                : 'cursor-not-allowed bg-[#2A1F2D]/[0.07] text-[#8E7A93] dark:bg-white/[0.06] dark:text-[#6E7593]'
            }`}
          >
            <ArrowUp className="h-4.5 w-4.5 stroke-[2.2]" />
          </button>
        )}
      </div>

      <p className="mt-2 text-center text-[12px] text-[#635168] dark:text-[#9299B6]">
        Enter to send · Shift + Enter for a new line
      </p>
    </form>
  );
}
