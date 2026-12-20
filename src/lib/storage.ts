import type { ChatSession, GeneratedImage } from '../types';

const KEYS = {
  apiKey: 'angad_mobile_gemini_key_v1',
  model: 'angad_mobile_gemini_model_v1',
  sessions: 'angad_mobile_sessions_v1',
  gallery: 'angad_mobile_gallery_v1',
};

export function loadGeminiKey(): string {
  try {
    return localStorage.getItem(KEYS.apiKey) || '';
  } catch {
    return '';
  }
}

export function saveGeminiKey(key: string): void {
  try {
    if (key.trim()) localStorage.setItem(KEYS.apiKey, key.trim());
    else localStorage.removeItem(KEYS.apiKey);
  } catch {}
}

export function loadGeminiModel(): string {
  try {
    return localStorage.getItem(KEYS.model) || 'gemini-2.5-flash';
  } catch {
    return 'gemini-2.5-flash';
  }
}

export function saveGeminiModel(model: string): void {
  try {
    localStorage.setItem(KEYS.model, model);
  } catch {}
}

export function loadSessions(): ChatSession[] {
  try {
    const raw = localStorage.getItem(KEYS.sessions);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveSessions(sessions: ChatSession[]): void {
  try {
    localStorage.setItem(KEYS.sessions, JSON.stringify(sessions.slice(0, 40)));
  } catch {}
}

export function loadGallery(): GeneratedImage[] {
  try {
    const raw = localStorage.getItem(KEYS.gallery);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveGallery(items: GeneratedImage[]): void {
  try {
    // Keep last 12 images in localStorage so storage quota never overflows
    localStorage.setItem(KEYS.gallery, JSON.stringify(items.slice(0, 12)));
  } catch {}
}
