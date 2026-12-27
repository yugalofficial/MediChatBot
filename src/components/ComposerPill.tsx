import React, { useEffect, useRef } from 'react';
import { Mic } from 'lucide-react';

interface ComposerPillProps {
  value: string;
  onChange: (value: string) => void;
  onSend: () => void;
  onStop: () => void;
  onOpenVoice?: () => void;
  isBusy: boolean;
  disabled?: boolean;
  placeholder?: string;
}

export function ComposerPill({
  value,
  onChange,
  onSend,
  onStop,
  onOpenVoice,
  isBusy,
  disabled = false,
  placeholder = 'Ask anything about your medical documents…',
}: ComposerPillProps) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${Math.min(el.scrollHeight, 160)}px`;
  }, [value]);

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.nativeEvent.isComposing || e.keyCode === 229) return;
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      if (isBusy || disabled) return;
      if (value.trim()) {
        onSend();
      }
    }
  }

  function handleButtonClick() {
    if (isBusy) {
      onStop();
      return;
    }
    if (value.trim() && !disabled) {
      onSend();
    }
  }

  const canSend = !disabled && Boolean(value.trim());

  return (
    <div className="composer-vt w-full">
      <div className="composer-pill flex items-end gap-2 px-4 py-2.5 pl-5">
        <label htmlFor="medichat-composer-input" className="sr-only-field">
          Ask MediChat a question about your medical documents
        </label>
        <textarea
          id="medichat-composer-input"
          ref={textareaRef}
          rows={1}
          value={value}
          onChange={(e) => onChange(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={disabled}
          placeholder={placeholder}
          className="quiet-scroll max-h-[160px] min-h-[44px] flex-1 resize-none bg-transparent py-2.5 text-[16px] leading-snug text-[#F2F2F5] placeholder:text-[rgba(242,242,245,0.46)] focus:outline-none disabled:opacity-50"
        />
        {onOpenVoice && !isBusy && (
          <button
            type="button"
            onClick={onOpenVoice}
            disabled={disabled}
            aria-label="Open voice assistant"
            title="Ask with voice"
            className="flex h-[46px] w-[46px] shrink-0 items-center justify-center rounded-full border border-[rgba(242,242,245,0.14)] bg-[rgba(242,242,245,0.06)] text-[rgba(242,242,245,0.82)] transition-colors hover:border-[rgba(201,184,255,0.42)] hover:bg-[rgba(201,184,255,0.14)] hover:text-[#F2F2F5] disabled:cursor-not-allowed disabled:opacity-35"
          >
            <Mic className="h-[18px] w-[18px]" />
          </button>
        )}
        <button
          type="button"
          onClick={handleButtonClick}
          disabled={!isBusy && !canSend}
          aria-label={isBusy ? 'Stop' : 'Send'}
          className={`send-morph-btn flex shrink-0 items-center justify-center${isBusy ? ' is-stop' : ''}`}
        >
          <span className="send-morph-glyph" aria-hidden="true" />
        </button>
      </div>
    </div>
  );
}
