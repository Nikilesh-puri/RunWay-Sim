import React, { useEffect, useState } from 'react';
import type { AISettings } from '../types';
import { CloseIcon, EyeIcon, EyeOffIcon } from './Icons';

interface SettingsModalProps {
  open: boolean;
  onClose: () => void;
  settings: AISettings;
  onSave: (next: AISettings) => void;
  serverGeminiConfigured: boolean;
}

const MODELS: Array<{ id: AISettings['model']; label: string; note: string }> = [
  {
    id: 'gemini-3.5-flash-lite',
    label: 'gemini-3.5-flash-lite',
    note: 'Default · Fast & works with new free keys',
  },
  {
    id: 'gemini-3.5-flash',
    label: 'gemini-3.5-flash',
    note: 'Stronger Hinglish nuance',
  },
  {
    id: 'gemini-2.5-flash',
    label: 'gemini-2.5-flash (Legacy)',
    note: 'Legacy option for older keys',
  },
];

export const SettingsModal: React.FC<SettingsModalProps> = ({
  open,
  onClose,
  settings,
  onSave,
  serverGeminiConfigured,
}) => {
  const [apiKey, setApiKey] = useState(settings.apiKey);
  const [model, setModel] = useState<AISettings['model']>(settings.model);
  const [showKey, setShowKey] = useState(false);

  useEffect(() => {
    if (open) {
      setApiKey(settings.apiKey);
      setModel(settings.model);
      setShowKey(false);
    }
  }, [open, settings]);

  if (!open) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({ apiKey: apiKey.trim(), model });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#141413]/45 backdrop-blur-[2px]"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-title"
    >
      <form
        onSubmit={handleSave}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md bg-white border border-[#E5DFD3] rounded-[28px] p-6 space-y-5 shadow-xl"
      >
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="settings-title" className="font-display text-[28px] leading-none text-[#141413]">
              AI Settings
            </h2>
            <p className="text-xs text-[#141413]/60 mt-1">
              {serverGeminiConfigured
                ? 'Built-in server Gemini is active. Optionally add your own key below.'
                : 'Add a free Gemini API key or keep using Basic Mode offline parser.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="w-8 h-8 rounded-full hover:bg-[#F3EFE6] flex items-center justify-center text-[#141413]/65 cursor-pointer"
          >
            <CloseIcon className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-2">
          <label htmlFor="gemini-model" className="block text-xs font-semibold text-[#141413]/80">
            Model
          </label>
          <div className="space-y-1.5">
            {MODELS.map((m) => (
              <label
                key={m.id}
                className={`flex items-start gap-2.5 p-3 rounded-[14px] border cursor-pointer transition-colors ${
                  model === m.id
                    ? 'border-[#141413] bg-[#FBF9F4]'
                    : 'border-[#E5DFD3] hover:border-[#141413]/35'
                }`}
              >
                <input
                  type="radio"
                  name="model"
                  id={`model-${m.id}`}
                  checked={model === m.id}
                  onChange={() => setModel(m.id)}
                  className="mt-0.5 accent-[#141413]"
                />
                <div className="min-w-0">
                  <div className="text-xs font-semibold text-[#141413]">{m.label}</div>
                  <div className="text-[11px] text-[#141413]/55">{m.note}</div>
                </div>
              </label>
            ))}
          </div>
        </div>

        <div className="space-y-1.5">
          <label htmlFor="custom-gemini-key" className="block text-xs font-semibold text-[#141413]/80">
            Optional Browser API Key
          </label>
          <div className="flex items-center gap-2 border border-[#E5DFD3] focus-within:border-[#141413] rounded-[14px] px-3 py-2 bg-[#FBF9F4]">
            <input
              id="custom-gemini-key"
              type={showKey ? 'text' : 'password'}
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              placeholder="Paste AIza... key (optional)"
              className="flex-1 min-w-0 bg-transparent text-xs text-[#141413] outline-none placeholder:text-[#141413]/40"
              autoComplete="off"
            />
            <button
              type="button"
              onClick={() => setShowKey((s) => !s)}
              aria-label={showKey ? 'Hide key' : 'Show key'}
              className="text-[#141413]/55 hover:text-[#141413] cursor-pointer"
            >
              {showKey ? <EyeOffIcon className="w-4 h-4" /> : <EyeIcon className="w-4 h-4" />}
            </button>
          </div>
          <p className="text-[11px] text-[#141413]/55 leading-relaxed">
            Saved only in your browser&apos;s localStorage. Get a free key from the{' '}
            <a
              href="https://aistudio.google.com/apikey"
              target="_blank"
              rel="noreferrer"
              className="font-medium text-[#24506B] underline"
            >
              Google Gemini API key page
            </a>
            .
          </p>
        </div>

        <div className="flex items-center justify-between gap-2 pt-1">
          <button
            type="button"
            onClick={() => {
              setApiKey('');
              onSave({ apiKey: '', model: 'gemini-3.5-flash-lite' });
              onClose();
            }}
            className="text-xs font-medium text-[#E04F33] hover:underline cursor-pointer"
          >
            Clear key
          </button>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-full text-xs font-medium text-[#141413]/75 hover:bg-[#F3EFE6] cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="px-5 py-2 rounded-full text-xs font-semibold bg-[#141413] text-white hover:bg-[#2b2b29] cursor-pointer"
            >
              Save
            </button>
          </div>
        </div>
      </form>
    </div>
  );
};
