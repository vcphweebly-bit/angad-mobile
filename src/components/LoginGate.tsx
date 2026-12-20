import React, { useEffect, useState } from 'react';
import { ArrowRight, Loader2, Mail, RefreshCw, ShieldCheck } from 'lucide-react';
import { isSupabaseConfigured, supabase } from '../lib/supabase';
import type { UserProfile } from '../types';

interface LoginGateProps {
  onAuthenticated: (profile: UserProfile) => void;
}

export const LoginGate: React.FC<LoginGateProps> = ({ onAuthenticated }) => {
  const [step, setStep] = useState<'email' | 'otp'>('email');
  const [email, setEmail] = useState('');
  const [name, setName] = useState('');
  const [otp, setOtp] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [resendIn, setResendIn] = useState(0);

  useEffect(() => {
    if (resendIn <= 0) return;
    const t = setTimeout(() => setResendIn((n) => n - 1), 1000);
    return () => clearTimeout(t);
  }, [resendIn]);

  const sendOtp = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setError('');
    setNotice('');
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
      setError('Enter a valid email address.');
      return;
    }
    if (!supabase || !isSupabaseConfigured) {
      setError('Supabase Auth is not configured (.env missing VITE_SUPABASE_URL / KEY).');
      return;
    }
    setLoading(true);
    try {
      const { error: authError } = await supabase.auth.signInWithOtp({
        email: cleanEmail,
        options: {
          shouldCreateUser: true,
          data: name.trim() ? { name: name.trim() } : undefined,
        },
      });
      if (authError) throw authError;
      setStep('otp');
      setResendIn(30);
      setNotice(`Verification code sent to ${cleanEmail}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to send OTP.');
    } finally {
      setLoading(false);
    }
  };

  const verifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    const cleanCode = otp.replace(/\D/g, '');
    if (cleanCode.length < 6 || cleanCode.length > 8) {
      setError('Enter the 6–8 digit code from your email.');
      return;
    }
    if (!supabase) return;
    setLoading(true);
    try {
      const { data, error: verifyError } = await supabase.auth.verifyOtp({
        email: email.trim().toLowerCase(),
        token: cleanCode,
        type: 'email',
      });
      if (verifyError) throw verifyError;
      const user = data.user;
      if (!user) throw new Error('Verification succeeded but no user returned.');
      onAuthenticated({
        id: user.id,
        email: user.email || email.trim().toLowerCase(),
        name:
          name.trim() ||
          (typeof user.user_metadata?.name === 'string' && user.user_metadata.name) ||
          (user.email || 'User').split('@')[0],
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Invalid or expired code.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="h-[100dvh] w-full bhagwa-chat-canvas flex flex-col items-center justify-center px-5 safe-top safe-bottom">
      <div className="w-full max-w-sm rounded-3xl bg-[#16100b]/92 border border-orange-500/20 backdrop-blur-xl p-6 shadow-2xl">
        <div className="flex flex-col items-center text-center mb-6">
          <div className="w-16 h-16 rounded-2xl overflow-hidden shadow-lg shadow-orange-500/25 border border-orange-400/30 mb-3">
            <img src="/tilak-logo.svg" alt="अंगद AI" className="w-full h-full object-cover" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-white">
            <span className="font-devanagari text-orange-400">अंगद</span>{' '}
            <span className="font-semibold">AI</span>
          </h1>
          <p className="text-[10px] tracking-[0.12em] text-stone-400/70 uppercase mt-0.5">
            by The CodeWright
          </p>
          <p className="text-[11.5px] font-devanagari text-orange-300/70 tracking-wider mt-1">
            ॥ जय श्री राम ॥
          </p>
        </div>

        {step === 'email' ? (
          <form onSubmit={sendOtp} className="space-y-3.5">
            <div>
              <label className="block text-[11px] font-medium text-stone-400 mb-1.5">
                Email Address
              </label>
              <div className="relative">
                <Mail className="w-4 h-4 text-orange-400/70 absolute left-3.5 top-1/2 -translate-y-1/2" />
                <input
                  type="email"
                  required
                  autoComplete="email"
                  placeholder="you@gmail.com"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full rounded-xl bg-black/35 border border-white/10 focus:border-orange-500/60 focus:outline-none pl-10 pr-3.5 py-3 text-sm text-white placeholder:text-stone-500"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-medium text-stone-400 mb-1.5">
                Display Name <span className="text-stone-600">(optional)</span>
              </label>
              <input
                type="text"
                autoComplete="name"
                placeholder="Your name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-xl bg-black/35 border border-white/10 focus:border-orange-500/60 focus:outline-none px-3.5 py-3 text-sm text-white placeholder:text-stone-500"
              />
            </div>

            {error && (
              <div className="rounded-xl bg-red-500/10 border border-red-500/30 px-3 py-2 text-xs text-red-300">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-orange-600 to-amber-500 hover:brightness-110 active:scale-[0.99] text-[#1a0d04] font-semibold py-3 text-sm transition disabled:opacity-60 cursor-pointer"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <>Send OTP Code <ArrowRight className="w-4 h-4" /></>}
            </button>
          </form>
        ) : (
          <form onSubmit={verifyOtp} className="space-y-4">
            <div className="text-center">
              <div className="inline-flex items-center gap-1.5 text-xs text-emerald-300 bg-emerald-500/10 border border-emerald-500/25 rounded-full px-3 py-1 mb-2">
                <ShieldCheck className="w-3.5 h-3.5" /> Check your inbox
              </div>
              <p className="text-xs text-stone-400">
                Enter the 6–8 digit code sent to <span className="text-stone-200">{email}</span>
              </p>
            </div>

            <input
              type="text"
              inputMode="numeric"
              autoFocus
              maxLength={8}
              placeholder="••••••••"
              value={otp}
              onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 8))}
              className="w-full text-center font-mono text-2xl tracking-[0.3em] rounded-xl bg-black/40 border border-orange-500/40 focus:border-orange-400 focus:outline-none py-3.5 text-amber-100 placeholder:text-stone-600"
            />

            {notice && <p className="text-[11px] text-center text-emerald-300/80">{notice}</p>}
            {error && (
              <div className="rounded-xl bg-red-500/10 border border-red-500/30 px-3 py-2 text-xs text-red-300">
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading || otp.length < 6}
              className="w-full flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-orange-600 to-amber-500 hover:brightness-110 text-[#1a0d04] font-semibold py-3 text-sm transition disabled:opacity-50 cursor-pointer"
            >
              {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : 'Verify & Continue'}
            </button>

            <div className="flex items-center justify-between text-xs text-stone-400 pt-1">
              <button
                type="button"
                onClick={() => {
                  setStep('email');
                  setOtp('');
                  setError('');
                }}
                className="hover:text-white cursor-pointer"
              >
                ← Change email
              </button>
              <button
                type="button"
                disabled={resendIn > 0 || loading}
                onClick={() => sendOtp()}
                className="inline-flex items-center gap-1 hover:text-orange-300 disabled:opacity-45 cursor-pointer"
              >
                <RefreshCw className="w-3 h-3" />
                {resendIn > 0 ? `Resend in ${resendIn}s` : 'Resend OTP'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
