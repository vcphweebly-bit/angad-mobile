import React, { useState } from 'react';
import { CheckCircle2, Eye, EyeOff, KeyRound, Loader2, LogOut, Trash2 } from 'lucide-react';
import { validateGeminiKey } from '../lib/gemini';
import type { UserProfile } from '../types';

interface MobileSettingsProps {
  apiKey: string;
  model: string;
  user: UserProfile;
  onUpdateKey: (key: string) => void;
  onUpdateModel: (model: string) => void;
  onClearChats: () => void;
  onSignOut: () => void;
}

const MODELS = [
  { id: 'gemini-2.5-flash', label: 'Gemini 2.5 Flash (Fastest)' },
  { id: 'gemini-2.5-pro', label: 'Gemini 2.5 Pro (Best quality)' },
  { id: 'gemini-2.0-flash', label: 'Gemini 2.0 Flash' },
];

export const MobileSettings: React.FC<MobileSettingsProps> = ({
  apiKey,
  model,
  user,
  onUpdateKey,
  onUpdateModel,
  onClearChats,
  onSignOut,
}) => {
  const [draft, setDraft] = useState(apiKey);
  const [showKey, setShowKey] = useState(false);
  const [saving, setSaving] = useState(false);
  const [status, setStatus] = useState<{ ok: boolean; text: string } | null>(null);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatus(null);
    setSaving(true);
    const res = await validateGeminiKey(draft);
    setSaving(false);
    if (!res.ok) {
      setStatus({ ok: false, text: res.error || 'Invalid key.' });
      return;
    }
    onUpdateKey(draft.trim());
    setStatus({ ok: true, text: 'Gemini key verified and saved.' });
  };

  return (
    <div className="flex-1 overflow-y-auto px-4 py-5 space-y-4 safe-bottom">
      <div className="rounded-2xl bg-black/35 border border-white/10 p-4 space-y-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-white">
          <KeyRound className="w-4 h-4 text-orange-400" />
          Google Gemini API Key
        </div>
        <form onSubmit={handleSave} className="space-y-3">
          <div className="relative">
            <input
              type={showKey ? 'text' : 'password'}
              value={draft}
              onChange={(e) => setDraft(e.target.value)}
              placeholder="AIzaSy..."
              className="w-full rounded-xl bg-black/40 border border-white/10 focus:border-orange-500/60 focus:outline-none pl-3.5 pr-10 py-2.5 text-sm font-mono text-white"
            />
            <button
              type="button"
              onClick={() => setShowKey((s) => !s)}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-stone-400 hover:text-white cursor-pointer"
            >
              {showKey ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
            </button>
          </div>
          {status && (
            <div
              className={`flex items-center gap-1.5 text-xs ${
                status.ok ? 'text-emerald-300' : 'text-red-300'
              }`}
            >
              {status.ok && <CheckCircle2 className="w-3.5 h-3.5" />}
              <span>{status.text}</span>
            </div>
          )}
          <button
            type="submit"
            disabled={saving || !draft.trim()}
            className="w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-orange-600 to-amber-500 text-[#1a0d04] font-semibold py-2.5 text-xs cursor-pointer disabled:opacity-50"
          >
            {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : 'Verify & Save Key'}
          </button>
        </form>
      </div>

      <div className="rounded-2xl bg-black/35 border border-white/10 p-4 space-y-2.5">
        <div className="text-sm font-semibold text-white">Default Model</div>
        <div className="space-y-2">
          {MODELS.map((m) => (
            <button
              key={m.id}
              onClick={() => onUpdateModel(m.id)}
              className={`w-full text-left px-3.5 py-2.5 rounded-xl text-xs border transition cursor-pointer ${
                model === m.id
                  ? 'bg-orange-500/20 border-orange-400/50 text-orange-100 font-medium'
                  : 'bg-white/[0.03] border-white/8 text-stone-300'
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>
      </div>

      <div className="rounded-2xl bg-black/35 border border-white/10 p-4 space-y-3">
        <div>
          <div className="text-sm font-semibold text-white">{user.name}</div>
          <div className="text-xs text-stone-400">{user.email}</div>
        </div>
        <div className="flex gap-2">
          <button
            onClick={onClearChats}
            className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 text-stone-200 py-2.5 text-xs cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" /> Clear Chats
          </button>
          <button
            onClick={onSignOut}
            className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-xl bg-red-500/15 hover:bg-red-500/25 border border-red-500/30 text-red-200 py-2.5 text-xs cursor-pointer"
          >
            <LogOut className="w-3.5 h-3.5" /> Sign Out
          </button>
        </div>
      </div>
    </div>
  );
};
