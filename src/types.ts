export type MobileTab = 'chat' | 'studio' | 'settings';

export interface ImageAttachment {
  mimeType: string;
  dataUrl: string; // full data:image/...;base64,...
  base64: string;
  name?: string;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  imageUrl?: string; // generated image or attached user image
  attachments?: ImageAttachment[];
  createdAt: number;
  error?: boolean;
  isImageResult?: boolean;
}

export interface ChatSession {
  id: string;
  title: string;
  messages: ChatMessage[];
  updatedAt: number;
}

export interface GeneratedImage {
  id: string;
  prompt: string;
  aspectRatio: string;
  dataUrl: string;
  model: string;
  createdAt: number;
}

export interface UserProfile {
  id: string;
  email: string;
  name: string;
}
