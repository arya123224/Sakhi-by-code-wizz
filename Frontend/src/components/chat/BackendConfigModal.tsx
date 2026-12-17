import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { X } from 'lucide-react';
import type {
  AppearanceConfig,
  BackendConfig,
  FairyScalePreset,
  StardustPreset,
} from '../../types/chat';
import { getStoredDirectLlmKey, saveStoredDirectLlmKey, validateBackendConfig } from '../../utils/chatAdapter';

interface BackendConfigModalProps {
  isOpen: boolean;
  onClose: () => void;
  backendConfig: BackendConfig;
  appearance: AppearanceConfig;
  onSaveBackend: (next: BackendConfig) => void;
  onUpdateAppearance: (next: AppearanceConfig) => void;
}

export function BackendConfigModal({
  isOpen,
  onClose,
  backendConfig,
  appearance,
  onSaveBackend,
  onUpdateAppearance,
}: BackendConfigModalProps) {
  const [draft, setDraft] = useState<BackendConfig>(backendConfig);
  const [directKey, setDirectKey] = useState<string>(() => getStoredDirectLlmKey());
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setDraft(backendConfig);
      setDirectKey(getStoredDirectLlmKey());
      setError(null);
    }
  }, [isOpen, backendConfig]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const validation = validateBackendConfig(draft);
    if (!validation.valid) {
      setError(validation.error || 'Please check your endpoint configuration.');
      return;
    }
    setError(null);
    saveStoredDirectLlmKey(directKey);
    onSaveBackend({
      ...draft,
      endpointUrl: draft.endpointUrl.trim(),
      authToken: draft.authToken.trim(),
      requestMessageField: draft.requestMessageField.trim() || 'message',
      responseReplyPath: draft.responseReplyPath.trim() || 'reply',
    });
    onClose();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="backend-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#2A1F2D]/32 dark:bg-[#04050B]/72 p-4 backdrop-blur-sm"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-[#2A1F2D]/[0.11] bg-[#FFF9FB]/96 p-6 text-[#2A1F2D] shadow-2xl dark:border-white/[0.11] dark:bg-[#101324] dark:text-[#F3F4F8]">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2
              id="backend-modal-title"
              className="font-display text-xl font-medium tracking-tight text-[#251A28] dark:text-[#FAFBFD]"
            >
              Connect Backend & Ambience
            </h2>
            <p className="mt-1 text-sm text-[#66546B] dark:text-[#959CB8]">
              Point this frontend directly to your existing chatbot API or preview in Demo mode.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-[#66546B] transition-colors hover:bg-[#2A1F2D]/[0.07] hover:text-[#251A28] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C97B2E] dark:text-[#959CB8] dark:hover:bg-white/[0.06] dark:hover:text-white dark:focus-visible:ring-[#F7D96B]"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-6">
          {/* Mode Segmented Control */}
          <div>
            <span className="block text-xs font-medium text-[#5F4E63] dark:text-[#A4ABC6]">
              Response source
            </span>
            <div className="mt-2 grid grid-cols-2 gap-1.5 rounded-xl bg-[#F5E6EC] p-1 border border-[#2A1F2D]/[0.07] dark:bg-[#0A0C18] dark:border-white/[0.06]">
              <button
                type="button"
                onClick={() => {
                  setDraft((prev) => ({ ...prev, mode: 'demo' }));
                  setError(null);
                }}
                className={`rounded-lg px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                  draft.mode === 'demo'
                    ? 'bg-white text-[#251A28] shadow-xs dark:bg-[#1D223B] dark:text-[#FAFBFD] dark:shadow-none'
                    : 'text-[#68556D] hover:text-[#251A28] dark:text-[#8C93B0] dark:hover:text-[#D9DEF0]'
                }`}
              >
                Demo Preview
              </button>
              <button
                type="button"
                onClick={() => {
                  setDraft((prev) => ({ ...prev, mode: 'custom' }));
                  setError(null);
                }}
                className={`rounded-lg px-3 py-2 text-sm font-medium transition-colors whitespace-nowrap ${
                  draft.mode === 'custom'
                    ? 'bg-white text-[#251A28] shadow-xs dark:bg-[#1D223B] dark:text-[#FAFBFD] dark:shadow-none'
                    : 'text-[#68556D] hover:text-[#251A28] dark:text-[#8C93B0] dark:hover:text-[#D9DEF0]'
                }`}
              >
                Custom Endpoint
              </button>
            </div>
          </div>

          {draft.mode === 'custom' ? (
            <div className="space-y-4">
              <div>
                <label
                  htmlFor="backend-endpoint-url"
                  className="block text-xs font-medium text-[#5F4E63] dark:text-[#A4ABC6]"
                >
                  POST Endpoint URL
                </label>
                <input
                  id="backend-endpoint-url"
                  type="url"
                  value={draft.endpointUrl}
                  onChange={(e) => setDraft((prev) => ({ ...prev, endpointUrl: e.target.value }))}
                  placeholder="https://api.yourapp.com/v1/chat"
                  className="mt-1.5 w-full rounded-xl border border-[#2A1F2D]/[0.12] bg-white px-3.5 py-2.5 font-mono text-sm text-[#251A28] placeholder:text-[#97859C] focus:border-[#C97B2E] focus:outline-none dark:border-white/[0.1] dark:bg-[#0A0C18] dark:text-[#F3F4F8] dark:placeholder:text-[#5F6684] dark:focus:border-[#F7D96B]/55"
                />
              </div>

              <div>
                <label
                  htmlFor="backend-auth-token"
                  className="block text-xs font-medium text-[#5F4E63] dark:text-[#A4ABC6]"
                >
                  Authorization Bearer Token (optional)
                </label>
                <input
                  id="backend-auth-token"
                  type="password"
                  value={draft.authToken}
                  onChange={(e) => setDraft((prev) => ({ ...prev, authToken: e.target.value }))}
                  placeholder="Optional token header"
                  className="mt-1.5 w-full rounded-xl border border-[#2A1F2D]/[0.12] bg-white px-3.5 py-2.5 font-mono text-sm text-[#251A28] placeholder:text-[#97859C] focus:border-[#C97B2E] focus:outline-none dark:border-white/[0.1] dark:bg-[#0A0C18] dark:text-[#F3F4F8] dark:placeholder:text-[#5F6684] dark:focus:border-[#F7D96B]/55"
                />
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="backend-request-field"
                    className="block text-xs font-medium text-[#5F4E63] dark:text-[#A4ABC6]"
                  >
                    Request JSON field
                  </label>
                  <input
                    id="backend-request-field"
                    type="text"
                    value={draft.requestMessageField}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, requestMessageField: e.target.value }))
                    }
                    placeholder="message"
                    className="mt-1.5 w-full rounded-xl border border-[#2A1F2D]/[0.12] bg-white px-3.5 py-2 font-mono text-sm text-[#251A28] placeholder:text-[#97859C] focus:border-[#C97B2E] focus:outline-none dark:border-white/[0.1] dark:bg-[#0A0C18] dark:text-[#F3F4F8] dark:placeholder:text-[#5F6684] dark:focus:border-[#F7D96B]/55"
                  />
                </div>
                <div>
                  <label
                    htmlFor="backend-reply-path"
                    className="block text-xs font-medium text-[#5F4E63] dark:text-[#A4ABC6]"
                  >
                    Response JSON path
                  </label>
                  <input
                    id="backend-reply-path"
                    type="text"
                    value={draft.responseReplyPath}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, responseReplyPath: e.target.value }))
                    }
                    placeholder="reply"
                    className="mt-1.5 w-full rounded-xl border border-[#2A1F2D]/[0.12] bg-white px-3.5 py-2 font-mono text-sm text-[#251A28] placeholder:text-[#97859C] focus:border-[#C97B2E] focus:outline-none dark:border-white/[0.1] dark:bg-[#0A0C18] dark:text-[#F3F4F8] dark:placeholder:text-[#5F6684] dark:focus:border-[#F7D96B]/55"
                  />
                </div>
              </div>
            </div>
          ) : (
            <p className="rounded-xl border border-[#2A1F2D]/[0.08] bg-[#FAF0F4] px-4 py-3 text-sm leading-relaxed text-[#57455C] dark:border-white/[0.07] dark:bg-[#0B0D19] dark:text-[#A0A7C2]">
              Demo Preview simulates your backend’s streaming replies locally so you can test the
              hovering fairy choreography immediately. Switch to Custom Endpoint whenever you are
              ready to connect your live API.
            </p>
          )}

          <div>
            <label
              htmlFor="direct-llm-api-key"
              className="block text-xs font-medium text-[#5F4E63] dark:text-[#A4ABC6]"
            >
              Direct AI API Key — Groq / Gemini / OpenRouter (optional)
            </label>
            <input
              id="direct-llm-api-key"
              type="password"
              value={directKey}
              onChange={(e) => setDirectKey(e.target.value)}
              placeholder="Paste gsk_..., AIza..., or sk-or-v1-... to call live AI directly"
              className="mt-1.5 w-full rounded-xl border border-[#2A1F2D]/[0.12] bg-white px-3.5 py-2.5 font-mono text-sm text-[#251A28] placeholder:text-[#97859C] focus:border-[#C97B2E] focus:outline-none dark:border-white/[0.1] dark:bg-[#0A0C18] dark:text-[#F3F4F8] dark:placeholder:text-[#5F6684] dark:focus:border-[#F7D96B]/55"
            />
            <p className="mt-1 text-[11px] text-[#7A6880] dark:text-[#848BA8]">
              Stored only in your browser for live mood-aware answers when the backend server is offline.
            </p>
          </div>

          {error ? (
            <p
              role="alert"
              className="rounded-xl border border-[#E11D48]/30 bg-[#FFF1F3] px-3.5 py-2.5 text-sm text-[#9F1239] dark:border-[#F43F5E]/35 dark:bg-[#2A1520]/80 dark:text-[#FECDD3]"
            >
              {error}
            </p>
          ) : null}

          {/* Subtle Fairy & Sky Visual Controls */}
          <div className="border-t border-[#2A1F2D]/[0.08] pt-5 space-y-4 dark:border-white/[0.08]">
            <h3 className="text-sm font-medium text-[#2A1F2D] dark:text-[#E6E9F5]">
              Companion Appearance
            </h3>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <span className="text-xs text-[#645269] dark:text-[#9BA2BE]">Fairy scale</span>
              <div className="inline-flex rounded-lg bg-[#F5E6EC] p-1 border border-[#2A1F2D]/[0.07] dark:bg-[#0A0C18] dark:border-white/[0.06]">
                {(['tiny', 'minimal', 'expressive'] as FairyScalePreset[]).map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => onUpdateAppearance({ ...appearance, fairyScale: preset })}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium capitalize transition-colors whitespace-nowrap ${
                      appearance.fairyScale === preset
                        ? 'bg-white text-[#A9601A] shadow-xs dark:bg-[#1D223B] dark:text-[#F7D96B] dark:shadow-none'
                        : 'text-[#68556D] hover:text-[#251A28] dark:text-[#8C93B0] dark:hover:text-white'
                    }`}
                  >
                    {preset}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <span className="text-xs text-[#645269] dark:text-[#9BA2BE]">Pixie stardust</span>
              <div className="inline-flex rounded-lg bg-[#F5E6EC] p-1 border border-[#2A1F2D]/[0.07] dark:bg-[#0A0C18] dark:border-white/[0.06]">
                {(['subtle', 'balanced'] as StardustPreset[]).map((level) => (
                  <button
                    key={level}
                    type="button"
                    onClick={() => onUpdateAppearance({ ...appearance, stardust: level })}
                    className={`rounded-md px-3 py-1.5 text-xs font-medium capitalize transition-colors whitespace-nowrap ${
                      appearance.stardust === level
                        ? 'bg-white text-[#A9601A] shadow-xs dark:bg-[#1D223B] dark:text-[#F7D96B] dark:shadow-none'
                        : 'text-[#68556D] hover:text-[#251A28] dark:text-[#8C93B0] dark:hover:text-white'
                    }`}
                  >
                    {level}
                  </button>
                ))}
              </div>
            </div>

            <div className="flex items-center justify-between">
              <label
                htmlFor="toggle-clouds"
                className="text-xs text-[#645269] dark:text-[#9BA2BE]"
              >
                Drifting sky clouds
              </label>
              <button
                id="toggle-clouds"
                type="button"
                role="switch"
                aria-checked={appearance.showClouds}
                onClick={() =>
                  onUpdateAppearance({ ...appearance, showClouds: !appearance.showClouds })
                }
                className={`relative inline-flex h-6 w-11 items-center rounded-full transition-colors ${
                  appearance.showClouds
                    ? 'bg-[#C97B2E] dark:bg-[#F5D66B]'
                    : 'bg-[#2A1F2D]/20 dark:bg-white/15'
                }`}
              >
                <span
                  className={`inline-block h-4 w-4 transform rounded-full bg-white dark:bg-[#0C0E1B] transition-transform ${
                    appearance.showClouds ? 'translate-x-6' : 'translate-x-1'
                  }`}
                />
              </button>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-[#2A1F2D]/[0.08] pt-5 dark:border-white/[0.08]">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl px-4 py-2 text-sm font-medium text-[#66546B] transition-colors hover:text-[#251A28] dark:text-[#A4ABC6] dark:hover:text-white whitespace-nowrap"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-xl bg-[#2E2033] px-5 py-2 text-sm font-semibold text-[#FFF9F2] transition-colors hover:bg-[#412E47] dark:bg-[#F5D66B] dark:text-[#10121E] dark:hover:bg-[#FBE28A] whitespace-nowrap"
            >
              Save settings
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
