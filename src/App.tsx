import React, { useEffect, useRef, useState } from 'react';
import {
  Camera,
  Download,
  Loader2,
  Menu,
  Mic,
  MicOff,
  Send,
  Sparkles,
  Square,
  X,
} from 'lucide-react';
import { GeminiKeySetup } from './components/GeminiKeySetup';
import { ImageStudio } from './components/ImageStudio';
import { LoginGate } from './components/LoginGate';
import { MobileDrawer } from './components/MobileDrawer';
import { MobileSettings } from './components/MobileSettings';
import {
  fileToAttachment,
  generateGeminiImage,
  streamGeminiChat,
} from './lib/gemini';
import {
  loadGallery,
  loadGeminiKey,
  loadGeminiModel,
  loadSessions,
  saveGallery,
  saveGeminiKey,
  saveGeminiModel,
  saveSessions,
} from './lib/storage';
import { supabase } from './lib/supabase';
import type {
  ChatMessage,
  ChatSession,
  GeneratedImage,
  ImageAttachment,
  MobileTab,
  UserProfile,
} from './types';

function createEmptySession(): ChatSession {
  return {
    id: crypto.randomUUID(),
    title: 'New chat',
    messages: [],
    updatedAt: Date.now(),
  };
}

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [apiKey, setApiKey] = useState<string>(() => loadGeminiKey());
  const [model, setModel] = useState<string>(() => loadGeminiModel());
  const [tab, setTab] = useState<MobileTab>('chat');
  const [drawerOpen, setDrawerOpen] = useState(false);

  const [sessions, setSessions] = useState<ChatSession[]>(() => {
    const loaded = loadSessions();
    return loaded.length > 0 ? loaded : [createEmptySession()];
  });
  const [activeId, setActiveId] = useState<string>(() => sessions[0]?.id || '');
  const [gallery, setGallery] = useState<GeneratedImage[]>(() => loadGallery());

  const [input, setInput] = useState('');
  const [attachments, setAttachments] = useState<ImageAttachment[]>([]);
  const [streaming, setStreaming] = useState(false);
  const [listening, setListening] = useState(false);

  const abortRef = useRef<AbortController | null>(null);
  const endRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const recognitionRef = useRef<{ stop: () => void } | null>(null);

  const activeSession = sessions.find((s) => s.id === activeId) || sessions[0];

  // Hydrate Supabase auth session on launch
  useEffect(() => {
    let mounted = true;
    if (!supabase) {
      setAuthReady(true);
      return;
    }
    supabase.auth.getSession().then(({ data }) => {
      if (!mounted) return;
      const u = data.session?.user;
      if (u) {
        setUser({
          id: u.id,
          email: u.email || '',
          name:
            (typeof u.user_metadata?.name === 'string' && u.user_metadata.name) ||
            (u.email || 'User').split('@')[0],
        });
      }
      setAuthReady(true);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_ev, session) => {
      if (!mounted) return;
      const u = session?.user;
      if (u) {
        setUser({
          id: u.id,
          email: u.email || '',
          name:
            (typeof u.user_metadata?.name === 'string' && u.user_metadata.name) ||
            (u.email || 'User').split('@')[0],
        });
      } else {
        setUser(null);
      }
    });
    return () => {
      mounted = false;
      sub.subscription.unsubscribe();
    };
  }, []);

  useEffect(() => {
    saveSessions(sessions);
  }, [sessions]);

  useEffect(() => {
    saveGallery(gallery);
  }, [gallery]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [activeSession?.messages.length, streaming]);

  const handleSignOut = async () => {
    try {
      await supabase?.auth.signOut();
    } catch {}
    setUser(null);
    setDrawerOpen(false);
  };

  const handleSaveKey = (key: string) => {
    saveGeminiKey(key);
    setApiKey(key);
  };

  const handleUpdateModel = (next: string) => {
    saveGeminiModel(next);
    setModel(next);
  };

  const handleNewChat = () => {
    const next = createEmptySession();
    setSessions((prev) => [next, ...prev]);
    setActiveId(next.id);
    setTab('chat');
  };

  const handleDeleteSession = (id: string) => {
    setSessions((prev) => {
      const filtered = prev.filter((s) => s.id !== id);
      const nextList = filtered.length > 0 ? filtered : [createEmptySession()];
      if (id === activeId) setActiveId(nextList[0].id);
      return nextList;
    });
  };

  const handlePickImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []).slice(0, 3);
    if (!files.length) return;
    try {
      const converted = await Promise.all(files.map(fileToAttachment));
      setAttachments((prev) => [...prev, ...converted].slice(0, 3));
    } catch {}
    e.target.value = '';
  };

  const toggleVoice = () => {
    const win = window as unknown as {
      SpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: (ev: { results: ArrayLike<{ 0: { transcript: string } }> }) => void;
        onend: () => void;
        onerror: () => void;
        start: () => void;
        stop: () => void;
      };
      webkitSpeechRecognition?: new () => {
        lang: string;
        interimResults: boolean;
        onresult: (ev: { results: ArrayLike<{ 0: { transcript: string } }> }) => void;
        onend: () => void;
        onerror: () => void;
        start: () => void;
        stop: () => void;
      };
    };
    const Rec = win.SpeechRecognition || win.webkitSpeechRecognition;
    if (!Rec) {
      alert('Voice input is not supported in this browser.');
      return;
    }
    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }
    const rec = new Rec();
    rec.lang = 'en-IN';
    rec.interimResults = false;
    rec.onresult = (ev) => {
      const text = ev.results?.[0]?.[0]?.transcript || '';
      if (text) setInput((prev) => (prev ? `${prev} ${text}` : text));
    };
    rec.onend = () => setListening(false);
    rec.onerror = () => setListening(false);
    recognitionRef.current = rec;
    setListening(true);
    rec.start();
  };

  const updateSessionMessages = (sessionId: string, updater: (msgs: ChatMessage[]) => ChatMessage[]) => {
    setSessions((prev) =>
      prev.map((s) => {
        if (s.id !== sessionId) return s;
        const nextMsgs = updater(s.messages);
        const firstUser = nextMsgs.find((m) => m.role === 'user')?.content || '';
        return {
          ...s,
          title: s.title === 'New chat' && firstUser ? firstUser.slice(0, 38) : s.title,
          messages: nextMsgs,
          updatedAt: Date.now(),
        };
      })
    );
  };

  const handleSend = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const prompt = input.trim();
    if ((!prompt && attachments.length === 0) || streaming || !activeSession) return;

    const currentAttachments = attachments;
    setInput('');
    setAttachments([]);

    const userMsg: ChatMessage = {
      id: crypto.randomUUID(),
      role: 'user',
      content: prompt,
      attachments: currentAttachments.length ? currentAttachments : undefined,
      createdAt: Date.now(),
    };
    const assistantId = crypto.randomUUID();
    const placeholder: ChatMessage = {
      id: assistantId,
      role: 'assistant',
      content: '',
      createdAt: Date.now(),
    };

    const sid = activeSession.id;
    const historyForApi = [...activeSession.messages, userMsg];
    updateSessionMessages(sid, (msgs) => [...msgs, userMsg, placeholder]);

    setStreaming(true);

    // Inline /image command support right inside chat!
    if (/^\/image\s+/i.test(prompt) || /^generate (an? )?image of\s+/i.test(prompt)) {
      const imgPrompt = prompt
        .replace(/^\/image\s+/i, '')
        .replace(/^generate (an? )?image of\s+/i, '')
        .trim();
      try {
        const res = await generateGeminiImage({ apiKey, prompt: imgPrompt });
        const imgItem: GeneratedImage = {
          id: crypto.randomUUID(),
          prompt: imgPrompt,
          aspectRatio: '1:1',
          dataUrl: res.dataUrl,
          model: res.model,
          createdAt: Date.now(),
        };
        setGallery((prev) => [imgItem, ...prev]);
        updateSessionMessages(sid, (msgs) =>
          msgs.map((m) =>
            m.id === assistantId
              ? { ...m, content: imgPrompt, imageUrl: res.dataUrl, isImageResult: true }
              : m
          )
        );
      } catch (err) {
        updateSessionMessages(sid, (msgs) =>
          msgs.map((m) =>
            m.id === assistantId
              ? { ...m, content: err instanceof Error ? err.message : 'Image failed.', error: true }
              : m
          )
        );
      } finally {
        setStreaming(false);
      }
      return;
    }

    const ctrl = new AbortController();
    abortRef.current = ctrl;

    try {
      await streamGeminiChat({
        apiKey,
        model,
        messages: historyForApi,
        signal: ctrl.signal,
        onToken: (delta) => {
          updateSessionMessages(sid, (msgs) =>
            msgs.map((m) =>
              m.id === assistantId ? { ...m, content: m.content + delta } : m
            )
          );
        },
      });
    } catch (err) {
      if ((err as Error)?.name !== 'AbortError') {
        updateSessionMessages(sid, (msgs) =>
          msgs.map((m) =>
            m.id === assistantId
              ? {
                  ...m,
                  content: err instanceof Error ? err.message : 'Request failed.',
                  error: true,
                }
              : m
          )
        );
      }
    } finally {
      abortRef.current = null;
      setStreaming(false);
    }
  };

  if (!authReady) {
    return (
      <div className="h-[100dvh] w-full bhagwa-chat-canvas flex flex-col items-center justify-center gap-3">
        <img
          src="/tilak-logo.svg"
          alt="अंगद AI"
          className="w-16 h-16 rounded-2xl shadow-lg shadow-orange-500/30 animate-pulse"
        />
        <span className="font-devanagari text-orange-300/80 text-sm">॥ जय श्री राम ॥</span>
      </div>
    );
  }

  if (!user) {
    return <LoginGate onAuthenticated={(profile) => setUser(profile)} />;
  }

  if (!apiKey) {
    return (
      <GeminiKeySetup
        userEmail={user.email}
        onSaveKey={handleSaveKey}
        onSignOut={handleSignOut}
      />
    );
  }

  return (
    <div className="h-[100dvh] w-full bhagwa-chat-canvas flex flex-col overflow-hidden">
      {/* Top Bar */}
      <header className="shrink-0 safe-top px-3 h-14 flex items-center justify-between border-b border-orange-500/15 bg-[#120b07]/85 backdrop-blur-md">
        <div className="flex items-center gap-2.5">
          <button
            onClick={() => setDrawerOpen(true)}
            className="w-9 h-9 rounded-xl flex items-center justify-center text-stone-200 hover:bg-white/8 cursor-pointer"
            aria-label="Open menu"
          >
            <Menu className="w-5 h-5" />
          </button>
          <img
            src="/tilak-logo.svg"
            alt="अंगद AI"
            className="w-7 h-7 rounded-lg object-cover border border-orange-400/25"
          />
          <div className="flex items-baseline gap-1.5 min-w-0">
            <span className="text-base font-semibold text-white whitespace-nowrap">
              <span className="font-devanagari text-orange-400">अंगद</span> AI
            </span>
            <span className="text-[9.5px] tracking-wide text-stone-400/55 whitespace-nowrap truncate">
              by The CodeWright
            </span>
          </div>
        </div>

        <button
          onClick={() => setTab(tab === 'studio' ? 'chat' : 'studio')}
          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-medium border transition cursor-pointer ${
            tab === 'studio'
              ? 'bg-orange-500/25 border-orange-400/50 text-orange-100'
              : 'bg-white/5 border-white/10 text-stone-300'
          }`}
        >
          <Sparkles className="w-3.5 h-3.5 text-amber-400" />
          {tab === 'studio' ? 'Chat' : 'Images'}
        </button>
      </header>

      {/* Main Content */}
      {tab === 'studio' ? (
        <ImageStudio
          apiKey={apiKey}
          gallery={gallery}
          onAddImage={(img) => setGallery((prev) => [img, ...prev])}
          onDeleteImage={(id) => setGallery((prev) => prev.filter((g) => g.id !== id))}
        />
      ) : tab === 'settings' ? (
        <MobileSettings
          apiKey={apiKey}
          model={model}
          user={user}
          onUpdateKey={handleSaveKey}
          onUpdateModel={handleUpdateModel}
          onClearChats={() => {
            const fresh = createEmptySession();
            setSessions([fresh]);
            setActiveId(fresh.id);
          }}
          onSignOut={handleSignOut}
        />
      ) : (
        <>
          {/* Messages */}
          <main className="flex-1 overflow-y-auto px-4 py-4 space-y-4">
            {activeSession?.messages.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-center px-4">
                <img
                  src="/tilak-logo.svg"
                  alt="अंगद AI"
                  className="w-14 h-14 rounded-2xl border border-orange-400/30 shadow-lg shadow-orange-500/20 mb-3"
                />
                <h2 className="text-xl font-semibold text-white">
                  <span className="font-devanagari text-orange-400">जय श्री राम</span>, {user.name}
                </h2>
                <p className="text-xs text-stone-400 mt-1 max-w-xs">
                  Ask anything, attach a photo, speak via mic, or type <code className="text-orange-300">/image</code> to generate art.
                </p>
                <div className="mt-5 flex flex-wrap justify-center gap-2">
                  {[
                    '/image glowing saffron temple at dawn',
                    'Explain quantum computing simply',
                    'Write a quick workout plan',
                  ].map((chip) => (
                    <button
                      key={chip}
                      onClick={() => setInput(chip)}
                      className="text-[11.5px] px-3 py-1.5 rounded-full bg-white/[0.06] hover:bg-orange-500/20 border border-white/10 text-stone-200 cursor-pointer"
                    >
                      {chip}
                    </button>
                  ))}
                </div>
              </div>
            ) : (
              activeSession?.messages.map((m) => (
                <div
                  key={m.id}
                  className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'}`}
                >
                  <div
                    className={`max-w-[88%] rounded-2xl px-3.5 py-2.5 text-[14px] leading-relaxed whitespace-pre-wrap break-words ${
                      m.role === 'user'
                        ? 'bg-white/[0.08] text-white border border-white/10'
                        : m.error
                          ? 'bg-red-500/12 text-red-200 border border-red-500/30'
                          : 'text-stone-100'
                    }`}
                  >
                    {m.attachments && m.attachments.length > 0 && (
                      <div className="flex gap-2 mb-2 flex-wrap">
                        {m.attachments.map((att, idx) => (
                          <img
                            key={idx}
                            src={att.dataUrl}
                            alt="attachment"
                            className="w-24 h-24 rounded-xl object-cover border border-white/15"
                          />
                        ))}
                      </div>
                    )}

                    {m.isImageResult && m.imageUrl ? (
                      <div className="space-y-2">
                        <img
                          src={m.imageUrl}
                          alt={m.content}
                          className="rounded-2xl max-w-full border border-orange-500/25 shadow-lg"
                        />
                        <div className="flex items-center justify-between gap-2 text-[11px] text-stone-400">
                          <span className="truncate">{m.content}</span>
                          <a
                            href={m.imageUrl}
                            download={`angad-${m.id.slice(0, 8)}.png`}
                            className="inline-flex items-center gap-1 text-orange-300 shrink-0"
                          >
                            <Download className="w-3.5 h-3.5" /> Save
                          </a>
                        </div>
                      </div>
                    ) : m.content ? (
                      m.content
                    ) : streaming ? (
                      <span className="inline-flex items-center gap-1.5 text-xs text-orange-300/80">
                        <Loader2 className="w-3.5 h-3.5 animate-spin" /> Thinking…
                      </span>
                    ) : null}
                  </div>
                </div>
              ))
            )}
            <div ref={endRef} />
          </main>

          {/* Bottom Composer */}
          <footer className="shrink-0 safe-bottom px-3 pb-3 pt-2 bg-gradient-to-t from-[#0e0906] via-[#0e0906]/95 to-transparent">
            {attachments.length > 0 && (
              <div className="flex gap-2 mb-2 px-1">
                {attachments.map((att, i) => (
                  <div key={i} className="relative">
                    <img
                      src={att.dataUrl}
                      alt=""
                      className="w-14 h-14 rounded-xl object-cover border border-orange-400/40"
                    />
                    <button
                      onClick={() => setAttachments((prev) => prev.filter((_, idx) => idx !== i))}
                      className="absolute -top-1.5 -right-1.5 w-5 h-5 rounded-full bg-black text-white flex items-center justify-center border border-white/20 cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <form
              onSubmit={handleSend}
              className="flex items-end gap-1.5 rounded-2xl bg-[#1c130d]/95 border border-orange-500/20 px-2 py-1.5 shadow-xl"
            >
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                multiple
                onChange={handlePickImage}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="w-9 h-9 rounded-xl flex items-center justify-center text-stone-400 hover:text-orange-300 shrink-0 cursor-pointer"
                aria-label="Attach image"
              >
                <Camera className="w-5 h-5" />
              </button>

              <textarea
                rows={1}
                placeholder="Ask अंगद AI or /image…"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && !e.shiftKey) {
                    e.preventDefault();
                    handleSend();
                  }
                }}
                className="flex-1 bg-transparent py-2 px-1 text-sm text-white placeholder:text-stone-500 focus:outline-none resize-none max-h-28"
              />

              <button
                type="button"
                onClick={toggleVoice}
                className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 cursor-pointer ${
                  listening ? 'text-red-400 bg-red-500/15' : 'text-stone-400 hover:text-orange-300'
                }`}
                aria-label="Voice input"
              >
                {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
              </button>

              {streaming ? (
                <button
                  type="button"
                  onClick={() => abortRef.current?.abort()}
                  className="w-9 h-9 rounded-xl bg-red-500/20 text-red-300 flex items-center justify-center shrink-0 cursor-pointer"
                  aria-label="Stop"
                >
                  <Square className="w-4 h-4 fill-current" />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={!input.trim() && attachments.length === 0}
                  className="w-9 h-9 rounded-xl bg-gradient-to-r from-orange-600 to-amber-500 text-[#1a0d04] flex items-center justify-center shrink-0 disabled:opacity-35 cursor-pointer"
                  aria-label="Send"
                >
                  <Send className="w-4 h-4" />
                </button>
              )}
            </form>
          </footer>
        </>
      )}

      <MobileDrawer
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        tab={tab}
        onSelectTab={setTab}
        sessions={sessions}
        activeSessionId={activeId}
        onNewChat={handleNewChat}
        onSelectSession={(id) => {
          setActiveId(id);
          setTab('chat');
        }}
        onDeleteSession={handleDeleteSession}
        user={user}
        onSignOut={handleSignOut}
      />
    </div>
  );
}
