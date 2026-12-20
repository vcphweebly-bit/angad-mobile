import React from 'react';
import { LogOut, MessageSquarePlus, Settings, Sparkles, Trash2, X } from 'lucide-react';
import type { ChatSession, MobileTab, UserProfile } from '../types';

interface MobileDrawerProps {
  open: boolean;
  onClose: () => void;
  tab: MobileTab;
  onSelectTab: (tab: MobileTab) => void;
  sessions: ChatSession[];
  activeSessionId: string;
  onNewChat: () => void;
  onSelectSession: (id: string) => void;
  onDeleteSession: (id: string) => void;
  user: UserProfile;
  onSignOut: () => void;
}

export const MobileDrawer: React.FC<MobileDrawerProps> = ({
  open,
  onClose,
  tab,
  onSelectTab,
  sessions,
  activeSessionId,
  onNewChat,
  onSelectSession,
  onDeleteSession,
  user,
  onSignOut,
}) => {
  if (!open) return null;

  return (
    <div className="fixed inset-0 z-40 flex">
      {/* Backdrop */}
      <div onClick={onClose} className="fixed inset-0 bg-black/65 backdrop-blur-xs" />

      {/* Drawer */}
      <aside className="relative z-10 w-[80%] max-w-[300px] h-full bg-[#120b07] border-r border-orange-500/15 flex flex-col overflow-hidden safe-top safe-bottom">
        {/* Subtle faded saffron Hanuman ji sidebar art */}
        <img
          src="/sidebar-hanuman.png"
          alt=""
          aria-hidden="true"
          className="pointer-events-none select-none absolute bottom-10 -left-4 w-56 opacity-[0.11] object-contain"
        />

        {/* Header */}
        <div className="relative px-4 pt-4 pb-3 flex items-center justify-between border-b border-white/6">
          <div className="flex items-center gap-2.5">
            <img
              src="/tilak-logo.svg"
              alt="अंगद AI"
              className="w-8 h-8 rounded-lg object-cover border border-orange-400/30"
            />
            <div className="flex flex-col leading-tight">
              <span className="text-lg font-semibold text-white">
                <span className="font-devanagari text-orange-400">अंगद</span> AI
              </span>
              <span className="text-[9.5px] tracking-wide text-stone-400/55">
                by The CodeWright
              </span>
            </div>
          </div>
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg flex items-center justify-center text-stone-400 hover:text-white cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation */}
        <div className="relative px-3 pt-3 space-y-1">
          <button
            onClick={() => {
              onNewChat();
              onClose();
            }}
            className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-orange-500/15 hover:bg-orange-500/25 border border-orange-500/25 text-sm font-medium text-orange-100 cursor-pointer"
          >
            <MessageSquarePlus className="w-4 h-4 text-orange-400" />
            New Chat
          </button>

          <button
            onClick={() => {
              onSelectTab('studio');
              onClose();
            }}
            className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm transition cursor-pointer ${
              tab === 'studio'
                ? 'bg-white/10 text-white font-medium'
                : 'text-stone-300 hover:bg-white/5'
            }`}
          >
            <Sparkles className="w-4 h-4 text-amber-400" />
            Image Studio
          </button>

          <button
            onClick={() => {
              onSelectTab('settings');
              onClose();
            }}
            className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm transition cursor-pointer ${
              tab === 'settings'
                ? 'bg-white/10 text-white font-medium'
                : 'text-stone-300 hover:bg-white/5'
            }`}
          >
            <Settings className="w-4 h-4 text-stone-400" />
            Settings
          </button>
        </div>

        {/* Chat History */}
        <div className="relative flex-1 overflow-y-auto px-3 pt-4 pb-2 space-y-1">
          <div className="px-2 pb-1 text-[10.5px] uppercase tracking-wider text-stone-500">
            Chats
          </div>
          {sessions.length === 0 ? (
            <div className="px-2 py-4 text-xs text-stone-500">No conversations yet.</div>
          ) : (
            sessions.map((s) => (
              <div
                key={s.id}
                className={`group flex items-center justify-between gap-2 rounded-xl px-3 py-2 text-xs transition ${
                  s.id === activeSessionId && tab === 'chat'
                    ? 'bg-white/10 text-white'
                    : 'text-stone-400 hover:bg-white/5 hover:text-stone-200'
                }`}
              >
                <button
                  onClick={() => {
                    onSelectSession(s.id);
                    onClose();
                  }}
                  className="flex-1 text-left truncate cursor-pointer"
                >
                  {s.title || 'New chat'}
                </button>
                <button
                  onClick={() => onDeleteSession(s.id)}
                  className="text-stone-600 hover:text-red-400 p-1 cursor-pointer"
                  aria-label="Delete chat"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))
          )}
        </div>

        {/* Pinned Account */}
        <div className="relative px-4 py-3 border-t border-white/8 flex items-center justify-between gap-2 bg-[#120b07]/90">
          <div className="min-w-0">
            <div className="text-xs font-medium text-white truncate">{user.name}</div>
            <div className="text-[11px] text-stone-500 truncate">{user.email}</div>
          </div>
          <button
            onClick={onSignOut}
            className="p-2 rounded-lg text-stone-400 hover:text-red-300 hover:bg-red-500/10 cursor-pointer"
            title="Sign out"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </aside>
    </div>
  );
};
