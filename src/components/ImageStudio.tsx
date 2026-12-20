import React, { useState } from 'react';
import { Download, Image as ImageIcon, Loader2, Sparkles, Trash2, X } from 'lucide-react';
import { generateGeminiImage } from '../lib/gemini';
import type { GeneratedImage } from '../types';

interface ImageStudioProps {
  apiKey: string;
  gallery: GeneratedImage[];
  onAddImage: (img: GeneratedImage) => void;
  onDeleteImage: (id: string) => void;
}

const ASPECTS = ['1:1', '9:16', '16:9'] as const;

const SUGGESTIONS = [
  'Minimal saffron sunrise over Ayodhya temple silhouette, cinematic',
  'Futuristic smartphone hologram floating on dark obsidian desk, 4k',
  'Watercolor lotus floating on calm river at golden hour',
  'Clean flat vector app icon of a glowing orange flame',
];

export const ImageStudio: React.FC<ImageStudioProps> = ({
  apiKey,
  gallery,
  onAddImage,
  onDeleteImage,
}) => {
  const [prompt, setPrompt] = useState('');
  const [aspectRatio, setAspectRatio] = useState<(typeof ASPECTS)[number]>('1:1');
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState('');
  const [preview, setPreview] = useState<GeneratedImage | null>(null);

  const handleGenerate = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!prompt.trim() || generating) return;
    setError('');
    setGenerating(true);
    try {
      const result = await generateGeminiImage({
        apiKey,
        prompt: prompt.trim(),
        aspectRatio,
      });
      const item: GeneratedImage = {
        id: crypto.randomUUID(),
        prompt: prompt.trim(),
        aspectRatio,
        dataUrl: result.dataUrl,
        model: result.model,
        createdAt: Date.now(),
      };
      onAddImage(item);
      setPreview(item);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Image generation failed.');
    } finally {
      setGenerating(false);
    }
  };

  const downloadImage = (img: GeneratedImage) => {
    const a = document.createElement('a');
    a.href = img.dataUrl;
    a.download = `angad-${img.id.slice(0, 8)}.png`;
    a.click();
  };

  return (
    <div className="flex-1 overflow-y-auto px-4 py-4 space-y-5 safe-bottom">
      <div className="rounded-2xl bg-black/35 border border-orange-500/20 p-4 space-y-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-white">
          <Sparkles className="w-4 h-4 text-orange-400" />
          Image Studio
        </div>

        <form onSubmit={handleGenerate} className="space-y-3">
          <textarea
            rows={3}
            placeholder="Describe the image you want Gemini to create…"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            className="w-full rounded-xl bg-black/40 border border-white/10 focus:border-orange-500/60 focus:outline-none p-3 text-sm text-white placeholder:text-stone-500 resize-none"
          />

          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5">
              {ASPECTS.map((ar) => (
                <button
                  key={ar}
                  type="button"
                  onClick={() => setAspectRatio(ar)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium transition cursor-pointer ${
                    aspectRatio === ar
                      ? 'bg-orange-500/25 text-orange-200 border border-orange-400/50'
                      : 'bg-white/5 text-stone-400 border border-white/8'
                  }`}
                >
                  {ar}
                </button>
              ))}
            </div>

            <button
              type="submit"
              disabled={generating || !prompt.trim()}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-orange-600 to-amber-500 text-[#1a0d04] font-semibold px-4 py-2 text-xs hover:brightness-110 disabled:opacity-50 cursor-pointer"
            >
              {generating ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" /> Creating…
                </>
              ) : (
                <>
                  <ImageIcon className="w-3.5 h-3.5" /> Generate
                </>
              )}
            </button>
          </div>
        </form>

        <div className="flex gap-2 overflow-x-auto pb-1">
          {SUGGESTIONS.map((s) => (
            <button
              key={s}
              onClick={() => setPrompt(s)}
              className="shrink-0 text-[11px] px-3 py-1.5 rounded-full bg-white/5 hover:bg-orange-500/15 border border-white/8 text-stone-300 cursor-pointer"
            >
              {s.slice(0, 38)}…
            </button>
          ))}
        </div>

        {error && (
          <div className="rounded-xl bg-red-500/10 border border-red-500/30 px-3 py-2 text-xs text-red-300 whitespace-pre-wrap">
            {error}
          </div>
        )}
      </div>

      {/* Gallery */}
      <div className="space-y-2.5">
        <h3 className="text-xs font-medium text-stone-400 px-1">
          Recent Creations ({gallery.length})
        </h3>
        {gallery.length === 0 ? (
          <div className="rounded-2xl bg-black/20 border border-white/6 py-10 text-center text-xs text-stone-500">
            Generated images will appear here.
          </div>
        ) : (
          <div className="grid grid-cols-2 gap-3">
            {gallery.map((img) => (
              <div
                key={img.id}
                onClick={() => setPreview(img)}
                className="relative rounded-2xl overflow-hidden bg-black/40 border border-white/10 aspect-square cursor-pointer group"
              >
                <img src={img.dataUrl} alt={img.prompt} className="w-full h-full object-cover" />
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent p-2">
                  <p className="text-[10.5px] text-stone-100 line-clamp-1">{img.prompt}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Full-screen preview modal */}
      {preview && (
        <div className="fixed inset-0 z-50 bg-black/92 backdrop-blur-md flex flex-col justify-between p-4 safe-top safe-bottom">
          <div className="flex items-center justify-between">
            <span className="text-xs text-stone-400 font-mono">{preview.aspectRatio}</span>
            <button
              onClick={() => setPreview(null)}
              className="w-9 h-9 rounded-full bg-white/10 flex items-center justify-center text-white cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          <div className="flex-1 flex items-center justify-center my-4 min-h-0">
            <img
              src={preview.dataUrl}
              alt={preview.prompt}
              className="max-h-full max-w-full rounded-2xl object-contain shadow-2xl"
            />
          </div>
          <div className="space-y-3">
            <p className="text-xs text-stone-300 text-center line-clamp-2">{preview.prompt}</p>
            <div className="flex items-center gap-2.5">
              <button
                onClick={() => downloadImage(preview)}
                className="flex-1 flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-orange-600 to-amber-500 text-[#1a0d04] font-semibold py-3 text-sm cursor-pointer"
              >
                <Download className="w-4 h-4" /> Save Image
              </button>
              <button
                onClick={() => {
                  onDeleteImage(preview.id);
                  setPreview(null);
                }}
                className="w-12 h-11 rounded-xl bg-red-500/15 border border-red-500/30 flex items-center justify-center text-red-300 cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
