import React, { useState } from 'react';
import { ArrowRight, ExternalLink, Eye, EyeOff, KeyRound, Loader2 } from 'lucide-react';
import { validateGeminiKey } from '../lib/gemini';

interface GeminiKeySetupProps {
  userEmail: string;
  onSaveKey: (key: string) => void;
  onSignOut: () => void;
}

export const GeminiKeySetup: React.FC<GeminiKeySetupProps> = ({
  userEmail,
  onSaveKey,
  onSignOut,
}) => {
  const [apiKey, setApiKey] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState('');

  const handleContinue = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setChecking(true);
    const res = await validateGeminiKey(apiKey);
    setChecking(false);
    if (!res.ok) {
      setError(res.error || 'Could not validate this Gemini API key.');
      return;
    }
    onSaveKey(apiKey.trim());
  };

  return (
    <div className="h-[100dvh] w-full bhagwa-chat-canvas flex flex-col items-center justify-center px-5 safe-top safe-bottom">
      <div className="w-full max-w-sm rounded-3xl bg-[#16100b]/92 border border-orange-500/20 backdrop-blur-xl p-6 shadow-2xl space-y-5">
        <div className="flex flex-col items-center text-center">
          <div className="w-12 h-12 rounded-2xl bg-orange-500/15 border border-orange-400/30 flex items-center justify-center mb-3">
            <KeyRound className="w-6 h-6 text-orange-400" />
          </div>
          <h2 className="text-lg font-semibold text-white">Connect Google Gemini</h2>
          <p className="text-xs text-stone-400 mt-1">
            Just <strong className="text-orange-300">one</strong> Gemini API key powers chat, vision, voice, and image generation on your phone.
          </p>
        </div>

        <form onSubmit={handleContinue} className="space-y-3.5">
          <div>
            <label className="block text-[11px] font-medium text-stone-400 mb-1.5">
              Gemini API Key
            </label>
            <div className="relative">
              <input
                type={showKey ? 'text' : 'password'}
                required
                placeholder="AIzaSy..."
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                className="w-full rounded-xl bg-black/40 border border-white/10 focus:border-orange-500/60 focus:outline-none pl-3.5 pr-10 py-3 text-sm font-mono text-white placeholder:text-stone-600"
              />
              <button
                type="button"
                onClick={() => setShowKey((s) => !s)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-white cursor-pointer"
                aria-label="Toggle key visibility"
              >
                {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
              </button>
            </div>
          </div>

          <a
            href="https://aistudio.google.com/app/apikey"
            target="_blank"
            rel="noreferrer"
            className="flex items-center justify-center gap-1.5 text-xs text-orange-300 hover:text-orange-200 py-1.5"
          >
            Get a free Gemini key at Google AI Studio <ExternalLink className="w-3 h-3" />
          </a>

          {error && (
            <div className="rounded-xl bg-red-500/10 border border-red-500/30 px-3 py-2 text-xs text-red-300 break-words">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={checking || !apiKey.trim()}
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-orange-600 to-amber-500 hover:brightness-110 text-[#1a0d04] font-semibold py-3 text-sm transition disabled:opacity-50 cursor-pointer"
          >
            {checking ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" /> Checking key…
              </>
            ) : (
              <>
                Save &amp; Start <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        <div className="pt-3 border-t border-white/8 flex items-center justify-between text-[11px] text-stone-500">
          <span className="truncate max-w-[200px]">{userEmail}</span>
          <button onClick={onSignOut} className="text-stone-400 hover:text-red-300 cursor-pointer">
            Sign out
          </button>
        </div>
      </div>
    </div>
  );
};
