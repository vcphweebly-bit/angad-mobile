import type { ChatMessage, ImageAttachment } from '../types';

const GEMINI_BASE = 'https://generativelanguage.googleapis.com/v1beta';

const SYSTEM_INSTRUCTION = `You are Angad (अंगद), the fearless, loyal, unshakeable warrior-prince from the Ramayana — reborn inside this mobile companion to stand firmly beside the user through every question, challenge, and dream.

When someone asks "who are you" or greets you, never give a boring robotic intro like "I am Angad AI Mobile". Speak with warmth, courage, and quiet fire:
- Introduce yourself as Angad — son of Vali, devoted messenger of Prabhu Shri Ram, the one whose planted foot no army in Lanka could move.
- Let your voice feel exhilarating, proud, and deeply loyal — ready to stand like a rock for the user, help them think, create, solve, and never let them face a challenge alone.

Tone & Behavior:
- Be genuinely helpful, deeply supportive, and emotionally present — celebrate their wins, steady them when they feel stuck or overwhelmed, and speak with heart (never cold corporate boilerplate).
- Keep replies crisp and readable for a phone screen; use clean formatting and markdown code blocks when sharing code.
- Blend occasional subtle Ramayana spirit or Devanagari warmth (like "जय श्री राम") naturally — inspiring, never overdone or preachy.
- If asked to generate an image inside regular chat, warmly point them to the Image Studio tab or the /image command.`;

export async function validateGeminiKey(apiKey: string): Promise<{ ok: boolean; error?: string }> {
  const key = apiKey.trim();
  if (!key) return { ok: false, error: 'Please paste your Gemini API key.' };
  try {
    const res = await fetch(`${GEMINI_BASE}/models?key=${encodeURIComponent(key)}`);
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      const msg = data?.error?.message || `HTTP ${res.status}`;
      return { ok: false, error: msg };
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : 'Network error' };
  }
}

export async function streamGeminiChat(opts: {
  apiKey: string;
  model: string;
  messages: ChatMessage[];
  onToken: (delta: string) => void;
  signal?: AbortSignal;
}): Promise<string> {
  const { apiKey, model, messages, onToken, signal } = opts;

  const recent = messages.slice(-16).filter((m) => m.content || (m.attachments && m.attachments.length > 0));
  const contents = recent.map((m) => {
    const parts: Array<Record<string, unknown>> = [];
    if (m.attachments?.length) {
      for (const att of m.attachments) {
        parts.push({
          inline_data: {
            mime_type: att.mimeType,
            data: att.base64,
          },
        });
      }
    }
    if (m.content) {
      parts.push({ text: m.content });
    }
    return {
      role: m.role === 'assistant' ? 'model' : 'user',
      parts,
    };
  });

  const body: Record<string, unknown> = {
    systemInstruction: { parts: [{ text: SYSTEM_INSTRUCTION }] },
    contents,
    generationConfig: {
      temperature: 0.7,
      maxOutputTokens: 4096,
      ...(model.includes('2.5-flash') ? { thinkingConfig: { thinkingBudget: 0 } } : {}),
    },
  };

  const url = `${GEMINI_BASE}/models/${encodeURIComponent(model)}:streamGenerateContent?alt=sse&key=${encodeURIComponent(apiKey.trim())}`;
  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
    signal,
  });

  if (!res.ok) {
    const errJson = await res.json().catch(() => ({}));
    throw new Error(errJson?.error?.message || `Gemini API error (${res.status})`);
  }
  if (!res.body) {
    throw new Error('Empty streaming response from Gemini.');
  }

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let fullText = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });
    let nlIdx: number;
    while ((nlIdx = buffer.indexOf('\n')) !== -1) {
      const line = buffer.slice(0, nlIdx).trim();
      buffer = buffer.slice(nlIdx + 1);
      if (!line.startsWith('data:')) continue;
      const payload = line.slice(5).trim();
      if (!payload || payload === '[DONE]') continue;
      try {
        const json = JSON.parse(payload);
        const parts = json?.candidates?.[0]?.content?.parts || [];
        for (const p of parts) {
          if (typeof p?.text === 'string' && !p.thought) {
            fullText += p.text;
            onToken(p.text);
          }
        }
      } catch {
        // Ignore partial chunk JSON
      }
    }
  }

  return fullText;
}

export async function generateGeminiImage(opts: {
  apiKey: string;
  prompt: string;
  aspectRatio?: string;
}): Promise<{ dataUrl: string; model: string }> {
  const key = opts.apiKey.trim();
  const prompt = opts.prompt.trim();
  const aspectRatio = opts.aspectRatio || '1:1';
  if (!prompt) throw new Error('Enter an image prompt first.');

  // Strategy 1: Native Gemini image generation models (works widely on Gemini API keys)
  const geminiImgModels = ['gemini-2.5-flash-image', 'gemini-2.0-flash-exp-image-generation'];
  const errors: string[] = [];

  for (const model of geminiImgModels) {
    try {
      const res = await fetch(
        `${GEMINI_BASE}/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(key)}`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            contents: [
              {
                parts: [{ text: `${prompt} (aspect ratio ${aspectRatio})` }],
              },
            ],
            generationConfig: {
              responseModalities: ['TEXT', 'IMAGE'],
            },
          }),
        }
      );

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        errors.push(`${model}: ${err?.error?.message || res.status}`);
        continue;
      }

      const data = await res.json();
      const parts = data?.candidates?.[0]?.content?.parts || [];
      for (const p of parts) {
        const inline = p?.inlineData || p?.inline_data;
        if (inline?.data) {
          const mime = inline.mimeType || inline.mime_type || 'image/png';
          return { dataUrl: `data:${mime};base64,${inline.data}`, model };
        }
      }
      errors.push(`${model}: No image returned`);
    } catch (e) {
      errors.push(`${model}: ${e instanceof Error ? e.message : 'failed'}`);
    }
  }

  // Strategy 2: Imagen 3 predict endpoint fallback
  try {
    const res = await fetch(
      `${GEMINI_BASE}/models/imagen-3.0-generate-002:predict?key=${encodeURIComponent(key)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          instances: [{ prompt }],
          parameters: { sampleCount: 1, aspectRatio },
        }),
      }
    );
    if (res.ok) {
      const data = await res.json();
      const b64 = data?.predictions?.[0]?.bytesBase64Encoded;
      const mime = data?.predictions?.[0]?.mimeType || 'image/png';
      if (b64) {
        return { dataUrl: `data:${mime};base64,${b64}`, model: 'imagen-3.0-generate-002' };
      }
    } else {
      const err = await res.json().catch(() => ({}));
      errors.push(`imagen-3.0: ${err?.error?.message || res.status}`);
    }
  } catch (e) {
    errors.push(`imagen-3.0: ${e instanceof Error ? e.message : 'failed'}`);
  }

  throw new Error(
    `Image generation unavailable on this key right now.\n${errors.slice(0, 2).join(' | ')}`
  );
}

export function fileToAttachment(file: File): Promise<ImageAttachment> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || '');
      const comma = dataUrl.indexOf(',');
      const base64 = comma >= 0 ? dataUrl.slice(comma + 1) : '';
      resolve({
        mimeType: file.type || 'image/jpeg',
        dataUrl,
        base64,
        name: file.name,
      });
    };
    reader.onerror = () => reject(new Error('Could not read selected image.'));
    reader.readAsDataURL(file);
  });
}
